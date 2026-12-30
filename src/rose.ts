import * as THREE from 'three';

type PetalProfile = {
  length: number;
  width: number;
  curl: number;
};

export type PetalInstanceMotion = {
  position: THREE.Vector3;
  baseRotation: THREE.Euler;
  scale: number;
  scaleY: number;
  phase: number;
  sway: number;
};

export type PetalLayerMotion = {
  mesh: THREE.InstancedMesh<THREE.BufferGeometry, THREE.MeshPhysicalMaterial>;
  instances: PetalInstanceMotion[];
};

export type LeafMotion = {
  pivot: THREE.Group;
  baseRotation: THREE.Euler;
  phase: number;
};

export type RoseModel = {
  root: THREE.Group;
  blossom: THREE.Group;
  petals: PetalLayerMotion[];
  leaves: LeafMotion[];
};

const petalProfiles: PetalProfile[] = [
  { length: 1.36, width: 1.14, curl: 0.06 },
  { length: 1.2, width: 1.02, curl: 0.09 },
  { length: 1.03, width: 0.9, curl: 0.14 },
  { length: 0.87, width: 0.77, curl: 0.21 },
  { length: 0.72, width: 0.65, curl: 0.3 },
  { length: 0.59, width: 0.54, curl: 0.41 },
  { length: 0.48, width: 0.44, curl: 0.54 },
];

const petalPalette = ['#d95d78', '#e77b91', '#f09baa', '#c94969', '#e58a9c'].map(
  (color) => new THREE.Color(color),
);
const petalBase = new THREE.Color('#f8c7ce');
const petalEdge = new THREE.Color('#fff0ed');
const leafBase = new THREE.Color('#294333');
const leafHighlight = new THREE.Color('#849363');

