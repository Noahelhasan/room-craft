// scene.js — The 3D world: room, walls, floor, lighting, camera and navigation.
// Owner: Mohamad Ammari (Three.js / 3D room).

import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

export const ROOM = { w: 6, d: 5, h: 2.8 }; // meters
export const HX = ROOM.w / 2;
export const HZ = ROOM.d / 2;

export const FLOORS = {
  oak: { name: 'Light oak' },
  walnut: { name: 'Walnut' },
  tile: { name: 'Gray tile' },
  carpet: { name: 'Carpet' },
  concrete: { name: 'Concrete' },
};

function rng(seed) {
  let s = seed >>> 0;
  return () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296;
}

// Floor materials are drawn procedurally, so the project needs no image files.
export function floorCanvas(kind, size = 512) {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const x = c.getContext('2d');
  const r = rng(7);
  if (kind === 'oak' || kind === 'walnut') {
    const base = kind === 'oak' ? [196, 160, 112] : [104, 70, 48];
    const rows = 8;
    const rh = size / rows;
    for (let i = 0; i < rows; i++) {
      let px = -r() * size * 0.5;
      while (px < size) {
        const w = size * (0.35 + r() * 0.4);
        const k = 0.88 + r() * 0.24;
        x.fillStyle = `rgb(${base.map((v) => Math.min(255, (v * k) | 0)).join(',')})`;
        x.fillRect(px, i * rh, w, rh);
        x.fillStyle = 'rgba(0,0,0,.22)';
        x.fillRect(px, i * rh, w, 1.5);
        x.fillRect(px, i * rh, 1.5, rh);
        x.strokeStyle = 'rgba(0,0,0,.06)';
        for (let n = 0; n < 4; n++) {
          const gy = i * rh + r() * rh;
          x.beginPath();
          x.moveTo(px, gy);
          x.lineTo(px + w, gy + (r() - 0.5) * 3);
          x.stroke();
        }
        px += w;
      }
    }
  } else if (kind === 'tile') {
    const n = 4;
    const ts = size / n;
    x.fillStyle = '#aab0b6';
    x.fillRect(0, 0, size, size);
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < n; j++) {
        const v = 214 + ((r() * 10) | 0);
        x.fillStyle = `rgb(${v},${v + 3},${v + 6})`;
        x.fillRect(i * ts + 2, j * ts + 2, ts - 4, ts - 4);
      }
    }
  } else if (kind === 'carpet') {
    x.fillStyle = '#bfae98';
    x.fillRect(0, 0, size, size);
    for (let i = 0; i < 7000; i++) {
      x.fillStyle = r() < 0.5 ? 'rgba(0,0,0,.07)' : 'rgba(255,255,255,.08)';
      x.fillRect(r() * size, r() * size, 2, 2);
    }
  } else {
    x.fillStyle = '#9a9da0';
    x.fillRect(0, 0, size, size);
    for (let i = 0; i < 6000; i++) {
      x.fillStyle = r() < 0.5 ? 'rgba(0,0,0,.06)' : 'rgba(255,255,255,.06)';
      x.fillRect(r() * size, r() * size, 2, 2);
    }
  }
  return c;
}

export function floorThumb(kind) {
  return floorCanvas(kind, 96).toDataURL();
}

