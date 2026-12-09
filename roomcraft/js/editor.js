// editor.js — Furniture interactions: select, drag, rotate, resize, remove, room limits, undo/redo.
// Owner: Nick Vu (interactions, customization, error prevention).
//
// The Editor emits events the UI listens to:
//   'change'  anything in the design changed      'select'  selection changed
//   'history' undo/redo availability changed      'toast'   {msg, kind} message for the user
//   'action'  {type, item} something the user did (used by the usability test mode)

import * as THREE from 'three';
import { LIB, buildItem, applyColor } from './furniture.js';
import { HX, HZ } from './scene.js';

const ACCENT = 0x1d6f78;
const DANGER = 0xd64545;
const MARGIN = 0.03; // keep furniture this far from the walls
const GRID = 0.05; // snap size in meters
const rad = (d) => (d * Math.PI) / 180;
const hexOf = (g) => '#' + g.userData.tint.color.getHexString();

function disposeTree(o) {
  o.traverse((c) => {
    if (c.geometry) c.geometry.dispose();
    if (c.material) for (const m of [].concat(c.material)) m.dispose();
  });
}

// The original room, used for first launch and for "Reset".
export const DEFAULT_STATE = {
  wall: '#f1ede6',
  floor: 'oak',
  items: [
    { type: 'rug', style: 0, color: '#b5654a', x: 0, z: 0.2, rot: 0, scale: 1 },
    { type: 'sofa', style: 0, color: '#6c7a89', x: 0, z: -2.0, rot: 0, scale: 1 },
    { type: 'coffee', style: 0, color: '#c9a77c', x: 0, z: 0.4, rot: 0, scale: 1 },
    { type: 'bookshelf', style: 0, color: '#8a5a3b', x: -2.8, z: -0.6, rot: Math.PI / 2, scale: 1 },
    { type: 'lamp', style: 0, color: '#f1e3b8', x: 1.7, z: -2.1, rot: 0, scale: 1 },
    { type: 'plant', style: 0, color: '#e7e1d8', x: -2.45, z: -2.1, rot: 0, scale: 1 },
    { type: 'desk', style: 0, color: '#c9a77c', x: 2.62, z: 0.5, rot: -Math.PI / 2, scale: 1 },
  ],
};

export class Editor {
  constructor(world) {
    this.world = world;
    this.group = new THREE.Group();
    world.scene.add(this.group);
    this.items = [];
    this.selected = null;
    this.snap = true;
    this.listeners = {};
    this.nextId = 1;
    this.undoStack = [];
    this.redoStack = [];
    this.current = null;
    this.drag = null;
    this.downAt = null;
    this.blocked = false;
    this.raycaster = new THREE.Raycaster();
    this.ndc = new THREE.Vector2();
    this.plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
    this.boxA = new THREE.Box3();
    this.boxB = new THREE.Box3();
    this.size = new THREE.Vector3();
    this.center = new THREE.Vector3();

    // Selection visuals: a floor footprint and an outline box.
    this.selBox = new THREE.Box3();
    this.outline = new THREE.Box3Helper(this.selBox, ACCENT);
    this.footprint = new THREE.Mesh(
      new THREE.PlaneGeometry(1, 1),
      new THREE.MeshBasicMaterial({ color: ACCENT, transparent: true, opacity: 0.22, depthWrite: false }),
    );
    this.footprint.rotation.x = -Math.PI / 2;
    this.outline.visible = false;
    this.footprint.visible = false;
    world.scene.add(this.outline, this.footprint);
    world.onFrame(() => this.updateSelectionVisual());

    this.bindPointer();
    this.load(DEFAULT_STATE);
    this.current = JSON.stringify(this.serialize());
  }

  // ---------- tiny event emitter ----------
  on(ev, fn) {
    (this.listeners[ev] = this.listeners[ev] || []).push(fn);
  }
  emit(ev, data) {
    for (const fn of this.listeners[ev] || []) fn(data);
  }
  toast(msg, kind = 'info') {
    this.emit('toast', { msg, kind });
  }

  // ---------- state, save/load, undo/redo ----------
  serialize() {
    return {
      wall: this.world.wallColor,
      floor: this.world.floorKey,
      items: this.items.map((g) => ({
        type: g.userData.type,
        style: g.userData.style,
        color: hexOf(g),
        x: g.position.x,
        z: g.position.z,
        rot: g.rotation.y,
        scale: g.scale.x,
      })),
    };
  }