function createPetalGeometry(profile: PetalProfile, layer: number) {
  const rows = 38;
  const columns = 24;
  const rowLength = columns + 1;
  const surfaceLength = (rows + 1) * rowLength;
  const positions = new Float32Array(surfaceLength * 2 * 3);
  const colors = new Float32Array(surfaceLength * 2 * 3);
  const indices: number[] = [];
  const color = new THREE.Color();

  for (let row = 0; row <= rows; row += 1) {
    const along = row / rows;
    const breadth =
      Math.pow(Math.sin(Math.PI * along), 0.52) * (0.28 + along * 0.78) +
      Math.pow(along, 8) * 0.2;

    for (let column = 0; column <= columns; column += 1) {
      const across = (column / columns) * 2 - 1;
      const edge = Math.pow(Math.abs(across), 3.2);
      const rimWave = Math.sin(along * 23 + layer * 1.8) * edge * 0.026;
      const notch = Math.sin(along * 39 + across * 5.5 + layer) * edge * 0.008;
      const uneven = 1 + Math.sin(along * 17 + layer * 0.8) * 0.025 + notch;
      const x = across * profile.width * 0.5 * breadth * uneven;
      const y = profile.length * along - profile.length * 0.075 * Math.pow(along, 8) * across * across + rimWave;
      const cup = Math.sin(Math.PI * along) * (0.085 + 0.19 * (1 - across * across));
      const centerRidge =
        (0.021 * Math.exp(-across * across * 95) +
          0.006 * Math.exp(-Math.pow(Math.abs(across) - 0.34 - along * 0.08, 2) * 90)) *
        Math.sin(Math.PI * along);
      const fold = edge * (0.026 * Math.sin(along * 18 + across * 3 + layer));
      const z = cup + centerRidge + fold + profile.curl * Math.pow(along, 4);
      const frontIndex = row * rowLength + column;
      const backIndex = surfaceLength + frontIndex;
      const offset = frontIndex * 3;
      const backOffset = backIndex * 3;
      const thickness = 0.007 + Math.sin(Math.PI * along) * 0.005;

      positions[offset] = x;
      positions[offset + 1] = y;
      positions[offset + 2] = z;
      positions[backOffset] = x;
      positions[backOffset + 1] = y;
      positions[backOffset + 2] = z - thickness;

      const edgeTint = Math.min(1, Math.max(0, (Math.abs(across) - 0.68) / 0.32));
      const baseTint = Math.pow(1 - along, 3) * 0.22;
      color.copy(petalBase).lerp(petalEdge, edgeTint * 0.56 + Math.pow(along, 5) * 0.2);
      color.multiplyScalar(1 - baseTint);
      colors[offset] = color.r;
      colors[offset + 1] = color.g;
      colors[offset + 2] = color.b;
      colors[backOffset] = color.r * 0.82;
      colors[backOffset + 1] = color.g * 0.82;
      colors[backOffset + 2] = color.b * 0.82;

      if (row < rows && column < columns) {
        const a = row * rowLength + column;
        const b = a + rowLength;
        indices.push(a, a + 1, b, a + 1, b + 1, b);
        const backA = a + surfaceLength;
        const backB = b + surfaceLength;
        indices.push(backA, backB, backA + 1, backA + 1, backB, backB + 1);
      }
    }
  }

  const addEdge = (first: number, second: number) => {
    const backFirst = first + surfaceLength;
    const backSecond = second + surfaceLength;
    indices.push(first, backFirst, second, second, backFirst, backSecond);
  };
  for (let row = 0; row < rows; row += 1) {
    addEdge(row * rowLength, (row + 1) * rowLength);
    addEdge(row * rowLength + columns, (row + 1) * rowLength + columns);
  }
  for (let column = 0; column < columns; column += 1) {
    addEdge(column, column + 1);
    addEdge(rows * rowLength + column, rows * rowLength + column + 1);
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  geometry.computeBoundingSphere();
  return geometry;
}

function createLeafGeometry() {
  const rows = 24;
  const columns = 14;
  const rowLength = columns + 1;
  const surfaceLength = (rows + 1) * rowLength;
  const positions = new Float32Array(surfaceLength * 2 * 3);
  const colors = new Float32Array(surfaceLength * 2 * 3);
  const indices: number[] = [];
  const color = new THREE.Color();

  for (let row = 0; row <= rows; row += 1) {
    const along = row / rows;
    const shape = Math.pow(Math.sin(Math.PI * along), 0.76);
    for (let column = 0; column <= columns; column += 1) {
      const across = (column / columns) * 2 - 1;
      const serration = Math.sin(along * 58) * Math.pow(Math.abs(across), 4) * 0.014;
      const x = across * 0.34 * shape + serration;
      const y = along;
      const z = 0.07 * (1 - across * across) + Math.sin(Math.PI * along) * 0.026;
      const frontIndex = row * rowLength + column;
      const backIndex = surfaceLength + frontIndex;
      const offset = frontIndex * 3;
      const backOffset = backIndex * 3;
      positions[offset] = x;
      positions[offset + 1] = y;
      positions[offset + 2] = z;
      positions[backOffset] = x;
      positions[backOffset + 1] = y;
      positions[backOffset + 2] = z - 0.009;

      const vein = Math.exp(-across * across * 130) * 0.42;
      color.copy(leafBase).lerp(leafHighlight, 0.15 + along * 0.18 + vein);
      colors[offset] = color.r;
      colors[offset + 1] = color.g;
      colors[offset + 2] = color.b;
      colors[backOffset] = color.r * 0.78;
      colors[backOffset + 1] = color.g * 0.78;
      colors[backOffset + 2] = color.b * 0.78;

      if (row < rows && column < columns) {
        const a = row * rowLength + column;
        const b = a + rowLength;
        indices.push(a, a + 1, b, a + 1, b + 1, b);
        const backA = a + surfaceLength;
        const backB = b + surfaceLength;
        indices.push(backA, backB, backA + 1, backA + 1, backB, backB + 1);
      }
    }
  }

  const addEdge = (first: number, second: number) => {
    indices.push(
      first,
      first + surfaceLength,
      second,
      second,
      first + surfaceLength,
      second + surfaceLength,
    );
  };
  for (let row = 0; row < rows; row += 1) {
    addEdge(row * rowLength, (row + 1) * rowLength);
    addEdge(row * rowLength + columns, (row + 1) * rowLength + columns);
  }
  for (let column = 0; column < columns; column += 1) {
    addEdge(column, column + 1);
    addEdge(rows * rowLength + column, rows * rowLength + column + 1);
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  geometry.computeBoundingSphere();
  return geometry;
}

const petalGeometries = petalProfiles.map(createPetalGeometry);
const leafGeometry = createLeafGeometry();
export const flyingPetalGeometry = petalGeometries[0];

const petalMaterials = petalPalette.map(
  (color) =>
    new THREE.MeshPhysicalMaterial({
      color,
      vertexColors: true,
      side: THREE.DoubleSide,
      roughness: 0.34,
      metalness: 0,
      sheen: 0.72,
      sheenColor: new THREE.Color('#f7a7b5'),
      sheenRoughness: 0.58,
      clearcoat: 0.09,
      clearcoatRoughness: 0.48,
    }),
);
const leafMaterial = new THREE.MeshStandardMaterial({
  vertexColors: true,
  side: THREE.DoubleSide,
  roughness: 0.72,
});
const stemMaterial = new THREE.MeshStandardMaterial({
  color: '#36533c',
  roughness: 0.82,
});
const roseHeartGeometry = new THREE.SphereGeometry(0.16, 24, 18);
const roseHeartMaterial = new THREE.MeshPhysicalMaterial({
  color: '#a43b5b',
  roughness: 0.48,
  sheen: 0.72,
  sheenColor: new THREE.Color('#ef91a4'),
  clearcoat: 0.06,
});

export function createRose(
  stemLength: number,
  bloomOffsetX: number,
  density = 1,
  bloomOffsetZ = 0,
  leafCount = 3,
  paletteOffset = 0,
): RoseModel {
  const root = new THREE.Group();
  const blossom = new THREE.Group();
  const petals: PetalLayerMotion[] = [];
  const leaves: LeafMotion[] = [];
  const dummy = new THREE.Object3D();
  const layers = [
    { count: 16, radius: 0.18, tilt: 0.56 },
    { count: 14, radius: 0.14, tilt: 0.43 },
    { count: 12, radius: 0.1, tilt: 0.29 },
    { count: 10, radius: 0.07, tilt: 0.15 },
    { count: 9, radius: 0.045, tilt: 0.01 },
    { count: 8, radius: 0.025, tilt: -0.16 },
    { count: 7, radius: 0.01, tilt: -0.34 },
  ];

  blossom.position.set(bloomOffsetX, stemLength, bloomOffsetZ);
  root.add(blossom);

  for (let layerIndex = 0; layerIndex < layers.length; layerIndex += 1) {
    const layer = layers[layerIndex];
    const profile = petalProfiles[layerIndex];
    const count = Math.max(3, Math.round(layer.count * density));
    const mesh = new THREE.InstancedMesh(
      petalGeometries[layerIndex],
      petalMaterials[(layerIndex + paletteOffset) % petalMaterials.length],
      count,
    );
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    mesh.frustumCulled = false;
    mesh.castShadow = layerIndex < 3;
    mesh.receiveShadow = true;
    const instances: PetalInstanceMotion[] = [];

    for (let index = 0; index < count; index += 1) {
      const angle = (index / count) * Math.PI * 2 + layerIndex * 0.43;
      const scale = 0.91 + Math.random() * 0.18;
      const position = new THREE.Vector3(
        Math.sin(angle) * layer.radius,
        Math.cos(angle) * layer.radius * 0.62,
        layerIndex * 0.026,
      );
      const baseRotation = new THREE.Euler(
        layer.tilt * Math.sin(angle) + (Math.random() - 0.5) * 0.12,
        layer.tilt * Math.cos(angle) + (Math.random() - 0.5) * 0.12,
        -angle + (Math.random() - 0.5) * 0.16,
      );
      const scaleY = scale * (0.93 + Math.random() * 0.14);
      dummy.position.copy(position);
      dummy.rotation.copy(baseRotation);
      dummy.scale.set(scale, scaleY, scale);
      dummy.updateMatrix();
      mesh.setMatrixAt(index, dummy.matrix);
      instances.push({
        position,
        baseRotation,
        scale,
        scaleY,
        phase: Math.random() * Math.PI * 2,
        sway: 0.008 + Math.random() * 0.012 + profile.curl * 0.01,
      });
    }
    mesh.instanceMatrix.needsUpdate = true;
    mesh.computeBoundingSphere();
    blossom.add(mesh);
    petals.push({ mesh, instances });
  }

  const roseHeart = new THREE.Mesh(roseHeartGeometry, roseHeartMaterial);
  roseHeart.position.set(0, 0.015, 0.095);
  roseHeart.scale.set(0.9, 0.85, 0.5);
  blossom.add(roseHeart);

  const stemCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, -0.08),
    new THREE.Vector3(bloomOffsetX * 0.12, stemLength * 0.34, bloomOffsetZ * 0.12),
    new THREE.Vector3(bloomOffsetX * 0.78, stemLength * 0.7, bloomOffsetZ * 0.78),
    new THREE.Vector3(bloomOffsetX, stemLength, bloomOffsetZ),
  ]);
  const stem = new THREE.Mesh(
    new THREE.TubeGeometry(stemCurve, 56, 0.038, 8, false),
    stemMaterial,
  );
  stem.castShadow = true;
  stem.receiveShadow = true;
  root.add(stem);

  const leafPositions = [0.72, 0.81, 0.88];
  for (let index = 0; index < leafCount; index += 1) {
    const along = leafPositions[index];
    const side = index % 2 === 0 ? 1 : -1;
    const pivot = new THREE.Group();
    pivot.position.copy(stemCurve.getPointAt(along));
    pivot.rotation.set(0.12 * side, 0.08, side * (0.86 + Math.random() * 0.28));
    const leaf = new THREE.Mesh(leafGeometry, leafMaterial);
    const leafLength = stemLength * (0.15 + Math.random() * 0.035);
    leaf.scale.set(1, leafLength, 1);
    leaf.castShadow = true;
    leaf.receiveShadow = true;
    pivot.add(leaf);
    root.add(pivot);
    leaves.push({
      pivot,
      baseRotation: pivot.rotation.clone(),
      phase: Math.random() * Math.PI * 2,
    });
  }

  return { root, blossom, petals, leaves };
}
