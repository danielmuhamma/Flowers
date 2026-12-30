import * as THREE from 'three';

export type RibbonTailMotion = {
  pivot: THREE.Group;
  baseRotation: THREE.Euler;
  phase: number;
};

export type BouquetFinishing = {
  root: THREE.Group;
  ribbonTails: RibbonTailMotion[];
};

function createPaperPanel(startAngle: number, endAngle: number, panel: boolean) {
  const rows = 30;
  const columns = panel ? 20 : 88;
  const positions: number[] = [];
  const colors: number[] = [];
  const indices: number[] = [];
  const baseColor = new THREE.Color(panel ? '#f0c9cd' : '#dba6af');
  const color = new THREE.Color();

  for (let row = 0; row <= rows; row += 1) {
    const along = row / rows;
    const radiusX = 2.04 * (1 - along) + 0.4 * along;
    const radiusZ = 0.75 * (1 - along) + 0.24 * along;
    const panelWidth = panel ? 1 - along * 0.28 : 1;
    const angleCenter = (startAngle + endAngle) * 0.5;
    const angleSpan = endAngle - startAngle;

    for (let column = 0; column <= columns; column += 1) {
      const across = column / columns;
      const angle = angleCenter + (across - 0.5) * angleSpan * panelWidth;
      const fold =
        1 +
        Math.sin(angle * 7 + along * 2.5) * 0.052 +
        Math.sin(angle * 13 - along * 4.2) * 0.024;
      const highlight = Math.max(0, Math.sin(angle * 5 + along * 2.1)) * 0.09;
      const grain = Math.sin(row * 19.7 + column * 31.3) * 0.012;
      const topEdge = 0.96 + Math.sin(angle * 3) * 0.07 + Math.sin(angle * 7) * 0.025;
      positions.push(
        Math.sin(angle) * radiusX * fold,
        topEdge * (1 - along) -
          2.62 * along +
          Math.sin(angle * 4 + along * 5) * 0.06 * along * (1 - along),
        Math.cos(angle) * radiusZ * fold + (panel ? 0.025 : 0),
      );
      color.copy(baseColor).multiplyScalar(0.9 + highlight + grain);
      colors.push(color.r, color.g, color.b);

      if (row < rows && column < columns) {
        const a = row * (columns + 1) + column;
        const b = a + columns + 1;
        indices.push(a, a + 1, b, a + 1, b + 1, b);
      }
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  geometry.computeBoundingSphere();
  return geometry;
}

function createFanPanel(
  centerX: number,
  topHalfWidth: number,
  topY: number,
  depth: number,
  phase: number,
  colorHex: string,
) {
  const rows = 44;
  const columns = 32;
  const positions: number[] = [];
  const colors: number[] = [];
  const indices: number[] = [];
  const baseColor = new THREE.Color(colorHex);
  const color = new THREE.Color();

  for (let row = 0; row <= rows; row += 1) {
    const along = row / rows;
    const halfWidth = 0.13 + (topHalfWidth - 0.13) * Math.pow(along, 0.82);
    for (let column = 0; column <= columns; column += 1) {
      const across = (column / columns) * 2 - 1;
      const edge = Math.abs(across);
      const scallop = Math.sin(across * Math.PI * 4 + phase) * 0.075 * Math.pow(along, 2.4);
      const crease = Math.sin(across * 17 + along * 8 + phase) * 0.032 * along;
      const x = centerX * along + across * halfWidth + crease;
      const y =
        -2.62 +
        (topY - 0.22 * edge + scallop + 2.62) * along;
      const z =
        depth +
        Math.sin((across + 1) * Math.PI * 0.5) * 0.2 * along +
        Math.sin(across * 13 + along * 9 + phase) * 0.035 * along;

      positions.push(x, y, z);
      const foldShade =
        0.91 +
        Math.max(0, Math.sin(across * 7 + phase)) * 0.13 +
        Math.sin(row * 12.7 + column * 19.1 + phase) * 0.009;
      color.copy(baseColor).multiplyScalar(foldShade);
      colors.push(color.r, color.g, color.b);

      if (row < rows && column < columns) {
        const a = row * (columns + 1) + column;
        const b = a + columns + 1;
        indices.push(a, a + 1, b, a + 1, b + 1, b);
      }
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  geometry.computeBoundingSphere();
  return geometry;
}

function createRibbonBandGeometry(
  radiusX: number,
  radiusZ: number,
  y: number,
  width: number,
  offsetZ: number,
) {
  const segments = 96;
  const columns = 6;
  const positions: number[] = [];
  const colors: number[] = [];
  const indices: number[] = [];
  const highlight = new THREE.Color('#e9a1b0');
  const shade = new THREE.Color('#963a56');
  const color = new THREE.Color();

  for (let row = 0; row <= segments; row += 1) {
    const angle = (row / segments) * Math.PI * 2;
    const shimmer = Math.sin(angle * 12) * 0.009;
    for (let column = 0; column <= columns; column += 1) {
      const across = column / columns;
      const yOffset = (across - 0.5) * width;
      positions.push(
        Math.sin(angle) * (radiusX + shimmer),
        y + yOffset,
        Math.cos(angle) * (radiusZ + shimmer) + offsetZ,
      );
      color.copy(highlight).lerp(shade, 0.2 + Math.abs(across - 0.5) * 0.3 + shimmer);
      colors.push(color.r, color.g, color.b);

      if (row < segments && column < columns) {
        const a = row * (columns + 1) + column;
        const b = a + columns + 1;
        indices.push(a, b, a + 1, a + 1, b, b + 1);
      }
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  geometry.computeBoundingSphere();
  return geometry;
}

function createRibbonGeometry(points: THREE.Vector3[], width: number, tail: boolean, closed = false) {
  const curve = new THREE.CatmullRomCurve3(points, closed, 'catmullrom', 0.2);
  const rows = tail ? 48 : 68;
  const columns = 10;
  const positions: number[] = [];
  const colors: number[] = [];
  const indices: number[] = [];
  const highlight = new THREE.Color('#f5c5ce');
  const shade = new THREE.Color('#b75c76');
  const color = new THREE.Color();
  const center = new THREE.Vector3();
  const tangent = new THREE.Vector3();
  const side = new THREE.Vector3();

  for (let row = 0; row <= rows; row += 1) {
    const along = row / rows;
    curve.getPointAt(along, center);
    curve.getTangentAt(along, tangent);
    side.set(-tangent.y, tangent.x, 0).normalize();
    const widthScale = tail ? 0.9 + Math.sin(Math.PI * along) * 0.1 : 0.92 + Math.sin(Math.PI * along) * 0.08;

    for (let column = 0; column <= columns; column += 1) {
      const across = (column / columns) * 2 - 1;
      const edge = Math.abs(across);
      const fold = (1 - edge * edge) * 0.027 + Math.sin(along * 17 + across * 4) * 0.008;
      const notch = tail ? Math.pow(along, 12) * 0.12 * (1 - edge) : 0;
      positions.push(
        center.x + side.x * across * width * widthScale * 0.5,
        center.y + side.y * across * width * widthScale * 0.5 + notch,
        center.z + fold,
      );
      color.copy(highlight).lerp(shade, edge * 0.28 + Math.max(0, Math.sin(along * 21 + across * 5)) * 0.06);
      colors.push(color.r, color.g, color.b);

      if (row < rows && column < columns) {
        const a = row * (columns + 1) + column;
        const b = a + columns + 1;
        indices.push(a, a + 1, b, a + 1, b + 1, b);
      }
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  geometry.computeBoundingSphere();
  return geometry;
}

function createRibbonStrip(
  points: THREE.Vector3[],
  width: number,
  material: THREE.MeshPhysicalMaterial,
  tail = false,
  closed = false,
) {
  return new THREE.Mesh(createRibbonGeometry(points, width, tail, closed), material);
}

export function createBouquetFinishing(): BouquetFinishing {
  const root = new THREE.Group();
  const paperMaterial = new THREE.MeshStandardMaterial({
    vertexColors: true,
    side: THREE.DoubleSide,
    roughness: 0.84,
    metalness: 0,
  });
  const ribbonMaterial = new THREE.MeshPhysicalMaterial({
    color: '#e5a0ae',
    vertexColors: true,
    side: THREE.DoubleSide,
    roughness: 0.27,
    metalness: 0.04,
    sheen: 1,
    sheenColor: new THREE.Color('#ffe0e4'),
    sheenRoughness: 0.3,
    clearcoat: 0.2,
  });
  const paper = new THREE.Mesh(
    createPaperPanel(0, Math.PI * 2, false),
    paperMaterial,
  );
  paper.receiveShadow = true;
  paper.castShadow = true;
  root.add(paper);

  for (const center of [-1.22, -0.62, 0, 0.62, 1.22]) {
    const panel = new THREE.Mesh(
      createPaperPanel(center - 0.38, center + 0.38, true),
      paperMaterial,
    );
    panel.position.z = 0.018;
    panel.receiveShadow = true;
    panel.castShadow = true;
    root.add(panel);
  }

  const fanPanels = [
    { centerX: 0, halfWidth: 1.65, topY: 4.72, depth: -1.05, phase: 0.2, color: '#f0c3ca' },
    { centerX: -1.2, halfWidth: 1.48, topY: 4.38, depth: -0.9, phase: 1.7, color: '#e2aeb9' },
    { centerX: 1.2, halfWidth: 1.48, topY: 4.48, depth: -0.88, phase: 3.1, color: '#f4d0d2' },
    { centerX: -2.12, halfWidth: 0.92, topY: 3.92, depth: -0.76, phase: 4.2, color: '#efbdc4' },
    { centerX: 2.12, halfWidth: 0.92, topY: 4.02, depth: -0.74, phase: 5.4, color: '#e4aab5' },
  ];
  for (const panel of fanPanels) {
    const mesh = new THREE.Mesh(
      createFanPanel(
        panel.centerX,
        panel.halfWidth,
        panel.topY,
        panel.depth,
        panel.phase,
        panel.color,
      ),
      paperMaterial,
    );
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    root.add(mesh);
  }

  const rimPoints: THREE.Vector3[] = [];
  for (let index = 0; index <= 48; index += 1) {
    const angle = (index / 48) * Math.PI * 2;
    const topY = 0.96 + Math.sin(angle * 3) * 0.07 + Math.sin(angle * 7) * 0.025;
    rimPoints.push(
      new THREE.Vector3(
        Math.sin(angle) * 2.04,
        topY,
        Math.cos(angle) * 0.75,
      ),
    );
  }
  const rimCurve = new THREE.CatmullRomCurve3(rimPoints, true);
  root.add(
    new THREE.Mesh(
      new THREE.TubeGeometry(rimCurve, 96, 0.016, 8, true),
      new THREE.MeshStandardMaterial({ color: '#f0c8ce', roughness: 0.72 }),
    ),
  );

  const bow = new THREE.Group();
  const tieY = -1.78;
  bow.position.set(0, tieY, 0.38);
  root.add(bow);
  const tieRadiusX = 0.79;
  const tieRadiusZ = 0.37;
  const band = new THREE.Mesh(
    createRibbonBandGeometry(tieRadiusX, tieRadiusZ, tieY, 0.26, 0.18),
    ribbonMaterial,
  );
  band.castShadow = true;
  band.receiveShadow = true;
  root.add(band);
  const frontBand = createRibbonStrip(
    [
      new THREE.Vector3(-0.79, tieY, 0.2),
      new THREE.Vector3(-0.56, tieY, 0.42),
      new THREE.Vector3(-0.28, tieY, 0.53),
      new THREE.Vector3(0, tieY, 0.56),
      new THREE.Vector3(0.28, tieY, 0.53),
      new THREE.Vector3(0.56, tieY, 0.42),
      new THREE.Vector3(0.79, tieY, 0.2),
    ],
    0.26,
    ribbonMaterial,
  );
  const frontBandMaterial = ribbonMaterial.clone();
  frontBandMaterial.color.set('#c66d85');
  frontBandMaterial.vertexColors = false;
  frontBandMaterial.depthTest = false;
  frontBand.material = frontBandMaterial;
  frontBand.renderOrder = 1;
  frontBand.castShadow = true;
  root.add(frontBand);

  const leftLoop = [
    new THREE.Vector3(0, 0, 0.03),
    new THREE.Vector3(-0.2, 0.2, 0.02),
    new THREE.Vector3(-0.52, 0.39, 0.04),
    new THREE.Vector3(-0.84, 0.33, 0.08),
    new THREE.Vector3(-0.92, 0.13, 0.1),
    new THREE.Vector3(-0.72, 0.04, 0.08),
    new THREE.Vector3(-0.4, 0.1, 0.06),
    new THREE.Vector3(-0.13, 0.16, 0.04),
  ];
  const rightLoop = leftLoop.map((point) => new THREE.Vector3(-point.x, point.y, point.z));
  bow.add(createRibbonStrip(leftLoop, 0.2, ribbonMaterial, false, true));
  bow.add(createRibbonStrip(rightLoop, 0.2, ribbonMaterial, false, true));

  const knot = new THREE.Mesh(
    new THREE.SphereGeometry(0.18, 24, 16),
    new THREE.MeshPhysicalMaterial({
      color: '#d9879b',
      roughness: 0.3,
      sheen: 1,
      sheenColor: new THREE.Color('#ffe0e4'),
      clearcoat: 0.18,
    }),
  );
  knot.scale.set(1, 0.66, 0.55);
  knot.position.z = 0.2;
  bow.add(knot);

  const ribbonTails: RibbonTailMotion[] = [];
  const tailPaths = [
    [
      new THREE.Vector3(0, 0, 0.08),
      new THREE.Vector3(-0.1, -0.28, 0.09),
      new THREE.Vector3(-0.27, -0.58, 0.12),
      new THREE.Vector3(-0.2, -0.88, 0.1),
      new THREE.Vector3(-0.38, -1.18, 0.12),
    ],
    [
      new THREE.Vector3(0, 0, 0.08),
      new THREE.Vector3(0.12, -0.3, 0.1),
      new THREE.Vector3(0.31, -0.58, 0.14),
      new THREE.Vector3(0.23, -0.9, 0.11),
      new THREE.Vector3(0.42, -1.2, 0.14),
    ],
  ];

  for (const [index, points] of tailPaths.entries()) {
    const pivot = new THREE.Group();
    pivot.position.set(index === 0 ? -0.12 : 0.12, -0.02, 0.08);
    pivot.add(createRibbonStrip(points, 0.27, ribbonMaterial, true));
    bow.add(pivot);
    ribbonTails.push({
      pivot,
      baseRotation: pivot.rotation.clone(),
      phase: index * 1.7 + 0.4,
    });
  }

  return { root, ribbonTails };
}
