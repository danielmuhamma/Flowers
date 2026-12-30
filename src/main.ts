import * as THREE from 'three';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { createRose, flyingPetalGeometry, type RoseModel } from './rose';
import { createBouquetFinishing, type RibbonTailMotion } from './wrapping';

gsap.registerPlugin(ScrollTrigger);

const canvas = document.querySelector<HTMLCanvasElement>('#rose-canvas');
if (!canvas) throw new Error('The rose canvas could not be found.');

const musicToggleElement = document.querySelector<HTMLButtonElement>('.music-toggle');
const musicToggleLabelElement =
  musicToggleElement?.querySelector<HTMLElement>('.music-toggle-label');
if (!musicToggleElement || !musicToggleLabelElement) {
  throw new Error('The background music control could not be found.');
}
const musicToggle: HTMLButtonElement = musicToggleElement;
const musicToggleLabel: HTMLElement = musicToggleLabelElement;

const backgroundMusic = new Audio(`${import.meta.env.BASE_URL}audio/green-dept.mp3`);
backgroundMusic.preload = 'none';
backgroundMusic.loop = true;
backgroundMusic.volume = 0.35;

function setMusicPlaying(playing: boolean) {
  musicToggle.classList.toggle('is-playing', playing);
  musicToggle.setAttribute('aria-pressed', String(playing));
  musicToggle.setAttribute('aria-label', playing ? 'Jeda musik' : 'Putar musik');
  musicToggleLabel.textContent = playing ? 'Jeda musik' : 'Putar musik';
  if (playing) delete musicToggle.dataset.error;
}

backgroundMusic.addEventListener('play', () => setMusicPlaying(true));
backgroundMusic.addEventListener('pause', () => setMusicPlaying(false));
backgroundMusic.addEventListener('error', () => {
  musicToggle.dataset.error = 'true';
  musicToggle.setAttribute('aria-label', 'Musik gagal dimuat. Coba lagi.');
  musicToggleLabel.textContent = 'Coba lagi';
});

musicToggle.addEventListener('click', () => {
  if (!backgroundMusic.paused) {
    backgroundMusic.pause();
    return;
  }

  if (backgroundMusic.error) backgroundMusic.load();
  backgroundMusic.play().catch((error: unknown) => {
    musicToggle.dataset.error = 'true';
    musicToggle.setAttribute('aria-label', 'Musik gagal diputar. Coba lagi.');
    musicToggleLabel.textContent = 'Coba lagi';
    console.error('Background music could not be played.', error);
  });
});

const scene = new THREE.Scene();
scene.background = null;
scene.fog = new THREE.FogExp2('#241a20', 0.009);

const initialAimX = window.innerWidth < 700 ? 2.7 : 0.25;
const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 80);
camera.position.set(initialAimX, 1.05, 13.5);
camera.aspect = window.innerWidth / window.innerHeight;
camera.fov = window.innerWidth < 600 ? 43 : 36;
camera.updateProjectionMatrix();

const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: true,
  alpha: true,
  powerPreference: 'high-performance',
});
renderer.setClearColor(0x000000, 0);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, window.innerWidth < 700 ? 1.2 : 1.5));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.98;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;

scene.add(new THREE.HemisphereLight('#ffe8e5', '#394536', 1.55));

const keyLight = new THREE.DirectionalLight('#fff0ed', 2.8);
keyLight.position.set(-1.5, 7, 8);
keyLight.castShadow = true;
keyLight.shadow.mapSize.set(1024, 1024);
keyLight.shadow.camera.near = 0.5;
keyLight.shadow.camera.far = 24;
keyLight.shadow.camera.left = -7;
keyLight.shadow.camera.right = 7;
keyLight.shadow.camera.top = 7;
keyLight.shadow.camera.bottom = -6;
keyLight.shadow.bias = -0.00015;
keyLight.target.position.set(2.7, 0, 0);
scene.add(keyLight);
scene.add(keyLight.target);

const fillLight = new THREE.PointLight('#f7b2bd', 9, 13, 2);
fillLight.position.set(3.2, 3.1, 3.5);
scene.add(fillLight);

const rimLight = new THREE.PointLight('#d889a0', 18, 14, 2);
rimLight.position.set(1.1, 4.2, -3.8);
scene.add(rimLight);

