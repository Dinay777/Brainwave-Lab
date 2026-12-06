import * as THREE from 'three';
import { OrbitControls } from './orbit.js';
import { regions } from './regions.js';
import { createCanvasRenderer } from './canvas-renderer.js';

const get = id => document.getElementById(id);
const regionButtons = new Map();
const tabs = [get('predict-tab'), get('inspect-tab')];
const spots = {
  highlighted: {
    vertex: 9192,
    title: 'Blue spot · front-left surface',
    observation: 'The estimated fMRI signal was stronger here when the participant read metaphors.',
    interpretation: 'The map shows where the signal differed for this person. To think about why, compare this observation with what researchers have learned about language.'
  },
  unhighlighted: {
    vertex: 5033,
    title: 'Gray spot · farther back on the left',
    observation: 'At this spot, the map doesn’t show a stronger signal for metaphors.',
    interpretation: 'It could still have responded during both reading tasks.'
  }
};
const displayMinimum = .75;
const displayMaximum = 3;
const recorded = new Set();
let selectedRegion;
let selectedSpot;
let comparisonVisible = false;
let modelTask;
let placeMarker = () => {};
let updateModel = () => {};

function openTab(tab) {
  for (const button of tabs) {
    const active = button === tab;
    button.setAttribute('aria-selected', String(active));
    button.tabIndex = active ? 0 : -1;
    get(button.getAttribute('aria-controls')).hidden = !active;
  }
  if (tab === get('inspect-tab')) {
    const prediction = get('prediction').value.trim();
    const note = get('prediction-note');
    note.textContent = prediction ? 'Your prediction: ' + prediction : 'You can visit Predict to record what you expect before revealing the map.';
    modelTask ??= startModel().catch(error => {
      console.error(error);
      get('loading').textContent = 'The 3D brain couldn’t load. You can still read and record both observations.';
    });
  }
}

for (const tab of tabs) {
  tab.addEventListener('click', () => openTab(tab));
  tab.addEventListener('keydown', event => {
    if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
    event.preventDefault();
    const next = event.key === 'Home' ? tabs[0] : event.key === 'End' ? tabs[1] : tabs.find(button => button !== tab);
    openTab(next);
    next.focus();
  });
}

const predictPanels = [...document.querySelectorAll('[data-predict-panel]')];
const predictSteps = [...document.querySelectorAll('[data-predict-step]')];
let furthestPredictStep = 0;

function openPredictStep(index) {
  furthestPredictStep = Math.max(furthestPredictStep, index);
  predictPanels.forEach((panel, step) => { panel.hidden = step !== index; });
  predictSteps.forEach((button, step) => {
    button.disabled = step > furthestPredictStep;
    if (step === index) button.setAttribute('aria-current', 'step');
    else button.removeAttribute('aria-current');
  });
  predictPanels[index].querySelector('h1, h2').focus();
}
for (const button of document.querySelectorAll('[data-go-to], [data-predict-step]')) {
  button.addEventListener('click', () => {
    openPredictStep(Number(button.dataset.goTo ?? button.dataset.predictStep));
  });
}

get('plan').addEventListener('submit', event => {
  event.preventDefault();
  const feedback = get('plan-feedback');
  if (get('independent').value !== 'phrase') {
    feedback.textContent = 'Look at what changes between the two groups of phrases.';
    get('independent').focus();
    return;
  }
  if (get('dependent').value !== 'bold') {
    feedback.textContent = 'Look for the signal measured by fMRI.';
    get('dependent').focus();
    return;
  }
  const blank = ['hypothesis', 'prediction'].map(get).find(field => !field.value.trim());
  if (blank) {
    feedback.textContent = 'Write a hypothesis and a prediction to complete your plan.';
    blank.focus();
    return;
  }
  feedback.textContent = '';
  openTab(get('inspect-tab'));
  get('inspect-tab').focus();
});

