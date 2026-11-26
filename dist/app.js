import * as THREE from 'three';
import { OrbitControls } from './orbit.js';
import { regions } from './regions.js';
import { createCanvasRenderer } from './canvas-renderer.js';

const get = id => document.getElementById(id);
const stateButtons = [...document.querySelectorAll('[data-state]')];
const regionButtons = new Map();
const states = {
  resting: {
    description: 'During this run the participant had no assigned language task.',
    legend: 'Blue areas on the 3D model show positive correlation with the posterior midline seed (r = 0.14–0.30+).',
    lower: .14, upper: .30, slice: 'Resting-state slice'
  },
  verbal: {
    description: 'The participant read literal, metaphorical, and absurd Spanish phrases and answered yes-or-no questions.',
    legend: 'Blue areas on the 3D model show the estimated BOLD response to metaphors minus literal phrases (0.75–3.0+ percentage points).',
    lower: .75, upper: 3, slice: 'Metaphor-task slice · run 1'
  }
};
let selectedRegion;
let selectedState = 'resting';
let updateModel = () => {};

function showRegion(id) {
  if (id === selectedRegion) return;
  selectedRegion = id;
  const region = regions[id];
  for (const [key, button] of regionButtons) {
    button.setAttribute('aria-pressed', String(key === id));
  }
  for (const field of ['name', 'location', 'explanation', 'example', 'question']) {
    get(field).textContent = region[field];
  }
  get('feedback').textContent = '';
  get('answers').replaceChildren(...region.options.map((option, index) => {
    const label = document.createElement('label');
    const input = document.createElement('input');
    input.type = 'radio';
    input.required = true;
    input.name = 'answer';
    input.value = index;
    label.append(input, ' ' + option);
    return label;
  }));
  updateModel();
}

function showState(id) {
  selectedState = id;
  for (const button of stateButtons) {
    button.setAttribute('aria-pressed', String(button.dataset.state === id));
  }
  get('description').textContent = states[id].description;
  get('legend').textContent = states[id].legend;
  get('scores').hidden = id !== 'verbal';
  get('scan-resting').hidden = id !== 'resting';
  get('scan-verbal').hidden = id !== 'verbal';
  get('scan-caption').textContent = states[id].slice;
  updateModel();
}

for (const [id, region] of Object.entries(regions)) {
  const button = document.createElement('button');
  button.type = 'button';
  button.textContent = region.name;
  button.addEventListener('click', () => showRegion(id));
  get('region-buttons').append(button);
  regionButtons.set(id, button);
}
for (const button of stateButtons) button.addEventListener('click', () => showState(button.dataset.state));
get('quiz').addEventListener('change', () => { get('feedback').textContent = ''; });
get('quiz').addEventListener('submit', event => {
  event.preventDefault();
  const answer = new FormData(event.currentTarget).get('answer');
  if (answer === null) return;
  const region = regions[selectedRegion];
  get('feedback').textContent = Number(answer) === region.correct
    ? 'Correct. ' + region.example
    : 'Try again. Review the region explanation for a hint.';
});
showRegion('cerebrum');
showState('resting');

