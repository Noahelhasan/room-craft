// main.js — Starts RoomCraft: creates the 3D world, the editor, the usability test and the interface.

import { createWorld } from './scene.js';
import { Editor } from './editor.js';
import { initUI } from './ui.js';
import { initTestMode } from './testmode.js';

const world = createWorld(document.getElementById('viewport'));
const editor = new Editor(world);
const test = initTestMode(editor);
initUI(editor, world, test);

// Handy for debugging in the browser console (F12): roomcraft.editor.serialize()
window.roomcraft = { world, editor };