function showSpot(id) {
  selectedSpot = id;
  for (const key of Object.keys(spots)) get(key).setAttribute('aria-pressed', String(key === id));
  const card = get('observation');
  const spot = spots[id];
  const title = document.createElement('h3');
  const observation = document.createElement('p');
  const interpretation = document.createElement('p');
  title.textContent = spot.title;
  observation.textContent = spot.observation;
  interpretation.textContent = spot.interpretation;
  card.replaceChildren(title, observation, interpretation);
  card.hidden = false;
  get('region-context').hidden = id !== 'highlighted';
  get('record').hidden = false;
  get('record').disabled = recorded.has(id);
  get('record').textContent = recorded.has(id) ? 'Saved to notebook' : 'Add to notebook';
  get('record-status').textContent = '';
  placeMarker();
  updateModel();
}

get('comparison').addEventListener('click', () => {
  comparisonVisible = !comparisonVisible;
  const button = get('comparison');
  button.setAttribute('aria-pressed', String(comparisonVisible));
  button.textContent = comparisonVisible ? 'Hide the color layer' : 'Reveal the differences';
  get('map-guide').hidden = !comparisonVisible;
  for (const id of Object.keys(spots)) get(id).disabled = !comparisonVisible;
  if (comparisonVisible && selectedSpot) {
    showSpot(selectedSpot);
  } else {
    get('observation').hidden = true;
    get('region-context').hidden = true;
    get('record').hidden = true;
    get('record-status').textContent = '';
    updateModel();
  }
});
for (const id of Object.keys(spots)) get(id).addEventListener('click', () => showSpot(id));

get('record').addEventListener('click', () => {
  if (!selectedSpot || recorded.has(selectedSpot)) return;
  recorded.add(selectedSpot);
  const spot = spots[selectedSpot];
  const note = document.createElement('li');
  const title = document.createElement('strong');
  title.textContent = spot.title;
  note.append(title, document.createTextNode(spot.observation));
  get('notes').append(note);
  get('empty-notes').hidden = true;
  get('record').disabled = true;
  get('record').textContent = 'Saved to notebook';
  get('record-status').textContent = 'Observation saved.';
});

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
}

for (const [id, region] of Object.entries(regions)) {
  const button = document.createElement('button');
  button.type = 'button';
  button.textContent = region.name;
  button.addEventListener('click', () => showRegion(id));
  get('region-buttons').append(button);
  regionButtons.set(id, button);
}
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

  const marker = new THREE.Mesh(
    new THREE.RingGeometry(2.1, 3.2, 28),
    new THREE.MeshBasicMaterial({ color: '#8b4312' })
  );
  marker.renderOrder = 1;
  marker.visible = false;
  scene.add(marker);
  const markers = [];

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
    marker.quaternion.copy(camera.quaternion);
    renderer.render(scene, camera);
  };
  controls.addEventListener('change', draw);

  placeMarker = () => {
    if (!selectedSpot) return;
    const index = spots[selectedSpot].vertex;
    marker.position.fromBufferAttribute(geometry.attributes.position, index);
    marker.position.x -= 1.5;
  };

  updateModel = () => {
    const tissue = new THREE.Color('#838383');
    const groove = new THREE.Color('#383838');
    const hot = new THREE.Color('#289bff');
    const tint = new THREE.Color();
    model.verbal.forEach((value, i) => {
      const fraction = comparisonVisible
        ? THREE.MathUtils.clamp((value - displayMinimum) / (displayMaximum - displayMinimum), 0, 1)
        : 0;
      const sulcus = THREE.MathUtils.clamp(.19 + model.curvature[i] * .15, .04, .34);
      tint.copy(tissue).lerp(groove, sulcus).lerp(hot, .94 * Math.sqrt(fraction)).toArray(colors, i * 3);
    });
    geometry.attributes.color.needsUpdate = true;
    marker.visible = comparisonVisible && Boolean(selectedSpot);
    markers.splice(0, markers.length, ...(marker.visible ? [marker] : []));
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
    camera.position.set(-279, 0, 0).multiplyScalar(Math.max(1, 1 / camera.aspect));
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

  new ResizeObserver(resize).observe(stage);
  resize();
  reset();
  if (comparisonVisible && selectedSpot) placeMarker();
  updateModel();
  get('loading').hidden = true;
}
