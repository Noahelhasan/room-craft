// ui.js — Sidebar, customization panel, toolbar, dialogs, toasts and keyboard shortcuts.
// Owner: Noah Elhasan (interface and layout).

import { LIB, CATEGORIES } from './furniture.js';
import { FLOORS, floorThumb } from './scene.js';
import { listDesigns, saveDesign, deleteDesign } from './storage.js';

const $ = (id) => document.getElementById(id);

const ICONS = {
  sofa: '<path d="M8 22v-6a4 4 0 0 1 4-4h24a4 4 0 0 1 4 4v6"/><rect x="4" y="22" width="40" height="10" rx="3"/><path d="M10 32v4M38 32v4"/>',
  chair: '<path d="M16 6v20M16 26h16M32 26v14M16 26v14M16 14h12"/>',
  coffee: '<rect x="8" y="20" width="32" height="5" rx="1"/><path d="M12 25v12M36 25v12"/>',
  dining: '<rect x="6" y="18" width="36" height="5" rx="1"/><path d="M10 23v16M38 23v16"/>',
  bed: '<path d="M6 12v26M6 30h36v8M42 30v-6a4 4 0 0 0-4-4H20v10"/><circle cx="13" cy="24" r="3"/>',
  desk: '<rect x="6" y="16" width="36" height="4" rx="1"/><path d="M10 20v18M38 20v18M26 20v10h8V20"/>',
  lamp: '<path d="M16 8h16l4 14H12zM24 22v16M16 40h16"/>',
  bookshelf: '<rect x="10" y="6" width="28" height="36" rx="1"/><path d="M10 18h28M10 30h28M16 8v8M22 10v6M16 20v8M24 20v8M30 22v6"/>',
  rug: '<rect x="6" y="14" width="36" height="20" rx="2"/><rect x="12" y="19" width="24" height="10" rx="1"/>',
  plant: '<path d="M16 28h16l-2 14H18zM24 28V16M24 22c-6 0-9-4-9-9 5 0 9 3 9 9zM24 18c0-6 3-9 9-9 0 5-3 9-9 9z"/>',
  mirror: '<rect x="14" y="6" width="20" height="32" rx="10"/><path d="M18 42h12"/>',
};

const WALL_COLORS = ['#f1ede6', '#ffffff', '#dfe7ee', '#cfe0d4', '#f0d9d2', '#e6dcc8', '#a9bfd6', '#3f4a5a'];
const ITEM_COLORS = ['#6c7a89', '#b5654a', '#d9a441', '#5d8a6b', '#3d5a80', '#e7e1d8', '#2e2e33', '#8a5a3b', '#c97b9a', '#c9a77c'];

let toastTimer = 0;
export function showToast(msg, kind = 'info') {
  const el = $('toast');
  el.textContent = msg;
  el.dataset.kind = kind;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 2800);
}

function swatches(container, colors, onPick) {
  container.innerHTML = '';
  for (const c of colors) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'swatch';
    b.style.background = c;
    b.dataset.c = c;
    b.title = c;
    b.setAttribute('aria-label', 'Color ' + c);
    b.addEventListener('click', () => onPick(c));
    container.append(b);
  }
}

function markActive(container, hex) {
  for (const b of container.children) b.classList.toggle('on', b.dataset.c === hex.toLowerCase());
}