  load(state) {
    for (const g of this.items) {
      this.group.remove(g);
      disposeTree(g);
    }
    this.items = [];
    this.selected = null;
    for (const s of state.items || []) {
      if (!LIB[s.type]) continue;
      const g = buildItem(s.type, s.style || 0, s.color);
      g.userData.id = this.nextId++;
      g.position.set(s.x || 0, 0, s.z || 0);
      g.rotation.y = s.rot || 0;
      g.scale.setScalar(s.scale || 1);
      this.group.add(g);
      this.items.push(g);
    }
    this.world.setWallColor(state.wall || '#f1ede6');
    this.world.setFloor(state.floor || 'oak');
    this.emit('select', null);
    this.emit('change');
  }

  get canUndo() {
    return this.undoStack.length > 0;
  }
  get canRedo() {
    return this.redoStack.length > 0;
  }

  // Call after a finished change so it becomes one undo step.
  commit() {
    const s = JSON.stringify(this.serialize());
    if (s === this.current) return;
    this.undoStack.push(this.current);
    if (this.undoStack.length > 60) this.undoStack.shift();
    this.current = s;
    this.redoStack = [];
    this.emit('history');
  }

  clearHistory() {
    this.undoStack = [];
    this.redoStack = [];
    this.current = JSON.stringify(this.serialize());
    this.emit('history');
  }

  undo() {
    if (!this.canUndo) return;
    this.redoStack.push(this.current);
    this.current = this.undoStack.pop();
    this.load(JSON.parse(this.current));
    this.emit('action', { type: 'undo' });
    this.emit('history');
    this.toast('Undone');
  }

  redo() {
    if (!this.canRedo) return;
    this.undoStack.push(this.current);
    this.current = this.redoStack.pop();
    this.load(JSON.parse(this.current));
    this.emit('history');
    this.toast('Redone');
  }

  reset() {
    this.load(DEFAULT_STATE);
    this.commit();
    this.emit('action', { type: 'reset' });
    this.toast('Room reset to the original layout. Press Undo to bring your design back.');
  }

  // ---------- selection ----------
  select(g) {
    this.selected = g || null;
    this.blocked = false;
    this.emit('select', this.selected);
    this.updateSelectionVisual();
  }

  updateSelectionVisual() {
    const g = this.selected;
    if (!g) {
      this.outline.visible = false;
      this.footprint.visible = false;
      return;
    }
    this.selBox.setFromObject(g);
    this.selBox.getSize(this.size);
    this.selBox.getCenter(this.center);
    this.footprint.position.set(this.center.x, 0.004, this.center.z);
    this.footprint.scale.set(this.size.x, this.size.z, 1);
    const color = this.blocked ? DANGER : ACCENT;
    this.outline.material.color.setHex(color);
    this.footprint.material.color.setHex(color);
    this.outline.visible = true;
    this.footprint.visible = true;
  }

  // ---------- room limits and overlap prevention ----------
  clamp(g) {
    g.updateMatrixWorld(true);
    const b = this.boxA.setFromObject(g);
    const loX = -HX + MARGIN;
    const hiX = HX - MARGIN;
    const loZ = -HZ + MARGIN;
    const hiZ = HZ - MARGIN;
    if (b.min.x < loX) g.position.x += loX - b.min.x;
    else if (b.max.x > hiX) g.position.x -= b.max.x - hiX;
    if (b.min.z < loZ) g.position.z += loZ - b.min.z;
    else if (b.max.z > hiZ) g.position.z -= b.max.z - hiZ;
    g.updateMatrixWorld(true);
  }

  collides(g, ignore = null) {
    if (g.userData.flat) return false; // rugs may sit under other furniture
    g.updateMatrixWorld(true);
    this.boxA.setFromObject(g).expandByScalar(-0.02);
    for (const o of this.items) {
      if (o === g || o === ignore || o.userData.flat) continue;
      this.boxB.setFromObject(o);
      if (this.boxA.intersectsBox(this.boxB)) return true;
    }
    return false;
  }

  // Move to (x, z). If blocked, try sliding along one axis; otherwise stay put.
  tryMove(g, x, z) {
    const prev = g.position.clone();
    const tries = [
      [x, z],
      [x, prev.z],
      [prev.x, z],
    ];
    for (const [cx, cz] of tries) {
      g.position.set(cx, 0, cz);
      this.clamp(g);
      if (!this.collides(g)) return true;
    }
    g.position.copy(prev);
    g.updateMatrixWorld(true);
    return false;
  }

