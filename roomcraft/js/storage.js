// storage.js — Save and load designs in the browser (localStorage). No accounts needed.
// Owner: Nick Vu.

const KEY = 'roomcraft.designs.v1';

export function listDesigns() {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) || '[]');
    return Array.isArray(v) ? v : [];
  } catch (err) {
    return [];
  }
}

function write(list) {
  try {
    localStorage.setItem(KEY, JSON.stringify(list));
    return true;
  } catch (err) {
    return false;
  }
}

// Saving with an existing name replaces that design.
export function saveDesign(name, state) {
  const list = listDesigns().filter((d) => d.name !== name);
  list.unshift({ id: Date.now().toString(36), name, savedAt: new Date().toISOString(), state });
  return write(list);
}

export function deleteDesign(id) {
  return write(listDesigns().filter((d) => d.id !== id));
}
