# RoomCraft — Interactive 3D Room Designer

CSC 3400 · Human–Computer Interaction · Group 2 (Noah Elhasan, Mohamad Ammari, Nick Vu)

A browser-based 3D room planner built with HTML, CSS, JavaScript and Three.js. No build step, no npm install.

## Run it in VS Code

1. Open the `roomcraft` folder in VS Code (**File → Open Folder**).
2. Install the **Live Server** extension (Ritwick Dey).
3. Right-click `index.html` → **Open with Live Server**.

Why Live Server? Browsers block JavaScript modules when you double-click an HTML file (`file://`). Any local web server works, for example `python -m http.server 8000` in this folder and then open <http://localhost:8000>.

**Internet is needed the first time** because Three.js loads from the jsDelivr CDN (see the import map in `index.html`). For an offline demo, download `three.module.js` and `examples/jsm/controls/OrbitControls.js` from the `three@0.160.0` package into a `vendor/` folder and point the two import-map lines at those files.

## Project layout and ownership

```
index.html          page structure + import map
css/styles.css      all styling                                   (Noah)
js/main.js          starts the app
js/scene.js         room, walls, floor textures, lights, camera   (Mohamad)
js/furniture.js     the 11 furniture models + library list        (Mohamad)
js/editor.js        select / drag / rotate / resize / undo / limits (Nick)
js/storage.js       save & load designs (localStorage)            (Nick)
js/ui.js            sidebar, panels, toolbar, dialogs, shortcuts  (Noah)
js/testmode.js      built-in usability test for the evaluation    (Nick + Noah)
EVALUATION.md       usability test plan and report outline
```

## Features (mapped to the proposal)

| Proposal requirement | Where it is |
| --- | --- |
| Realistic 3D room: walls, floor, lighting, shadows | `scene.js` |
| Rotate, zoom, pan, view presets (Corner/Front/Side/Top) | mouse + camera toolbar |
| Furniture library: sofa, chair, coffee table, dining table, bed, desk, lamp, bookshelf, rug, plant, mirror | left sidebar, `furniture.js` |
| Move (drag), rotate, resize, select, remove, many items | drag in the room; right panel; Delete key |
| Stay inside the room, no accidental overlap | `editor.js` (clamp + collision, rugs may sit under furniture) |
| Wall colors, floor materials (5), furniture colors, 2 styles per piece | right panel |
| Immediate feedback | every change renders instantly; toasts; blocked moves turn the selection red |
| Undo / redo, Reset room | top bar, Ctrl+Z / Ctrl+Y |
| Save / open designs in the browser | top bar |
| Usability testing | **Usability test** button (see `EVALUATION.md`) |

## Keyboard shortcuts

`R` / `Shift+R` rotate 15° · `[` `]` resize · arrow keys nudge 10 cm · `Delete` remove · `Ctrl+D` duplicate · `Ctrl+Z` / `Ctrl+Y` undo / redo · `Esc` deselect

## HCI concepts demonstrated (for your report and demo)

- **Direct manipulation:** drag furniture on the floor; the outline and floor footprint follow it.
- **Immediate feedback:** live 3D updates, toast messages, the selection turns red when a move is blocked.
- **Error prevention:** room limits, overlap prevention, "not enough space" messages instead of silent failures, undo/redo, Reset that can itself be undone (no confirmation dialog needed).
- **Visibility and consistency:** all actions are visible buttons with labels and tooltips; same button style everywhere; shortcuts are optional extras.
- **Learnability:** empty-state text in the right panel, a dismissible first-visit tip, a Help dialog.

## Adding furniture (for any team member)

In `js/furniture.js`, write a builder `function myThing(g, T, style) { put(g, box(w,h,d), T, x, y, z); }`, then add one line to `LIB`. The sidebar, color picker and style buttons pick it up automatically. Add an icon path to `ICONS` in `ui.js` (optional but nice).

## Honest limits

- Collision uses axis-aligned boxes, so a rotated piece reserves slightly more space than it visually uses, and chairs cannot be tucked under tables.
- Saved designs live in this browser only (localStorage).
- Built for a desktop browser; it is not optimized for phones.
