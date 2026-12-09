// testmode.js — Built-in usability test for the HCI evaluation.
// Walks a participant through tasks, records time, clicks and missteps, then collects an ease rating.
// Results are stored in the browser and can be copied as CSV for the report.
// Owner: Nick Vu (testing) / Noah Elhasan (evaluation write-up).

const KEY = 'roomcraft.usability.v1';

const TASKS = [
  { id: 'add_chair', text: 'Add a chair to the room from the furniture list on the left.', match: (a) => a.type === 'add' && a.item === 'chair' },
  { id: 'move_chair', text: 'Move that chair to a different spot by dragging it.', match: (a) => a.type === 'move' && a.item === 'chair' },
  { id: 'recolor_chair', text: 'Change the chair’s color.', match: (a) => a.type === 'color' && a.item === 'chair' },
  { id: 'reset_room', text: 'Put the room back to how it looked at the start.', match: (a) => a.type === 'reset' },
];

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

function loadRows() {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) || '[]');
    return Array.isArray(v) ? v : [];
  } catch (err) {
    return [];
  }
}
function saveRows(rows) {
  try {
    localStorage.setItem(KEY, JSON.stringify(rows));
  } catch (err) {
    /* ignore */
  }
}

function toCSV(rows) {
  const lines = ['participant,date,task,seconds,clicks,missteps,skipped,ease_rating'];
  for (const r of rows) {
    for (const t of r.tasks) {
      lines.push([`"${String(r.participant).replace(/"/g, '""')}"`, r.date, t.id, t.sec.toFixed(1), t.clicks, t.mis, t.skipped ? 1 : 0, r.rating].join(','));
    }
  }
  return lines.join('\n');
}

