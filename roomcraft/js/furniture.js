// furniture.js — Furniture library: every piece is built from simple Three.js shapes.
// Owner: Mohamad Ammari (3D models). Add a new piece by writing a builder and adding it to LIB.
//
// Conventions: units are meters, the front of a piece faces +z, the floor is y = 0.
// Each builder receives (group, T, style): T is the "tint" material that the color picker changes.

import * as THREE from 'three';

const std = (color, rough = 0.75, metal = 0) => new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal });
const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const cyl = (rt, rb, h, seg = 28) => new THREE.CylinderGeometry(rt, rb, h, seg);
const sph = (r) => new THREE.SphereGeometry(r, 18, 14);

function put(g, geo, mat, x, y, z, rot) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  if (rot) m.rotation.set(rot[0] || 0, rot[1] || 0, rot[2] || 0);
  m.castShadow = true;
  m.receiveShadow = true;
  g.add(m);
  return m;
}

function seeded(seed) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
}

const WOOD = '#9a7350';
const DARK = '#2b2b2f';
const WHITE = '#f4f2ee';
const HALF_PI = Math.PI / 2;

function sofa(g, T, s) {
  const leg = std(s ? '#6b4a2f' : '#2b2b2e', 0.5);
  put(g, box(2, 0.3, 0.9), T, 0, 0.31, 0);
  for (const x of [-0.46, 0.46]) put(g, box(0.9, 0.14, 0.68), T, x, 0.55, 0.08);
  const bh = s ? 0.62 : 0.5;
  put(g, box(2, bh, 0.22), T, 0, 0.46 + bh / 2, -0.34);
  for (const x of [-0.9, 0.9]) {
    if (s) put(g, cyl(0.12, 0.12, 0.9), T, x, 0.62, 0, [HALF_PI, 0, 0]);
    else put(g, box(0.2, 0.36, 0.9), T, x, 0.64, 0);
  }
  for (const x of [-0.88, 0.88]) {
    for (const z of [-0.36, 0.36]) {
      if (s) put(g, cyl(0.035, 0.025, 0.16, 12), leg, x, 0.08, z);
      else put(g, box(0.06, 0.16, 0.06), leg, x, 0.08, z);
    }
  }
}

function chair(g, T, s) {
  const wood = std(s ? '#6b4a2f' : WOOD, 0.6);
  if (!s) {
    put(g, box(0.46, 0.06, 0.46), T, 0, 0.46, 0);
    put(g, box(0.46, 0.5, 0.05), T, 0, 0.74, -0.205);
    for (const x of [-0.2, 0.2]) for (const z of [-0.2, 0.2]) put(g, box(0.04, 0.44, 0.04), wood, x, 0.22, z);
  } else {
    put(g, box(0.62, 0.2, 0.6), T, 0, 0.34, 0.02);
    put(g, box(0.62, 0.52, 0.14), T, 0, 0.7, -0.27);
    for (const x of [-0.34, 0.34]) put(g, box(0.08, 0.26, 0.5), T, x, 0.58, 0.03);
    for (const x of [-0.27, 0.27]) for (const z of [-0.25, 0.27]) put(g, box(0.05, 0.14, 0.05), wood, x, 0.07, z);
  }
}

function coffee(g, T, s) {
  const wood = std(WOOD, 0.6);
  if (!s) {
    put(g, box(1.1, 0.05, 0.6), T, 0, 0.4, 0);
    for (const x of [-0.5, 0.5]) for (const z of [-0.25, 0.25]) put(g, box(0.05, 0.38, 0.05), wood, x, 0.19, z);
  } else {
    put(g, cyl(0.45, 0.45, 0.05, 40), T, 0, 0.4, 0);
    put(g, cyl(0.06, 0.06, 0.38), wood, 0, 0.19, 0);
    put(g, cyl(0.25, 0.25, 0.03, 32), wood, 0, 0.015, 0);
  }
}

function dining(g, T, s) {
  const wood = std(WOOD, 0.6);
  if (!s) {
    put(g, box(1.6, 0.05, 0.9), T, 0, 0.75, 0);
    for (const x of [-0.74, 0.74]) for (const z of [-0.39, 0.39]) put(g, box(0.07, 0.73, 0.07), wood, x, 0.365, z);
  } else {
    put(g, cyl(0.75, 0.75, 0.05, 48), T, 0, 0.75, 0);
    put(g, cyl(0.1, 0.1, 0.7), wood, 0, 0.37, 0);
    put(g, cyl(0.4, 0.4, 0.04, 32), wood, 0, 0.02, 0);
  }
}