const warmAccent = new THREE.PointLight('#ffe0ce', 4.5, 9, 2);
warmAccent.position.set(4.4, 2.1, 3.4);
scene.add(warmAccent);

const bouquet = new THREE.Group();
bouquet.position.set(2.7, 0, 0);
scene.add(bouquet);

type FlowerLayout = {
  x: number;
  y: number;
  z: number;
  scale: number;
  density: number;
  tiltX: number;
  tiltY: number;
  tiltZ: number;
};

type FlowerInstance = {
  model: RoseModel;
  phase: number;
  baseRotation: THREE.Euler;
  baseBlossomRotation: THREE.Euler;
};

function createFlowerRow(
  y: number,
  z: number,
  positions: number[],
  scales: number[],
  density: number,
): FlowerLayout[] {
  return positions.map((x, index) => ({
    x,
    y,
    z: z + (index % 2 === 0 ? 0.07 : -0.07),
    scale: scales[index],
    density,
    tiltX: ((index % 3) - 1) * 0.065,
    tiltY: Math.sign(x) * 0.16 + (index % 2 === 0 ? 0.025 : -0.025),
    tiltZ: Math.sin(index * 2.4 + y) * 0.055,
  }));
}

const flowerLayouts: FlowerLayout[] = [
  ...createFlowerRow(3.2, -0.52, [-1.38, -0.69, 0, 0.69, 1.38], [0.67, 0.71, 0.74, 0.71, 0.67], 0.3),
  ...createFlowerRow(
    2.62,
    -0.22,
    [-1.78, -1.19, -0.6, 0, 0.6, 1.19, 1.78],
    [0.72, 0.78, 0.82, 0.84, 0.82, 0.78, 0.72],
    0.34,
  ),
  ...createFlowerRow(
    1.98,
    0.22,
    [-1.55, -0.93, -0.31, 0.31, 0.93, 1.55],
    [0.76, 0.83, 0.9, 0.9, 0.83, 0.76],
    0.38,
  ),
  ...createFlowerRow(1.38, 0.36, [-1.08, -0.36, 0.36, 1.08], [0.7, 0.76, 0.76, 0.7], 0.34),
  ...createFlowerRow(0.88, 0.42, [-0.42, 0.42], [0.63, 0.63], 0.3),
];

const flowers: FlowerInstance[] = [];
for (const [index, layout] of flowerLayouts.entries()) {
  const baseX = layout.x * 0.08;
  const baseY = -3.12 + Math.sin(index * 1.7) * 0.035;
  const baseZ = layout.z * 0.08;
  const leafCount = layout.y >= 2.6 ? 3 : layout.y >= 1.9 ? 2 : layout.y >= 1.3 ? 1 : 0;
  const model = createRose(
    (layout.y - baseY) / layout.scale,
    (layout.x - baseX) / layout.scale,
    layout.density,
    (layout.z - baseZ) / layout.scale,
    leafCount,
    index % 5,
  );
  model.root.position.set(baseX, baseY, baseZ);
  model.root.scale.setScalar(layout.scale);
  model.root.rotation.set(layout.tiltX, layout.tiltY, layout.tiltZ);
  model.blossom.rotation.set(layout.tiltX * 0.7, layout.tiltY * 0.7, 0);
  bouquet.add(model.root);
  flowers.push({
    model,
    phase: Math.random() * Math.PI * 2,
    baseRotation: model.root.rotation.clone(),
    baseBlossomRotation: model.blossom.rotation.clone(),
  });
}

const finishing = createBouquetFinishing();
bouquet.add(finishing.root);
const ribbonTails: RibbonTailMotion[] = finishing.ribbonTails;

const dustCount = 180;
const dustPositions = new Float32Array(dustCount * 3);
for (let index = 0; index < dustCount; index += 1) {
  dustPositions[index * 3] = (Math.random() - 0.5) * 15;
  dustPositions[index * 3 + 1] = Math.random() * 9 - 1;
  dustPositions[index * 3 + 2] = (Math.random() - 0.5) * 8 - 3;
}
const dustGeometry = new THREE.BufferGeometry();
dustGeometry.setAttribute('position', new THREE.BufferAttribute(dustPositions, 3));
const dust = new THREE.Points(
  dustGeometry,
  new THREE.PointsMaterial({
    color: '#f1c0c6',
    size: 0.024,
    transparent: true,
    opacity: 0.34,
    sizeAttenuation: true,
    depthWrite: false,
  }),
);
scene.add(dust);