export function initTestMode(editor) {
  const panel = document.getElementById('testPanel');
  let s = { phase: 'idle' };
  let timer = 0;

  function begin(name) {
    const rows = loadRows();
    editor.reset(); // start every participant from the same room (not counted: state is still idle)
    editor.clearHistory();
    s = { phase: 'running', participant: name || 'P' + (rows.length + 1), i: 0, t0: Date.now(), clicks: 0, mis: 0, results: [] };
    render();
    clearInterval(timer);
    timer = setInterval(tick, 200);
  }

  function tick() {
    const el = document.getElementById('testTimer');
    if (el && s.phase === 'running') el.textContent = ((Date.now() - s.t0) / 1000).toFixed(0) + ' s';
  }

  function finishTask(skipped) {
    s.results.push({ id: TASKS[s.i].id, sec: (Date.now() - s.t0) / 1000, clicks: s.clicks, mis: s.mis, skipped });
    s.i++;
    s.t0 = Date.now();
    s.clicks = 0;
    s.mis = 0;
    if (s.i >= TASKS.length) {
      s.phase = 'rating';
      clearInterval(timer);
    }
    render();
  }

  function finish(rating) {
    const rows = loadRows();
    rows.push({ participant: s.participant, date: new Date().toISOString().slice(0, 10), tasks: s.results, rating });
    saveRows(rows);
    s = { phase: 'idle' };
    render();
  }

  // Count the participant's clicks and missteps while a task is running.
  document.addEventListener(
    'pointerdown',
    (e) => {
      if (s.phase === 'running' && !panel.contains(e.target)) s.clicks++;
    },
    true,
  );
  editor.on('action', (a) => {
    if (s.phase !== 'running') return;
    if (a.type === 'blocked' || a.type === 'undo') s.mis++;
    if (TASKS[s.i] && TASKS[s.i].match(a)) finishTask(false);
  });

  function summary(rows) {
    if (!rows.length) return '';
    let html = '<table class="tm-table"><thead><tr><th>Task</th><th>Completed</th><th>Avg time</th><th>Avg clicks</th></tr></thead><tbody>';
    for (const t of TASKS) {
      const all = rows.map((r) => r.tasks.find((x) => x.id === t.id)).filter(Boolean);
      const ok = all.filter((x) => !x.skipped);
      const avg = (k) => (ok.length ? (ok.reduce((a, x) => a + x[k], 0) / ok.length).toFixed(1) : '–');
      html += `<tr><td>${esc(t.id.replace(/_/g, ' '))}</td><td>${ok.length}/${all.length}</td><td>${avg('sec')} s</td><td>${avg('clicks')}</td></tr>`;
    }
    const rate = (rows.reduce((a, r) => a + r.rating, 0) / rows.length).toFixed(1);
    return html + `</tbody></table><p class="muted">${rows.length} participant(s). Average ease rating: ${rate} / 5.</p>`;
  }

  function render() {
    if (panel.hidden) return;
    if (s.phase === 'idle') {
      const rows = loadRows();
      panel.innerHTML = `
        <div class="tm-head"><strong>Usability test</strong><button type="button" class="icon-x" id="tmClose" aria-label="Close">×</button></div>
        <p>Give the participant four short tasks. RoomCraft records time, clicks and missteps automatically.</p>
        <label class="tm-field">Participant name or ID<input id="tmName" type="text" placeholder="P${rows.length + 1}" autocomplete="off"></label>
        <button type="button" class="btn primary" id="tmStart">Start test (resets the room)</button>
        ${summary(rows)}
        ${rows.length ? `<details><summary>CSV for your report</summary><textarea readonly rows="6" id="tmCsv">${esc(toCSV(rows))}</textarea>
          <div class="tm-actions"><button type="button" class="btn" id="tmCopy">Copy CSV</button><button type="button" class="btn danger-ghost" id="tmClear">Clear results</button></div></details>` : ''}`;
      panel.querySelector('#tmStart').onclick = () => begin(panel.querySelector('#tmName').value.trim());
      const copy = panel.querySelector('#tmCopy');
      if (copy) {
        copy.onclick = () => {
          const text = toCSV(loadRows());
          if (navigator.clipboard) navigator.clipboard.writeText(text).then(() => editor.toast('CSV copied.'), () => panel.querySelector('#tmCsv').select());
          else panel.querySelector('#tmCsv').select();
        };
        panel.querySelector('#tmClear').onclick = () => {
          saveRows([]);
          render();
        };
      }
    } else if (s.phase === 'running') {
      const t = TASKS[s.i];
      panel.innerHTML = `
        <div class="tm-head"><strong>Task ${s.i + 1} of ${TASKS.length}</strong><span id="tmTimerWrap" class="muted">⏱ <span id="testTimer">0 s</span></span></div>
        <p class="tm-task">${esc(t.text)}</p>
        <div class="tm-actions"><button type="button" class="btn" id="tmSkip">Skip this task</button><button type="button" class="btn danger-ghost" id="tmCancel">Cancel test</button></div>`;
      panel.querySelector('#tmSkip').onclick = () => finishTask(true);
      panel.querySelector('#tmCancel').onclick = () => {
        clearInterval(timer);
        s = { phase: 'idle' };
        render();
      };
    } else if (s.phase === 'rating') {
      panel.innerHTML = `
        <div class="tm-head"><strong>Almost done</strong></div>
        <p class="tm-task">Overall, how easy was RoomCraft to use?</p>
        <div class="tm-rate">${[1, 2, 3, 4, 5].map((n) => `<button type="button" class="btn" data-r="${n}">${n}</button>`).join('')}</div>
        <p class="muted">1 = very hard, 5 = very easy</p>`;
      for (const b of panel.querySelectorAll('[data-r]')) b.onclick = () => finish(+b.dataset.r);
    }
    const close = panel.querySelector('#tmClose');
    if (close) close.onclick = () => ((panel.hidden = true), undefined);
  }

  return {
    toggle() {
      panel.hidden = !panel.hidden;
      render();
    },
  };
}