function bed(g, T, s) {
  const wood = std(s ? '#4e3829' : '#8a6a4a', 0.6);
  put(g, box(1.7, 0.22, 2.1), wood, 0, 0.24, 0);
  put(g, box(1.6, 0.24, 2.0), T, 0, 0.46, 0.02);
  for (const x of [-0.4, 0.4]) put(g, box(0.6, 0.12, 0.38), std(WHITE, 0.9), x, 0.64, -0.72);
  const hh = s ? 1.1 : 0.8;
  put(g, box(1.75, hh, 0.08), wood, 0, hh / 2 + 0.1, -1.01);
  put(g, box(1.75, 0.4, 0.06), wood, 0, 0.3, 1.02);
  if (s) for (const x of [-0.85, 0.85]) put(g, cyl(0.04, 0.04, 1.2), wood, x, 0.6, 1.02);
}

function desk(g, T, s) {
  const wood = std(s ? '#4e3829' : '#8a6a4a', 0.6);
  const dark = std(DARK, 0.4, 0.3);
  put(g, box(1.4, 0.05, 0.7), T, 0, 0.74, 0);
  if (!s) {
    for (const x of [-0.66, 0.66]) put(g, box(0.04, 0.72, 0.64), wood, x, 0.36, 0);
    put(g, box(1.28, 0.5, 0.03), wood, 0, 0.5, -0.3);
  } else {
    for (const x of [-0.64, 0.64]) for (const z of [-0.29, 0.29]) put(g, box(0.05, 0.72, 0.05), wood, x, 0.36, z);
    put(g, box(0.4, 0.5, 0.6), wood, 0.44, 0.47, 0);
  }
  put(g, box(0.55, 0.32, 0.03), dark, 0, 1.0, -0.22);
  put(g, box(0.05, 0.14, 0.05), dark, 0, 0.84, -0.22);
  put(g, box(0.2, 0.015, 0.14), dark, 0, 0.78, -0.22);
}

function lamp(g, T, s) {
  const metal = std('#2b2b2e', 0.4, 0.6);
  put(g, cyl(0.18, 0.2, 0.04), metal, 0, 0.02, 0);
  put(g, cyl(0.015, 0.015, 1.45), metal, 0, 0.76, 0);
  if (!s) put(g, cyl(0.2, 0.28, 0.32), T, 0, 1.5, 0);
  else put(g, cyl(0.24, 0.08, 0.34), T, 0, 1.6, 0);
}

function bookshelf(g, T, s) {
  const w = s ? 1.5 : 0.9;
  const h = s ? 0.9 : 1.9;
  const d = 0.32;
  const t = 0.04;
  put(g, box(t, h, d), T, -w / 2 + t / 2, h / 2, 0);
  put(g, box(t, h, d), T, w / 2 - t / 2, h / 2, 0);
  put(g, box(w, t, d), T, 0, h - t / 2, 0);
  put(g, box(w, t, d), T, 0, t / 2, 0);
  put(g, box(w - 2 * t, h, 0.02), T, 0, h / 2, -d / 2 + 0.01);
  const n = Math.max(2, Math.round(h / 0.38));
  const gap = h / n;
  for (let i = 1; i < n; i++) put(g, box(w - 2 * t, t, d - 0.02), T, 0, i * gap, 0);
  const rnd = seeded(s ? 11 : 7);
  const books = ['#b5654a', '#3d5a80', '#d9a441', '#5d8a6b', '#e7e1d8', '#7a4e7e'].map((c) => std(c, 0.8));
  for (let i = 0; i < n; i++) {
    const base = i * gap + (i === 0 ? t : t / 2);
    let x = -w / 2 + t + 0.03;
    while (x < w / 2 - t - 0.08) {
      const bw = 0.025 + rnd() * 0.03;
      const bh = Math.min(0.2 + rnd() * 0.12, gap - 0.09);
      put(g, box(bw, bh, 0.2), books[Math.floor(rnd() * books.length)], x + bw / 2, base + bh / 2, 0);
      x += bw + 0.004;
      if (rnd() < 0.07) x += 0.16;
    }
  }
}