const flyingPetalCount = 144;
const flyingPetalMaterial = new THREE.MeshPhysicalMaterial({
  color: '#f5bdc6',
  vertexColors: true,
  side: THREE.DoubleSide,
  roughness: 0.42,
  sheen: 0.7,
  sheenColor: new THREE.Color('#ffd4da'),
  clearcoat: 0.1,
  transparent: true,
  opacity: 0.94,
});
const flyingPetals = new THREE.InstancedMesh(
  flyingPetalGeometry,
  flyingPetalMaterial,
  flyingPetalCount,
);
flyingPetals.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
flyingPetals.frustumCulled = false;
scene.add(flyingPetals);

type PetalFlight = {
  x: number;
  y: number;
  z: number;
  rotationX: number;
  rotationY: number;
  rotationZ: number;
  velocityX: number;
  velocityY: number;
  velocityZ: number;
  spinX: number;
  spinY: number;
  spinZ: number;
  scale: number;
  phase: number;
};

const petalFlights: PetalFlight[] = [];
const colorChoices = ['#e87991', '#f3a5b2', '#ce5875', '#ffd0d4'].map(
  (color) => new THREE.Color(color),
);
const cameraPose = {
  x: initialAimX,
  y: 1.05,
  z: 13.5,
  targetX: initialAimX,
  targetY: 1.05,
};
const dummy = new THREE.Object3D();

function randomBetween(minimum: number, maximum: number) {
  return minimum + Math.random() * (maximum - minimum);
}

function viewHalfHeightAt(z: number) {
  return Math.max(1, (cameraPose.z - z) * Math.tan(THREE.MathUtils.degToRad(camera.fov * 0.5)));
}

for (let index = 0; index < flyingPetalCount; index += 1) {
  const z = randomBetween(-3.8, 8.1);
  const halfHeight = viewHalfHeightAt(z);
  const halfWidth = halfHeight * camera.aspect;
  const flight: PetalFlight = {
    x: cameraPose.targetX + randomBetween(-halfWidth, halfWidth),
    y: cameraPose.targetY + randomBetween(-halfHeight, halfHeight),
    z,
    rotationX: randomBetween(-Math.PI, Math.PI),
    rotationY: randomBetween(-Math.PI, Math.PI),
    rotationZ: randomBetween(-Math.PI, Math.PI),
    velocityX: randomBetween(0.82, 1.68),
    velocityY: randomBetween(-0.16, 0.16),
    velocityZ: randomBetween(-0.02, 0.02),
    spinX: randomBetween(-0.65, 0.65),
    spinY: randomBetween(-0.55, 0.55),
    spinZ: randomBetween(-0.72, 0.72),
    scale: randomBetween(0.085, 0.27),
    phase: Math.random() * Math.PI * 2,
  };
  petalFlights.push(flight);
  flyingPetals.setColorAt(index, colorChoices[index % colorChoices.length]);
  dummy.position.set(flight.x, flight.y, flight.z);
  dummy.rotation.set(flight.rotationX, flight.rotationY, flight.rotationZ);
  dummy.scale.set(flight.scale, flight.scale, flight.scale);
  dummy.updateMatrix();
  flyingPetals.setMatrixAt(index, dummy.matrix);
}
if (flyingPetals.instanceColor) flyingPetals.instanceColor.needsUpdate = true;
flyingPetals.instanceMatrix.needsUpdate = true;

type FlyingRose = {
  model: RoseModel;
  baseScale: number;
  startDepth: number;
  phase: number;
  velocityX: number;
  velocityY: number;
  velocityZ: number;
  spinX: number;
  spinY: number;
  spinZ: number;
};