  // Find the free spot closest to `around` (so new furniture never lands inside other furniture).
  place(g, around) {
    const pts = [];
    for (let x = -HX + 0.3; x <= HX - 0.3; x += 0.25) {
      for (let z = -HZ + 0.3; z <= HZ - 0.3; z += 0.25) pts.push([x, z]);
    }
    pts.sort((a, b) => Math.hypot(a[0] - around.x, a[1] - around.z) - Math.hypot(b[0] - around.x, b[1] - around.z));
    for (const [x, z] of pts) {
      g.position.set(x, 0, z);
      this.clamp(g);
      if (!this.collides(g)) return true;
    }
    return false;
  }

  // Apply a transform; undo it if it would break the room limits.
  transform(g, fn) {
    const p = g.position.clone();
    const r = g.rotation.y;
    const s = g.scale.x;
    fn();
    this.clamp(g);
    if (this.collides(g)) {
      g.position.copy(p);
      g.rotation.y = r;
      g.scale.setScalar(s);
      g.updateMatrixWorld(true);
      this.toast('Not enough space there. Try moving the piece first.', 'warn');
      return false;
    }
    return true;
  }

  // ---------- user actions ----------
  add(type) {
    const def = LIB[type];
    if (!def) return null;
    const g = buildItem(type, 0, def.color);
    if (!this.place(g, { x: 0, z: 0.3 })) {
      disposeTree(g);
      this.toast('The room is full. Remove something to make space.', 'warn');
      return null;
    }
    g.userData.id = this.nextId++;
    this.group.add(g);
    this.items.push(g);
    this.select(g);
    this.emit('action', { type: 'add', item: type });
    this.commit();
    this.emit('change');
    this.toast(`${def.name} added. Drag it to position it.`);
    return g;
  }

  remove() {
    const g = this.selected;
    if (!g) return;
    this.items = this.items.filter((o) => o !== g);
    this.group.remove(g);
    disposeTree(g);
    this.emit('action', { type: 'remove', item: g.userData.type });
    this.select(null);
    this.commit();
    this.emit('change');
    this.toast(`${LIB[g.userData.type].name} removed. Press Undo to bring it back.`);
  }

  duplicate() {
    const src = this.selected;
    if (!src) return;
    const g = buildItem(src.userData.type, src.userData.style, hexOf(src));
    g.rotation.y = src.rotation.y;
    g.scale.copy(src.scale);
    if (!this.place(g, { x: src.position.x + 0.5, z: src.position.z + 0.5 })) {
      disposeTree(g);
      this.toast('No free space for a copy.', 'warn');
      return;
    }
    g.userData.id = this.nextId++;
    this.group.add(g);
    this.items.push(g);
    this.select(g);
    this.emit('action', { type: 'add', item: g.userData.type });
    this.commit();
    this.emit('change');
    this.toast('Copy added.');
  }

  rotateBy(deg) {
    const g = this.selected;
    if (!g) return;
    if (this.transform(g, () => (g.rotation.y += rad(deg)))) {
      this.emit('action', { type: 'rotate', item: g.userData.type });
      this.commit();
    }
    this.emit('change');
  }

  setRotation(deg, live = false) {
    const g = this.selected;
    if (!g) return;
    if (this.transform(g, () => (g.rotation.y = rad(deg))) && !live) {
      this.emit('action', { type: 'rotate', item: g.userData.type });
      this.commit();
    }
    this.emit('change');
  }

  setScale(s, live = false) {
    const g = this.selected;
    if (!g) return;
    const v = Math.min(1.5, Math.max(0.6, s));
    if (this.transform(g, () => g.scale.setScalar(v)) && !live) {
      this.emit('action', { type: 'resize', item: g.userData.type });
      this.commit();
    }
    this.emit('change');
  }

  scaleBy(d) {
    if (this.selected) this.setScale(this.selected.scale.x + d);
  }

  nudge(dx, dz) {
    const g = this.selected;
    if (!g) return;
    if (this.tryMove(g, g.position.x + dx, g.position.z + dz)) {
      this.emit('action', { type: 'move', item: g.userData.type });
      this.commit();
    } else {
      this.toast('Something is in the way.', 'warn');
    }
  }

  setColor(hex, live = false) {
    const g = this.selected;
    if (!g) return;
    applyColor(g, hex);
    this.emit('action', { type: 'color', item: g.userData.type });
    if (!live) this.commit();
    this.emit('change');
  }