async function startModel() {
  const stage = get('stage');
  const { default: model } = await import('./model-data.js');
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(39, 1, 1, 1800);
  const world = (x, y, z) => new THREE.Vector3(x, z - 20, -y);
  const vertices = new Float32Array(model.vertices.length);
  for (let i = 0; i < vertices.length; i += 3) {
    world(...model.vertices.slice(i, i + 3)).toArray(vertices, i);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(vertices, 3));
  geometry.setIndex(model.faces);
  const indices = geometry.index.array;
  let orientation = 0;
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  for (let i = 0; i < indices.length; i += 3) {
    a.fromArray(vertices, indices[i] * 3);
    b.fromArray(vertices, indices[i + 1] * 3);
    c.fromArray(vertices, indices[i + 2] * 3);
    orientation += a.dot(b.cross(c));
  }
  if (orientation < 0) {
    for (let i = 0; i < indices.length; i += 3) {
      [indices[i + 1], indices[i + 2]] = [indices[i + 2], indices[i + 1]];
    }
  }
  geometry.computeVertexNormals();
  const colors = new Float32Array(vertices.length);
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  const brain = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({
    vertexColors: true, roughness: .84
  }));
  scene.add(brain);
  scene.add(new THREE.HemisphereLight('#ffffff', '#565656', 1.15));
  const key = new THREE.DirectionalLight('#ffffff', 1.55);
  key.position.set(-180, 190, -150);
  scene.add(key);
  const fill = new THREE.DirectionalLight('#ffffff', .65);
  fill.position.set(100, 70, 140);
  scene.add(fill);

  const markers = [];
  const markerGeometry = new THREE.RingGeometry(2.1, 3.2, 28);
  const markerHitGeometry = new THREE.CircleGeometry(5, 24);
  const markerHitMaterial = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false });
  const landmarks = [
    ['frontal', -48, 49, 42], ['temporal', -65, -16, 6],
    ['parietal', -45, -38, 65], ['occipital', -21, -76, 23],
    ['cerebellum', -34, -62, -28], ['stem', -7, -22, -37],
    ['frontal', 48, 49, 42], ['temporal', 65, -16, 6],
    ['parietal', 45, -38, 65], ['occipital', 21, -76, 23]
  ];
  for (const [id, x, y, z] of landmarks) {
    const wanted = world(x, y, z);
    let best = Infinity;
    let nearest;
    for (let i = 0; i < vertices.length; i += 3) {
      a.fromArray(vertices, i);
      const distance = a.distanceToSquared(wanted);
      if (distance < best) {
        best = distance;
        nearest = i / 3;
      }
    }
    const marker = new THREE.Mesh(markerGeometry, new THREE.MeshBasicMaterial({ color: '#c0c0c0' }));
    const hitArea = new THREE.Mesh(markerHitGeometry, markerHitMaterial);
    marker.add(hitArea);
    const surfaceNormal = new THREE.Vector3().fromBufferAttribute(geometry.attributes.normal, nearest);
    marker.position.fromBufferAttribute(geometry.attributes.position, nearest).addScaledVector(surfaceNormal, 2.5);
    marker.userData.region = id;
    markers.push(marker);
    scene.add(marker);
  }

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  } catch (error) {
    console.info('WebGL unavailable; using Canvas rendering.', error);
    renderer = createCanvasRenderer(brain, markers);
  }
  renderer.domElement.setAttribute('aria-label', 'Rotatable fMRI brain surface');
  stage.append(renderer.domElement);
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enablePan = false;
  controls.minDistance = 105;
  controls.maxDistance = 600;


  const draw = () => {
    for (const marker of markers) marker.quaternion.copy(camera.quaternion);
    renderer.render(scene, camera);
  };
  controls.addEventListener('change', draw);
  updateModel = () => {
    const state = states[selectedState];
    const tissue = new THREE.Color('#838383');
    const groove = new THREE.Color('#383838');
    const hot = new THREE.Color('#289bff');
    const tint = new THREE.Color();
    const curvature = model.curvature;
    model[selectedState].forEach((value, i) => {
      const fraction = THREE.MathUtils.clamp((value - state.lower) / (state.upper - state.lower), 0, 1);
      const sulcus = THREE.MathUtils.clamp(.19 + curvature[i] * .15, .04, .34);
      tint.copy(tissue).lerp(groove, sulcus).lerp(hot, .94 * Math.sqrt(fraction)).toArray(colors, i * 3);
    });
    geometry.attributes.color.needsUpdate = true;
    for (const marker of markers) {
      const selected = marker.userData.region === selectedRegion;
      marker.material.color.set(selected ? '#ffffff' : '#bababa');
      marker.scale.setScalar(selected ? 1.32 : 1);
    }
    draw();
  };

  function resize() {
    if (!stage.clientWidth || !stage.clientHeight) return;
    camera.aspect = stage.clientWidth / stage.clientHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(stage.clientWidth, stage.clientHeight);
    draw();
  }

  function reset() {
    camera.position.set(-279, 37, -42).multiplyScalar(Math.max(1, 1 / camera.aspect));
    controls.target.set(0, 0, 0);
    controls.update();
  }
  get('reset').addEventListener('click', reset);
  for (const button of document.querySelectorAll('[data-camera]')) {
    button.addEventListener('click', () => {
      const action = button.dataset.camera;
      const offset = camera.position.clone().sub(controls.target);
      if (action === 'left' || action === 'right') {
        offset.applyAxisAngle(new THREE.Vector3(0, 1, 0), action === 'left' ? .3 : -.3);
      } else {
        const distance = offset.length() * (action === 'in' ? .82 : 1.22);
        offset.setLength(THREE.MathUtils.clamp(distance, controls.minDistance, controls.maxDistance));
      }
      camera.position.copy(offset.add(controls.target));
      controls.update();
    });
  }

  let pointerStart;
  const ray = new THREE.Raycaster();
  renderer.domElement.addEventListener('pointerdown', event => {
    pointerStart = [event.clientX, event.clientY];
  });
  renderer.domElement.addEventListener('pointerup', event => {
    if (!pointerStart || Math.hypot(event.clientX - pointerStart[0], event.clientY - pointerStart[1]) > 5) return;
    const rect = renderer.domElement.getBoundingClientRect();
    ray.setFromCamera(new THREE.Vector2(
      (event.clientX - rect.left) / rect.width * 2 - 1,
      1 - (event.clientY - rect.top) / rect.height * 2
    ), camera);
    const hit = ray.intersectObjects([brain, ...markers], true)[0];
    if (!hit) return;
    const region = hit.object.userData.region || hit.object.parent?.userData.region;
    if (region) {
      showRegion(region);
    } else {
      const closest = markers.reduce((best, marker) =>
        marker.position.distanceToSquared(hit.point) < best.position.distanceToSquared(hit.point) ? marker : best
      );
      if (closest.position.distanceTo(hit.point) < 13) showRegion(closest.userData.region);
    }
  });

  new ResizeObserver(resize).observe(stage);
  resize();
  reset();
  updateModel();
  get('loading').hidden = true;
}

startModel().catch(error => {
  console.error(error);
  get('loading').textContent = 'The 3D view could not load. The region buttons and quiz are still available.';
});