const flyingRoseCount = 24;
const flyingRoses: FlyingRose[] = [];
for (let index = 0; index < flyingRoseCount; index += 1) {
  const z = randomBetween(-4.8, 8.2);
  const halfHeight = viewHalfHeightAt(z);
  const halfWidth = halfHeight * camera.aspect;
  const x = cameraPose.targetX + randomBetween(-halfWidth, halfWidth);
  const laneCount = 6;
  const lane = index % laneCount;
  const y = cameraPose.targetY +
    ((lane + randomBetween(0.12, 0.88)) / laneCount - 0.5) * halfHeight * 1.8;
  const scale = z > 7 ? randomBetween(0.43, 0.59) : z > 1 ? randomBetween(0.3, 0.43) : randomBetween(0.2, 0.33);
  const model = createRose(0.34, 0, 0.3, 0, 0, index % 5);
  model.root.position.set(x, y, z);
  model.root.scale.setScalar(scale);
  model.root.rotation.set(
    randomBetween(-Math.PI, Math.PI),
    randomBetween(-Math.PI, Math.PI),
    randomBetween(-Math.PI, Math.PI),
  );
  model.blossom.rotation.set(
    randomBetween(-0.45, 0.45),
    randomBetween(-0.45, 0.45),
    randomBetween(-Math.PI, Math.PI),
  );
  model.root.traverse((object) => {
    object.castShadow = false;
    object.receiveShadow = false;
  });
  scene.add(model.root);
  flyingRoses.push({
    model,
    baseScale: scale,
    startDepth: cameraPose.z - z,
    phase: Math.random() * Math.PI * 2,
    velocityX: randomBetween(1.05, 1.8),
    velocityY: randomBetween(-0.055, 0.055),
    velocityZ: randomBetween(-0.018, 0.018),
    spinX: randomBetween(-0.095, 0.095),
    spinY: randomBetween(-0.11, 0.11),
    spinZ: randomBetween(-0.12, 0.12),
  });
}

const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const pointer = { x: 0, y: 0, targetX: 0, targetY: 0 };
const heroCopy = document.querySelector('.hero-copy');
const letterCaption = document.querySelector('.letter-caption');

if (reducedMotion) {
  gsap.set(['.hero-copy > *', '.letter-copy > *', letterCaption], { autoAlpha: 1, y: 0 });
} else {
  gsap.from('.hero-copy > *', {
    autoAlpha: 0,
    y: 18,
    duration: 1,
    delay: 0.3,
    stagger: 0.13,
    ease: 'power2.out',
  });
}

const scrollTimeline = gsap.timeline({
  scrollTrigger: {
    trigger: '.hero',
    start: 'top top',
    endTrigger: '.letter',
    end: 'bottom bottom',
    scrub: 0.9,
  },
});
scrollTimeline
  .to(
    cameraPose,
    {
      x: 2.7,
      y: 2.05,
      z: 5.2,
      targetX: 2.7,
      targetY: 2.05,
      duration: 0.58,
      ease: 'none',
    },
    0,
  )
  .to(
    bouquet.scale,
    { x: 1.08, y: 1.08, z: 1.08, duration: 0.58, ease: 'none' },
    0,
  )
  .to(
    heroCopy,
    { autoAlpha: 0, y: -30, duration: 0.24, ease: 'none' },
    0.08,
  )
  .fromTo(
    '.letter-copy > *',
    { autoAlpha: 0, y: 26 },
    { autoAlpha: 1, y: 0, duration: 0.42, stagger: 0.1, ease: 'none' },
    0.55,
  )
  .fromTo(
    letterCaption,
    { autoAlpha: 0 },
    { autoAlpha: 1, duration: 0.24, ease: 'none' },
    0.76,
  );

let width = 0;
let height = 0;
function resize() {
  width = window.innerWidth;
  height = window.innerHeight;
  camera.aspect = width / height;
  camera.fov = width < 600 ? 43 : 36;
  camera.updateProjectionMatrix();
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, width < 700 ? 1.2 : 1.5));
  renderer.setSize(width, height, false);
  ScrollTrigger.refresh();
}
window.addEventListener('resize', resize);
resize();

window.addEventListener('pointermove', (event) => {
  pointer.targetX = (event.clientX / window.innerWidth - 0.5) * 2;
  pointer.targetY = (event.clientY / window.innerHeight - 0.5) * 2;
});

const timer = new THREE.Timer();
timer.connect(document);
let hasRendered = false;

