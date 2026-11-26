import * as THREE from 'three';

// Project and shade the same mesh when a WebGL context is unavailable.
export function createCanvasRenderer(brain, markers) {
  const domElement = document.createElement('canvas');
  const context = domElement.getContext('2d');
  if (!context) throw new Error('Canvas rendering is unavailable');

  const { position, normal, color } = brain.geometry.attributes;
  const index = brain.geometry.index.array;
  const projected = new Float32Array(position.count * 3);
  const shades = new Float32Array(position.count * 3);
  const order = [];
  const vertex = new THREE.Vector3();
  const light = new THREE.Vector3(-.6, .7, -.5).normalize();
  const ray = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  let width = 0;
  let height = 0;

  function setSize(w, h) {
    const ratio = Math.min(window.devicePixelRatio || 1, 1.5);
    width = domElement.width = Math.round(w * ratio);
    height = domElement.height = Math.round(h * ratio);
    domElement.style.width = w + 'px';
    domElement.style.height = h + 'px';
  }

  function render(scene, camera) {
    if (!width || !height || !camera.position.lengthSq()) return;
    camera.updateMatrixWorld();
    scene.updateMatrixWorld();
    context.clearRect(0, 0, width, height);
    order.length = 0;
    const { array: points } = position;
    const { array: normals } = normal;
    const { array: colors } = color;
    for (let i = 0; i < points.length; i += 3) {
      vertex.fromArray(points, i).project(camera);
      projected[i] = (vertex.x + 1) * width / 2;
      projected[i + 1] = (1 - vertex.y) * height / 2;
      projected[i + 2] = vertex.z;
      const diffuse = Math.max(0, vertex.fromArray(normals, i).dot(light));
      const brightness = .47 + .85 * diffuse;
      for (let channel = 0; channel < 3; channel++) {
        const linear = colors[i + channel] * brightness;
        const srgb = linear <= .0031308 ? 12.92 * linear : 1.055 * linear ** (1 / 2.4) - .055;
        shades[i + channel] = 255 * srgb;
      }
    }

    for (let i = 0; i < index.length; i += 3) {
      const a = index[i] * 3, b = index[i + 1] * 3, c = index[i + 2] * 3;
      const cross = (projected[b] - projected[a]) * (projected[c + 1] - projected[a + 1])
        - (projected[b + 1] - projected[a + 1]) * (projected[c] - projected[a]);
      if (cross >= 0 || projected[a + 2] < -1 || projected[b + 2] < -1 || projected[c + 2] < -1) continue;
      order.push([projected[a + 2] + projected[b + 2] + projected[c + 2], a, b, c]);
    }
    order.sort((a, b) => b[0] - a[0]);
    context.lineWidth = .65;
    for (const [, a, b, c] of order) {
      const channel = offset => Math.min(255, Math.round((shades[a + offset] + shades[b + offset] + shades[c + offset]) / 3));
      context.fillStyle = context.strokeStyle = 'rgb(' + channel(0) + ',' + channel(1) + ',' + channel(2) + ')';
      context.beginPath();
      context.moveTo(projected[a], projected[a + 1]);
      context.lineTo(projected[b], projected[b + 1]);
      context.lineTo(projected[c], projected[c + 1]);
      context.closePath();
      context.fill();
      context.stroke();
    }
    for (const marker of markers) {
      vertex.copy(marker.position).project(camera);
      if (vertex.z < -1 || vertex.z > 1) continue;
      ray.setFromCamera(ndc.set(vertex.x, vertex.y), camera);
      ray.far = Math.max(0, camera.position.distanceTo(marker.position) - .75);
      if (ray.intersectObject(brain, false).length) continue;
      const radius = Math.max(3, marker.scale.x * height * 4.3 / camera.position.distanceTo(marker.position));
      context.strokeStyle = '#' + marker.material.color.getHexString();
      context.lineWidth = Math.max(1, radius / 3);
      context.beginPath();
      context.arc((vertex.x + 1) * width / 2, (1 - vertex.y) * height / 2, radius, 0, Math.PI * 2);
      context.stroke();
    }
  }

  return { domElement, setSize, render };
}