  setStyle(i) {
    const old = this.selected;
    if (!old || old.userData.style === i) return;
    const neu = buildItem(old.userData.type, i, hexOf(old));
    neu.userData.id = old.userData.id;
    neu.position.copy(old.position);
    neu.rotation.copy(old.rotation);
    neu.scale.copy(old.scale);
    this.clamp(neu);
    if (this.collides(neu, old)) {
      disposeTree(neu);
      this.toast('That style needs more space here.', 'warn');
      return;
    }
    this.items[this.items.indexOf(old)] = neu;
    this.group.remove(old);
    disposeTree(old);
    this.group.add(neu);
    this.selected = neu;
    this.emit('action', { type: 'style', item: neu.userData.type });
    this.commit();
    this.emit('select', neu);
    this.emit('change');
  }

  setWall(hex, live = false) {
    this.world.setWallColor(hex);
    this.emit('action', { type: 'wall' });
    if (!live) this.commit();
    this.emit('change');
  }

  setFloor(key) {
    this.world.setFloor(key);
    this.emit('action', { type: 'floor' });
    this.commit();
    this.emit('change');
  }

  // ---------- mouse / touch: direct manipulation ----------
  bindPointer() {
    const dom = this.world.canvas;
    // capture phase so we can claim the event before the camera controls do
    dom.addEventListener('pointerdown', (e) => this.onDown(e), true);
    dom.addEventListener('pointermove', (e) => this.onMove(e));
    dom.addEventListener('pointerup', (e) => this.onUp(e));
    dom.addEventListener('pointercancel', (e) => this.onUp(e));
  }

  setRay(e) {
    const r = this.world.canvas.getBoundingClientRect();
    this.ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    this.raycaster.setFromCamera(this.ndc, this.world.camera);
  }

  pick(e) {
    this.setRay(e);
    const hits = this.raycaster.intersectObjects(this.items, true);
    if (!hits.length) return null;
    let o = hits[0].object;
    while (o.parent && o.parent !== this.group) o = o.parent;
    return o;
  }

  onDown(e) {
    if (e.button !== 0) return;
    const hit = this.pick(e);
    this.downAt = { x: e.clientX, y: e.clientY, hit: !!hit };
    if (!hit) return; // empty space: the camera controls handle it
    e.stopImmediatePropagation();
    this.select(hit);
    const p = new THREE.Vector3();
    this.setRay(e);
    if (!this.raycaster.ray.intersectPlane(this.plane, p)) return;
    this.drag = {
      root: hit,
      offX: hit.position.x - p.x,
      offZ: hit.position.z - p.z,
      startX: hit.position.x,
      startZ: hit.position.z,
    };
    try {
      this.world.canvas.setPointerCapture(e.pointerId);
    } catch (err) {
      /* not critical */
    }
    this.world.canvas.style.cursor = 'grabbing';
  }

  onMove(e) {
    if (!this.drag) {
      this.world.canvas.style.cursor = this.pick(e) ? 'grab' : 'default';
      return;
    }
    const p = new THREE.Vector3();
    this.setRay(e);
    if (!this.raycaster.ray.intersectPlane(this.plane, p)) return;
    let x = p.x + this.drag.offX;
    let z = p.z + this.drag.offZ;
    if (this.snap) {
      x = Math.round(x / GRID) * GRID;
      z = Math.round(z / GRID) * GRID;
    }
    const ok = this.tryMove(this.drag.root, x, z);
    if (!ok && !this.blocked) {
      this.toast('Something is in the way.', 'warn');
      this.emit('action', { type: 'blocked' });
    }
    this.blocked = !ok;
  }

  onUp(e) {
    const d = this.drag;
    if (d) {
      this.drag = null;
      this.blocked = false;
      try {
        this.world.canvas.releasePointerCapture(e.pointerId);
      } catch (err) {
        /* not critical */
      }
      this.world.canvas.style.cursor = 'grab';
      const g = d.root;
      if (g.position.x !== d.startX || g.position.z !== d.startZ) {
        this.emit('action', { type: 'move', item: g.userData.type });
        this.commit();
        this.emit('change');
      }
    } else if (this.downAt && !this.downAt.hit) {
      const moved = Math.hypot(e.clientX - this.downAt.x, e.clientY - this.downAt.y);
      if (moved < 4) this.select(null); // a plain click on empty space deselects
    }
    this.downAt = null;
  }
}