function updateFlyingPetals(delta: number, elapsed: number) {
  const motionScale = reducedMotion ? 0.16 : 1;

  for (let index = 0; index < petalFlights.length; index += 1) {
    const petal = petalFlights[index];
    const halfHeight = viewHalfHeightAt(petal.z);
    const halfWidth = halfHeight * camera.aspect;
    petal.x +=
      (petal.velocityX +
        Math.sin(elapsed * 0.72 + petal.phase) * 0.1 +
        pointer.x * 0.035) *
      delta *
      motionScale;
    petal.y +=
      (petal.velocityY +
        Math.cos(elapsed * 0.55 + petal.phase) * 0.08 -
        pointer.y * 0.025) *
      delta *
      motionScale;
    petal.z += petal.velocityZ * delta * motionScale;
    petal.rotationX += petal.spinX * delta * motionScale;
    petal.rotationY += petal.spinY * delta * motionScale;
    petal.rotationZ += petal.spinZ * delta * motionScale;

    if (petal.x > cameraPose.targetX + halfWidth + 0.8) {
      petal.x = cameraPose.targetX - halfWidth - randomBetween(0.4, 1.7);
      petal.y = randomBetween(cameraPose.targetY - halfHeight, cameraPose.targetY + halfHeight);
    }
    if (petal.z > cameraPose.z - 1.8) {
      petal.z = -7;
    } else if (petal.z < -8) {
      petal.z = Math.min(7, cameraPose.z - 2.4);
    }
    if (petal.y > cameraPose.targetY + halfHeight + 0.8) {
      petal.y = cameraPose.targetY - halfHeight - 0.8;
    } else if (petal.y < cameraPose.targetY - halfHeight - 0.8) {
      petal.y = cameraPose.targetY + halfHeight + 0.8;
    }

    dummy.position.set(petal.x, petal.y, petal.z);
    dummy.rotation.set(petal.rotationX, petal.rotationY, petal.rotationZ);
    dummy.scale.set(petal.scale, petal.scale, petal.scale);
    dummy.updateMatrix();
    flyingPetals.setMatrixAt(index, dummy.matrix);
  }
  flyingPetals.instanceMatrix.needsUpdate = true;
}

function updateFlyingRoses(delta: number, elapsed: number) {
  const motionScale = reducedMotion ? 0.2 : 1;
  for (const rose of flyingRoses) {
    const root = rose.model.root;
    root.position.x +=
      (rose.velocityX + Math.sin(elapsed * 0.42 + rose.phase) * 0.11) * delta * motionScale;
    root.position.y +=
      (rose.velocityY + Math.cos(elapsed * 0.38 + rose.phase) * 0.13) * delta * motionScale;
    root.position.z = THREE.MathUtils.clamp(root.position.z + rose.velocityZ * delta, -4.8, 8.2);
    root.rotation.x +=
      (rose.spinX + Math.sin(elapsed * 0.3 + rose.phase) * 0.035) * delta * motionScale;
    root.rotation.y += rose.spinY * delta * motionScale;
    root.rotation.z +=
      (rose.spinZ + Math.cos(elapsed * 0.34 + rose.phase) * 0.045) * delta * motionScale;

    const halfHeight = viewHalfHeightAt(root.position.z);
    const halfWidth = halfHeight * camera.aspect;
    const leftEdge = cameraPose.targetX - halfWidth;
    const rightEdge = cameraPose.targetX + halfWidth;
    if (root.position.x > rightEdge + 0.8) {
      root.position.x = leftEdge - randomBetween(0.5, Math.max(0.8, halfWidth * 0.34));
      root.position.y = randomBetween(
        cameraPose.targetY - halfHeight * 0.88,
        cameraPose.targetY + halfHeight * 0.88,
      );
    }
    if (root.position.y > cameraPose.targetY + halfHeight + 0.65) {
      root.position.y = cameraPose.targetY - halfHeight - 0.65;
    } else if (root.position.y < cameraPose.targetY - halfHeight - 0.65) {
      root.position.y = cameraPose.targetY + halfHeight + 0.65;
    }

    const currentDepth = Math.max(2.2, cameraPose.z - root.position.z);
    const depthScale = Math.pow(rose.startDepth / currentDepth, 0.28);
    root.scale.setScalar(THREE.MathUtils.clamp(rose.baseScale * depthScale, 0.14, 0.92));
  }
}

