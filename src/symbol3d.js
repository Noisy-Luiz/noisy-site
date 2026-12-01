// Símbolo da Noisy em 3D no topo da home (three.js, carregado só no desktop).
import * as THREE from 'three';
import { SVGLoader } from 'three/examples/jsm/loaders/SVGLoader.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

const SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 73 44">
<path fill-rule="evenodd" d="M39.05,2.15c9.71,0,17.79,1.86,23.35,5.39,5.5,3.48,8.28,8.34,8.28,14.44s-2.79,10.96-8.28,14.44c-5.57,3.52-13.64,5.39-23.35,5.39s-17.73-1.86-23.29-5.39c-5.49-3.48-8.28-8.34-8.28-14.44s2.78-10.96,8.28-14.44c5.56-3.52,13.61-5.39,23.29-5.39M39.05.12C18.84.12,5.46,8.04,5.46,21.98s13.38,21.85,33.59,21.85,33.66-7.91,33.66-21.85S59.33.12,39.05.12h0Z"/>
<path fill-rule="evenodd" d="M33.72,2.15c9.71,0,17.79,1.86,23.35,5.39,5.5,3.48,8.28,8.34,8.28,14.44s-2.79,10.96-8.28,14.44c-5.57,3.52-13.64,5.39-23.35,5.39s-17.73-1.86-23.29-5.39c-5.49-3.48-8.28-8.34-8.28-14.44s2.78-10.96,8.28-14.44c5.56-3.52,13.61-5.39,23.29-5.39M33.72.12C13.51.12.12,8.04.12,21.98s13.38,21.85,33.59,21.85,33.66-7.91,33.66-21.85S54,.12,33.72.12h0Z"/>
<path fill-rule="evenodd" d="M33.73,9.82c12.41,0,19.82,4.55,19.82,12.16s-7.41,12.16-19.82,12.16-19.78-4.55-19.78-12.16,7.39-12.16,19.78-12.16M33.73,7.79c-13.12,0-21.8,5.14-21.8,14.18s8.68,14.18,21.8,14.18,21.85-5.14,21.85-14.18-8.68-14.18-21.85-14.18h0Z"/>
<path fill-rule="evenodd" d="M33.74,17.49c1.88,0,8.01.32,8.01,4.49s-6.13,4.49-8.01,4.49-7.99-.32-7.99-4.49,6.11-4.49,7.99-4.49M33.74,15.46c-6.02,0-10.01,2.36-10.01,6.51s3.99,6.51,10.01,6.51,10.03-2.36,10.03-6.51-3.99-6.51-10.03-6.51h0Z"/>
</svg>`;

export function mountSymbol(hero) {
  const canvas = document.createElement('canvas');
  canvas.setAttribute('aria-hidden', 'true');
  Object.assign(canvas.style, { position: 'absolute', inset: '0', width: '100%', height: '100%', pointerEvents: 'none', zIndex: '1', opacity: '0', transition: 'opacity 1.6s ease' });
  const first = hero.querySelector('canvas');
  if (first && first.nextSibling) hero.insertBefore(canvas, first.nextSibling); else hero.appendChild(canvas);

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
  camera.position.set(0, 0, 9);

  const data = new SVGLoader().parse(SVG);
  const group = new THREE.Group();
  const mat = new THREE.MeshPhysicalMaterial({ color: 0x1a1918, metalness: 0.6, roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.08 });
  const red = new THREE.MeshPhysicalMaterial({ color: 0xe82600, metalness: 0.2, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.1 });
  data.paths.forEach((p, idx) => {
    SVGLoader.createShapes(p).forEach((shape) => {
      const geo = new THREE.ExtrudeGeometry(shape, { depth: 3.2, bevelEnabled: true, bevelThickness: 0.5, bevelSize: 0.35, bevelSegments: 6, curveSegments: 48 });
      const m = new THREE.Mesh(geo, idx === 3 ? red : mat);
      m.position.z = -idx * 0.9;
      group.add(m);
    });
  });
  const box = new THREE.Box3().setFromObject(group);
  const c = box.getCenter(new THREE.Vector3());
  group.children.forEach((m) => { m.position.x -= c.x; m.position.y -= c.y; });
  const pivot = new THREE.Group();
  pivot.add(group);
  group.scale.set(0.055, -0.055, 0.055);
  scene.add(pivot);
  const key = new THREE.DirectionalLight(0xffffff, 1.4); key.position.set(3, 4, 6); scene.add(key);
  const rim = new THREE.DirectionalLight(0xff5a3c, 1.2); rim.position.set(-5, -2, -3); scene.add(rim);

  let mx = 0, my = 0, tx = 0, ty = 0, visible = true;
  addEventListener('mousemove', (e) => { mx = e.clientX / innerWidth - 0.5; my = e.clientY / innerHeight - 0.5; }, { passive: true });
  new IntersectionObserver(([en]) => { visible = en.isIntersecting; }).observe(hero);

  const resize = () => {
    const w = hero.clientWidth, h = hero.clientHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h; camera.updateProjectionMatrix();
    const s = Math.min(1.05, (w / 1440) * 0.8);
    pivot.scale.setScalar(s);
  };
  resize(); addEventListener('resize', resize);
  const clock = new THREE.Clock();
  const loop = () => {
    requestAnimationFrame(loop);
    if (!visible) return;
    const t = clock.getElapsedTime();
    tx += (mx - tx) * 0.05; ty += (my - ty) * 0.05;
    pivot.rotation.y = t * 0.35 + tx * 1.2;
    pivot.rotation.x = Math.sin(t * 0.5) * 0.12 + ty * 0.6;
    pivot.position.y = Math.sin(t * 0.8) * 0.08 + 0.15; pivot.position.x = 0.5;
    renderer.render(scene, camera);
  };
  loop();
  requestAnimationFrame(() => { canvas.style.opacity = '1'; });
}