export function createWorld(container) {
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.1;
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#e4e9ef');

  const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 100);
  const VIEWS = {
    corner: { pos: new THREE.Vector3(5.2, 4.2, 6.2), target: new THREE.Vector3(0, 0.7, 0) },
    front: { pos: new THREE.Vector3(0, 2.4, 8.2), target: new THREE.Vector3(0, 0.9, 0) },
    side: { pos: new THREE.Vector3(8.2, 2.4, 0), target: new THREE.Vector3(0, 0.9, 0) },
    top: { pos: new THREE.Vector3(0, 11, 0.01), target: new THREE.Vector3(0, 0, 0) },
  };
  camera.position.copy(VIEWS.corner.pos);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.target.copy(VIEWS.corner.target);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.minDistance = 3;
  controls.maxDistance = 14;
  controls.maxPolarAngle = Math.PI / 2 - 0.02;
  controls.update();

  // Lighting: soft sky light + one sun-like light that casts shadows.
  scene.add(new THREE.HemisphereLight('#ffffff', '#b9a894', 1.1));
  const sun = new THREE.DirectionalLight('#fff4e0', 2.0);
  sun.position.set(3.5, 6, 4);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.left = -5;
  sun.shadow.camera.right = 5;
  sun.shadow.camera.top = 5;
  sun.shadow.camera.bottom = -5;
  sun.shadow.camera.near = 1;
  sun.shadow.camera.far = 20;
  sun.shadow.bias = -0.0005;
  sun.shadow.normalBias = 0.02;
  scene.add(sun);

  // Backdrop outside the room.
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.MeshStandardMaterial({ color: '#d3d9e0', roughness: 1 }));
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.03;
  ground.receiveShadow = true;
  scene.add(ground);

  // Floor
  const textures = {};
  const floorMat = new THREE.MeshStandardMaterial({ roughness: 0.85 });
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(ROOM.w, ROOM.d), floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(floor);

  function floorTexture(key) {
    if (!textures[key]) {
      const t = new THREE.CanvasTexture(floorCanvas(key));
      t.wrapS = THREE.RepeatWrapping;
      t.wrapT = THREE.RepeatWrapping;
      t.repeat.set(ROOM.w / 2, ROOM.d / 2);
      t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = 8;
      textures[key] = t;
    }
    return textures[key];
  }

  // Walls: thin boxes just outside the usable floor area. Walls between the camera and the room fade out.
  const wallList = [];
  function addWall(w, h, d, x, z, out, limit) {
    const mat = new THREE.MeshStandardMaterial({ color: '#f1ede6', roughness: 0.95 });
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    mesh.position.set(x, h / 2, z);
    mesh.receiveShadow = true;
    scene.add(mesh);
    const wall = { mesh, mat, out, limit, extras: [] };
    wallList.push(wall);
    return wall;
  }
  const T = 0.1;
  const back = addWall(ROOM.w + 2 * T, ROOM.h, T, 0, -HZ - T / 2, new THREE.Vector3(0, 0, -1), HZ);
  addWall(ROOM.w + 2 * T, ROOM.h, T, 0, HZ + T / 2, new THREE.Vector3(0, 0, 1), HZ);
  addWall(T, ROOM.h, ROOM.d, -HX - T / 2, 0, new THREE.Vector3(-1, 0, 0), HX);
  addWall(T, ROOM.h, ROOM.d, HX + T / 2, 0, new THREE.Vector3(1, 0, 0), HX);

  // A window on the back wall (children of the wall mesh, so coordinates are relative to its center).
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 1.1), new THREE.MeshBasicMaterial({ color: '#d4ecff' }));
  glass.position.set(1.2, 0.1, T / 2 + 0.005);
  const frameMat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.6 });
  const frames = [
    [1.7, 0.06, 1.2, 0.65],
    [1.7, 0.06, 1.2, -0.45],
    [0.06, 1.16, 0.37, 0.1],
    [0.06, 1.16, 2.03, 0.1],
    [0.04, 1.1, 1.2, 0.1],
  ].map(([w, h, x, y]) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.04), frameMat);
    m.position.set(x, y, T / 2 + 0.02);
    return m;
  });
  for (const m of [glass, ...frames]) {
    back.mesh.add(m);
    back.extras.push(m);
  }

  const frameHooks = [];
  const world = {
    renderer,
    scene,
    camera,
    controls,
    canvas: renderer.domElement,
    wallColor: '#f1ede6',
    floorKey: 'oak',
    setWallColor(hex) {
      for (const w of wallList) w.mat.color.set(hex);
      world.wallColor = hex;
    },
    setFloor(key) {
      if (!FLOORS[key]) key = 'oak';
      floorMat.map = floorTexture(key);
      floorMat.needsUpdate = true;
      world.floorKey = key;
    },
    onFrame(fn) {
      frameHooks.push(fn);
    },
    setView(name) {
      const v = VIEWS[name];
      if (v) flyTo(v.pos, v.target, 650);
    },
    zoom(factor) {
      const off = camera.position.clone().sub(controls.target);
      const len = Math.min(controls.maxDistance, Math.max(controls.minDistance, off.length() * factor));
      flyTo(controls.target.clone().add(off.setLength(len)), controls.target, 250);
    },
    orbit(deg) {
      const off = camera.position.clone().sub(controls.target);
      off.applyAxisAngle(new THREE.Vector3(0, 1, 0), (deg * Math.PI) / 180);
      flyTo(controls.target.clone().add(off), controls.target, 350);
    },
  };

  let tween = null;
  function flyTo(pos, target, ms) {
    tween = {
      p0: camera.position.clone(),
      t0: controls.target.clone(),
      p1: pos.clone(),
      t1: target.clone(),
      start: performance.now(),
      ms,
    };
  }
  controls.addEventListener('start', () => {
    tween = null; // the user grabbed the camera: stop any animation
  });
  controls.addEventListener('change', () => {
    // keep the camera target inside the room so people can't get lost
    const t = controls.target;
    const cx = Math.min(HX, Math.max(-HX, t.x)) - t.x;
    const cz = Math.min(HZ, Math.max(-HZ, t.z)) - t.z;
    const cy = Math.min(2, Math.max(0, t.y)) - t.y;
    if (cx || cy || cz) {
      const d = new THREE.Vector3(cx, cy, cz);
      t.add(d);
      camera.position.add(d);
    }
  });

  function fadeWalls() {
    for (const w of wallList) {
      const target = camera.position.dot(w.out) > w.limit ? 0.08 : 1;
      const m = w.mat;
      m.opacity += (target - m.opacity) * 0.2;
      if (Math.abs(target - m.opacity) < 0.01) m.opacity = target;
      m.transparent = m.opacity < 0.999;
      m.depthWrite = m.opacity > 0.5;
      for (const e of w.extras) e.visible = m.opacity > 0.5;
    }
  }

  function resize() {
    const w = Math.max(1, container.clientWidth);
    const h = Math.max(1, container.clientHeight);
    renderer.setSize(w, h);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  new ResizeObserver(resize).observe(container);
  resize();

  world.setFloor('oak');
  world.setWallColor('#f1ede6');

  renderer.setAnimationLoop(() => {
    if (tween) {
      const k = Math.min(1, (performance.now() - tween.start) / tween.ms);
      const e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
      camera.position.lerpVectors(tween.p0, tween.p1, e);
      controls.target.lerpVectors(tween.t0, tween.t1, e);
      if (k >= 1) tween = null;
    }
    controls.update();
    fadeWalls();
    for (const fn of frameHooks) fn();
    renderer.render(scene, camera);
  });

  return world;
}