function render(timestamp = performance.now()) {
  timer.update(timestamp);
  const elapsed = timer.getElapsed();
  const delta = Math.min(timer.getDelta(), 0.05);
  pointer.x += (pointer.targetX - pointer.x) * 0.045;
  pointer.y += (pointer.targetY - pointer.y) * 0.045;

  camera.position.set(
    cameraPose.x + pointer.x * 0.19,
    cameraPose.y - pointer.y * 0.11 + Math.sin(elapsed * 0.2) * 0.018,
    cameraPose.z,
  );
  camera.lookAt(
    cameraPose.targetX + pointer.x * 0.045,
    cameraPose.targetY + Math.sin(elapsed * 0.16) * 0.012,
    0,
  );

  for (const flower of flowers) {
    const breeze = reducedMotion ? 0.22 : 1;
    const slowSway = Math.sin(elapsed * 0.37 + flower.phase);
    const softGust = Math.sin(elapsed * 0.19 + flower.phase * 1.7);
    flower.model.root.rotation.set(
      flower.baseRotation.x + softGust * 0.008 * breeze + pointer.y * 0.012,
      flower.baseRotation.y + slowSway * 0.01 * breeze + pointer.x * 0.014,
      flower.baseRotation.z + slowSway * 0.009 * breeze,
    );
    flower.model.blossom.rotation.set(
      flower.baseBlossomRotation.x + Math.sin(elapsed * 0.51 + flower.phase) * 0.012 * breeze,
      flower.baseBlossomRotation.y + Math.cos(elapsed * 0.43 + flower.phase) * 0.014 * breeze,
      Math.sin(elapsed * 0.31 + flower.phase) * 0.01 * breeze,
    );
    for (const petalLayer of flower.model.petals) {
      for (const [index, petal] of petalLayer.instances.entries()) {
        const motion = Math.sin(elapsed * 0.64 + petal.phase) * petal.sway * breeze;
        dummy.position.copy(petal.position);
        dummy.rotation.set(
          petal.baseRotation.x + motion,
          petal.baseRotation.y +
            Math.cos(elapsed * 0.54 + petal.phase) * petal.sway * 0.6 * breeze,
          petal.baseRotation.z +
            Math.sin(elapsed * 0.34 + petal.phase) * petal.sway * 0.28 * breeze,
        );
        dummy.scale.set(petal.scale, petal.scaleY, petal.scale);
        dummy.updateMatrix();
        petalLayer.mesh.setMatrixAt(index, dummy.matrix);
      }
      petalLayer.mesh.instanceMatrix.needsUpdate = true;
    }
    for (const leaf of flower.model.leaves) {
      leaf.pivot.rotation.set(
        leaf.baseRotation.x + Math.sin(elapsed * 0.62 + leaf.phase) * 0.018 * breeze,
        leaf.baseRotation.y + Math.cos(elapsed * 0.43 + leaf.phase) * 0.018 * breeze,
        leaf.baseRotation.z + Math.sin(elapsed * 0.72 + leaf.phase) * 0.035 * breeze,
      );
    }
  }

  updateFlyingRoses(delta, elapsed);
  bouquet.rotation.set(
    Math.sin(elapsed * 0.16) * 0.003,
    pointer.x * 0.012 + Math.sin(elapsed * 0.19) * 0.005,
    Math.sin(elapsed * 0.14) * 0.003,
  );
  for (const tail of ribbonTails) {
    tail.pivot.rotation.set(
      tail.baseRotation.x + Math.sin(elapsed * 0.72 + tail.phase) * 0.035,
      tail.baseRotation.y + Math.cos(elapsed * 0.53 + tail.phase) * 0.018,
      tail.baseRotation.z + Math.sin(elapsed * 0.66 + tail.phase) * 0.042,
    );
  }
  dust.rotation.y = Math.sin(elapsed * 0.025) * 0.025;
  updateFlyingPetals(delta, elapsed);
  renderer.render(scene, camera);

  if (!hasRendered) {
    document.body.classList.add('webgl-ready');
    hasRendered = true;
  }
  requestAnimationFrame(render);
}

render();