function plant(g, T, s) {
  const green = std('#4f8a4b', 0.8);
  const green2 = std('#3b6f3d', 0.8);
  put(g, cyl(0.22, 0.16, 0.36), T, 0, 0.18, 0);
  put(g, cyl(0.2, 0.2, 0.02), std('#3a2b20', 1), 0, 0.35, 0);
  if (!s) {
    put(g, sph(0.3), green, 0, 0.75, 0);
    put(g, sph(0.22), green2, 0.12, 0.98, 0.05);
    put(g, sph(0.17), green, -0.1, 1.15, -0.04);
  } else {
    const rnd = seeded(5);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const h = 0.6 + rnd() * 0.4;
      put(g, box(0.08, h, 0.03), i % 2 ? green : green2, Math.cos(a) * 0.07, 0.35 + h / 2, Math.sin(a) * 0.07, [0, -a, 0]);
    }
  }
}

function mirror(g, T, s) {
  const glass = std('#bcd9e6', 0.05, 0.3);
  if (!s) {
    put(g, box(0.62, 1.6, 0.05), T, 0, 0.9, 0);
    put(g, box(0.52, 1.5, 0.02), glass, 0, 0.9, 0.03);
    for (const x of [-0.26, 0.26]) put(g, box(0.05, 0.04, 0.3), T, x, 0.02, 0.05);
  } else {
    put(g, cyl(0.46, 0.46, 0.05, 40), T, 0, 1.0, 0, [HALF_PI, 0, 0]);
    put(g, cyl(0.4, 0.4, 0.02, 40), glass, 0, 1.0, 0.03, [HALF_PI, 0, 0]);
    put(g, box(0.5, 0.04, 0.3), T, 0, 0.02, 0);
    put(g, box(0.04, 0.5, 0.04), T, 0, 0.27, -0.02);
  }
}

function rug(g, T, s) {
  const edge = std('#efe9dd', 1);
  const parts = [];
  if (!s) {
    parts.push(put(g, box(2.4, 0.02, 1.6), edge, 0, 0.01, 0));
    parts.push(put(g, box(2.2, 0.024, 1.4), T, 0, 0.012, 0));
  } else {
    parts.push(put(g, cyl(1.0, 1.0, 0.02, 48), edge, 0, 0.01, 0));
    parts.push(put(g, cyl(0.85, 0.85, 0.024, 48), T, 0, 0.012, 0));
  }
  for (const p of parts) p.castShadow = false;
}

export const CATEGORIES = ['Seating', 'Tables', 'Bedroom', 'Storage', 'Lighting', 'Decor'];

export const LIB = {
  sofa: { name: 'Sofa', cat: 'Seating', color: '#6c7a89', styles: ['Modern', 'Classic'], build: sofa },
  chair: { name: 'Chair', cat: 'Seating', color: '#b5654a', styles: ['Dining', 'Armchair'], build: chair },
  coffee: { name: 'Coffee table', cat: 'Tables', color: '#c9a77c', styles: ['Rectangular', 'Round'], build: coffee },
  dining: { name: 'Dining table', cat: 'Tables', color: '#b08a5e', styles: ['Rectangular', 'Round'], build: dining },
  desk: { name: 'Desk', cat: 'Tables', color: '#c9a77c', styles: ['Panel legs', 'Open legs'], build: desk },
  bed: { name: 'Bed', cat: 'Bedroom', color: '#7f9bb5', styles: ['Low headboard', 'Tall headboard'], build: bed },
  bookshelf: { name: 'Bookshelf', cat: 'Storage', color: '#8a5a3b', styles: ['Tall', 'Low'], build: bookshelf },
  lamp: { name: 'Lamp', cat: 'Lighting', color: '#f1e3b8', glow: true, styles: ['Drum shade', 'Cone shade'], build: lamp },
  rug: { name: 'Rug', cat: 'Decor', color: '#b5654a', flat: true, styles: ['Rectangle', 'Round'], build: rug },
  plant: { name: 'Plant', cat: 'Decor', color: '#e7e1d8', styles: ['Leafy', 'Snake plant'], build: plant },
  mirror: { name: 'Mirror', cat: 'Decor', color: '#2e2e33', styles: ['Standing', 'Round'], build: mirror },
};

export function buildItem(type, style = 0, color) {
  const def = LIB[type];
  const g = new THREE.Group();
  const c = color || def.color;
  const T = std(c, 0.8);
  if (def.glow) {
    T.emissive.set(c);
    T.emissiveIntensity = 0.35;
  }
  def.build(g, T, style);
  g.userData = { type, style, flat: !!def.flat, tint: T, glow: !!def.glow };
  return g;
}

export function applyColor(g, hex) {
  g.userData.tint.color.set(hex);
  if (g.userData.glow) g.userData.tint.emissive.set(hex);
}