export function initUI(editor, world, test) {
  // ---------- furniture library ----------
  function renderLibrary(filter = '') {
    const q = filter.trim().toLowerCase();
    const lib = $('library');
    lib.innerHTML = '';
    for (const cat of CATEGORIES) {
      const types = Object.keys(LIB).filter((k) => LIB[k].cat === cat && LIB[k].name.toLowerCase().includes(q));
      if (!types.length) continue;
      const h = document.createElement('h3');
      h.textContent = cat;
      const grid = document.createElement('div');
      grid.className = 'grid';
      for (const t of types) {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'item-card';
        b.dataset.type = t;
        b.title = 'Add ' + LIB[t].name + ' to the room';
        b.innerHTML = `<svg viewBox="0 0 48 48" aria-hidden="true">${ICONS[t]}</svg><span>${LIB[t].name}</span>`;
        b.addEventListener('click', () => editor.add(t));
        grid.append(b);
      }
      lib.append(h, grid);
    }
    if (!lib.children.length) {
      const p = document.createElement('p');
      p.className = 'muted';
      p.textContent = `No furniture matches “${filter}”.`;
      lib.append(p);
    }
  }
  renderLibrary();
  $('search').addEventListener('input', (e) => renderLibrary(e.target.value));

  // ---------- room customization ----------
  swatches($('wallSwatches'), WALL_COLORS, (c) => editor.setWall(c));
  $('wallPicker').addEventListener('input', (e) => editor.setWall(e.target.value, true));
  $('wallPicker').addEventListener('change', () => editor.commit());

  const floorBox = $('floorOptions');
  for (const key of Object.keys(FLOORS)) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'floor-opt';
    b.dataset.floor = key;
    b.innerHTML = `<img alt="" src="${floorThumb(key)}"><span>${FLOORS[key].name}</span>`;
    b.addEventListener('click', () => editor.setFloor(key));
    floorBox.append(b);
  }

  function refreshRoom() {
    markActive($('wallSwatches'), world.wallColor);
    if ($('wallPicker').value !== world.wallColor) $('wallPicker').value = world.wallColor;
    for (const b of floorBox.children) b.classList.toggle('on', b.dataset.floor === world.floorKey);
  }

  // ---------- selected furniture ----------
  swatches($('colorSwatches'), ITEM_COLORS, (c) => editor.setColor(c));
  $('colorPicker').addEventListener('input', (e) => editor.setColor(e.target.value, true));
  $('colorPicker').addEventListener('change', () => editor.commit());
  $('rotL').addEventListener('click', () => editor.rotateBy(-15));
  $('rotR').addEventListener('click', () => editor.rotateBy(15));
  $('rotSlider').addEventListener('input', (e) => editor.setRotation(+e.target.value, true));
  $('rotSlider').addEventListener('change', (e) => editor.setRotation(+e.target.value));
  $('sizeSlider').addEventListener('input', (e) => editor.setScale(e.target.value / 100, true));
  $('sizeSlider').addEventListener('change', (e) => editor.setScale(e.target.value / 100));
  $('btnDup').addEventListener('click', () => editor.duplicate());
  $('btnRemove').addEventListener('click', () => editor.remove());

  function refreshInspector() {
    const g = editor.selected;
    $('selEmpty').hidden = !!g;
    $('selPanel').hidden = !g;
    if (!g) return;
    const def = LIB[g.userData.type];
    $('selName').textContent = def.name;
    const so = $('styleOptions');
    so.innerHTML = '';
    def.styles.forEach((name, i) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'seg' + (i === g.userData.style ? ' on' : '');
      b.textContent = name;
      b.setAttribute('aria-pressed', String(i === g.userData.style));
      b.addEventListener('click', () => editor.setStyle(i));
      so.append(b);
    });
    const hex = '#' + g.userData.tint.color.getHexString();
    markActive($('colorSwatches'), hex);
    if ($('colorPicker').value !== hex) $('colorPicker').value = hex;
    const deg = Math.round((((g.rotation.y * 180) / Math.PI) % 360 + 360) % 360);
    $('rotSlider').value = deg % 360;
    $('rotVal').textContent = deg % 360 + '°';
    const pct = Math.round(g.scale.x * 100);
    $('sizeSlider').value = pct;
    $('sizeVal').textContent = pct + '%';
  }

  editor.on('select', refreshInspector);
  editor.on('change', () => {
    refreshInspector();
    refreshRoom();
  });
  refreshInspector();
  refreshRoom();

  // ---------- toolbar ----------
  function refreshHistory() {
    $('btnUndo').disabled = !editor.canUndo;
    $('btnRedo').disabled = !editor.canRedo;
  }
  editor.on('history', refreshHistory);
  refreshHistory();
  editor.on('toast', ({ msg, kind }) => showToast(msg, kind));

  $('btnUndo').addEventListener('click', () => editor.undo());
  $('btnRedo').addEventListener('click', () => editor.redo());
  $('btnReset').addEventListener('click', () => editor.reset());
  $('btnTest').addEventListener('click', () => test.toggle());
  $('btnHelp').addEventListener('click', () => $('helpDialog').showModal());
  $('snapToggle').addEventListener('change', (e) => {
    editor.snap = e.target.checked;
  });

  // ---------- camera controls ----------
  for (const b of document.querySelectorAll('[data-view]')) b.addEventListener('click', () => world.setView(b.dataset.view));
  $('zoomIn').addEventListener('click', () => world.zoom(0.8));
  $('zoomOut').addEventListener('click', () => world.zoom(1.25));
  $('orbitL').addEventListener('click', () => world.orbit(-30));
  $('orbitR').addEventListener('click', () => world.orbit(30));

  // ---------- save / open dialog ----------
  const dlg = $('saveDialog');
  function renderSaved() {
    const list = $('saveList');
    list.innerHTML = '';
    const designs = listDesigns();
    if (!designs.length) {
      const li = document.createElement('li');
      li.className = 'muted';
      li.textContent = 'No saved designs yet.';
      list.append(li);
      return;
    }
    for (const d of designs) {
      const li = document.createElement('li');
      const name = document.createElement('span');
      name.className = 'saved-name';
      name.textContent = d.name;
      const when = document.createElement('small');
      when.textContent = new Date(d.savedAt).toLocaleString();
      const open = document.createElement('button');
      open.type = 'button';
      open.className = 'btn';
      open.textContent = 'Open';
      open.addEventListener('click', () => {
        try {
          editor.load(d.state);
          editor.commit();
          dlg.close();
          showToast(`Opened “${d.name}”.`);
        } catch (err) {
          showToast('That design could not be opened.', 'warn');
        }
      });
      const del = document.createElement('button');
      del.type = 'button';
      del.className = 'btn danger-ghost';
      del.textContent = 'Delete';
      del.addEventListener('click', () => {
        deleteDesign(d.id);
        renderSaved();
      });
      const label = document.createElement('div');
      label.append(name, when);
      li.append(label, open, del);
      list.append(li);
    }
  }
  function openDialog(focusSave) {
    renderSaved();
    dlg.showModal();
    if (focusSave) $('saveName').select();
  }
  $('btnSave').addEventListener('click', () => openDialog(true));
  $('btnOpen').addEventListener('click', () => openDialog(false));
  $('saveForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const name = $('saveName').value.trim() || 'My room';
    if (saveDesign(name, editor.serialize())) {
      showToast(`Saved “${name}”.`);
      renderSaved();
    } else {
      showToast('Could not save: browser storage is unavailable.', 'warn');
    }
  });
  for (const b of document.querySelectorAll('[data-close]')) b.addEventListener('click', () => b.closest('dialog').close());

  // ---------- first-visit hint ----------
  let seen = false;
  try {
    seen = localStorage.getItem('roomcraft.hintSeen') === '1';
  } catch (err) {
    /* ignore */
  }
  $('hint').hidden = seen;
  $('hintClose').addEventListener('click', () => {
    $('hint').hidden = true;
    try {
      localStorage.setItem('roomcraft.hintSeen', '1');
    } catch (err) {
      /* ignore */
    }
  });

  // ---------- keyboard shortcuts ----------
  document.addEventListener('keydown', (e) => {
    if (e.target.closest && e.target.closest('input, textarea')) return;
    if (document.querySelector('dialog[open]')) return;
    const mod = e.ctrlKey || e.metaKey;
    const k = e.key.toLowerCase();
    if (mod && k === 'z') {
      e.preventDefault();
      if (e.shiftKey) editor.redo();
      else editor.undo();
      return;
    }
    if (mod && k === 'y') {
      e.preventDefault();
      editor.redo();
      return;
    }
    if (mod && k === 'd') {
      e.preventDefault();
      editor.duplicate();
      return;
    }
    if (!editor.selected) return;
    const step = 0.1;
    switch (e.key) {
      case 'Delete':
      case 'Backspace':
        e.preventDefault();
        editor.remove();
        break;
      case 'Escape':
        editor.select(null);
        break;
      case 'r':
      case 'R':
        editor.rotateBy(e.shiftKey ? -15 : 15);
        break;
      case '[':
        editor.scaleBy(-0.05);
        break;
      case ']':
        editor.scaleBy(0.05);
        break;
      case 'ArrowLeft':
        e.preventDefault();
        editor.nudge(-step, 0);
        break;
      case 'ArrowRight':
        e.preventDefault();
        editor.nudge(step, 0);
        break;
      case 'ArrowUp':
        e.preventDefault();
        editor.nudge(0, -step);
        break;
      case 'ArrowDown':
        e.preventDefault();
        editor.nudge(0, step);
        break;
      default:
    }
  });
}
