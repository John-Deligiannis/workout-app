/* App core: state, navigation, events, workout logger, rest timer. */
const APP_VERSION = '1.0.0';
let S = null;
const ui = {
  tab: 'home',
  stacks: { home: [{ v: 'dash' }], workout: [{ v: 'workout' }], programs: [{ v: 'programs' }], progress: [{ v: 'progress' }], body: [{ v: 'body' }] },
  why: {}, notesOpen: {}, rest: null, progSeg: 'history', bodySeg: 'weight', muscleSeg: 'this', measure: 'waist',
  photoSel: [], ob: null, lib: { q: '', m: '' }, pick: null, gen: null, editW: null, showDays: false
};
const root = document.getElementById('root');
const DASH_WIDGETS = { next: 'Next workout', week: 'This week', muscles: 'Weekly sets per muscle', strength: 'Strength trends', prs: 'Recent records', consistency: 'Consistency', bodyweight: 'Bodyweight trend', volume: 'Weekly volume' };

/* ---------- Gyms and default state ---------- */
function presetGym(kind, unit) {
  const lb = unit === 'lb';
  const all = ['bb', 'rack', 'bench', 'db', 'cable', 'machine', 'smith', 'ez', 'trap', 'kb', 'band', 'pullup', 'dip'];
  const P = {
    commercial: { name: 'Commercial gym', equipment: all },
    home: { name: 'Home gym', equipment: ['bb', 'rack', 'bench', 'db', 'pullup', 'band', 'ez'] },
    travel: { name: 'Hotel / travel', equipment: ['db', 'bench', 'band', 'cable', 'machine'] },
    bodyweight: { name: 'Bodyweight only', equipment: ['band', 'pullup', 'dip'] }
  }[kind];
  return {
    id: uid(), name: P.name, unit, equipment: P.equipment.slice(),
    bars: lb ? { bb: 45, ez: 25, trap: 55, smith: 15 } : { bb: 20, ez: 10, trap: 25, smith: 7 },
    plates: lb
      ? (kind === 'home' ? [{ w: 45, n: 3 }, { w: 25, n: 2 }, { w: 10, n: 2 }, { w: 5, n: 2 }, { w: 2.5, n: 2 }] : [{ w: 45, n: 6 }, { w: 35, n: 2 }, { w: 25, n: 2 }, { w: 10, n: 2 }, { w: 5, n: 2 }, { w: 2.5, n: 2 }])
      : (kind === 'home' ? [{ w: 20, n: 3 }, { w: 10, n: 2 }, { w: 5, n: 2 }, { w: 2.5, n: 2 }, { w: 1.25, n: 2 }] : [{ w: 25, n: 4 }, { w: 20, n: 2 }, { w: 15, n: 2 }, { w: 10, n: 2 }, { w: 5, n: 2 }, { w: 2.5, n: 2 }, { w: 1.25, n: 2 }]),
    db: lb ? { min: 5, max: kind === 'commercial' ? 120 : 50, step: 5 } : { min: 2.5, max: kind === 'commercial' ? 50 : 25, step: 2.5 },
    stack: lb ? { step: 10, max: 300 } : { step: 5, max: 150 },
    kb: lb ? [18, 26, 35, 44, 53, 62, 70] : [8, 12, 16, 20, 24, 28, 32]
  };
}
function defaultState() {
  const g = presetGym('commercial', 'kg');
  return {
    v: 1, updatedAt: 0,
    settings: { unit: 'kg', defaultRest: 120, warmupRest: 60, autoWarmup: true, sound: true, vibrate: true, keepAwake: true, showRpe: false, onboarded: false, activeGymId: g.id, activeProgramId: null, dash: Object.keys(DASH_WIDGETS).map(id => ({ id, on: true })), pinned: [], bodyweight: null },
    gyms: [g], programs: [], templates: [], workouts: [], active: null, customExercises: [], exNotes: {}, body: [], photos: []
  };
}
function migrate(st) {
  const d = defaultState();
  st.settings = Object.assign({}, d.settings, st.settings || {});
  for (const k of ['gyms', 'programs', 'templates', 'workouts', 'customExercises', 'body', 'photos']) if (!Array.isArray(st[k])) st[k] = [];
  if (!st.exNotes) st.exNotes = {};
  if (!st.gyms.length) st.gyms = d.gyms, st.settings.activeGymId = d.gyms[0].id;
  const known = new Set(st.settings.dash.map(x => x.id));
  for (const id of Object.keys(DASH_WIDGETS)) if (!known.has(id)) st.settings.dash.push({ id, on: true });
  st.customExercises.forEach(e => { e.custom = true; e.load = e.equip[0]; });
  return st;
}
const unit = () => S.settings.unit;
const dispW = kg => (kg === '' || kg == null || isNaN(kg)) ? '' : trimNum(toUnit(+kg, unit()), 2);
const wTxt = kg => dispW(kg) + ' ' + unit();
const eTxt = kg => trimNum(toUnit(kg, unit()), 1) + ' ' + unit();
const gymById = id => S.gyms.find(g => g.id === id) || S.gyms[0];
const activeGym = () => gymById(S.settings.activeGymId);
const progById = id => S.programs.find(p => p.id === id);
const activeProgram = () => progById(S.settings.activeProgramId);
function commit(noRender) { S.updatedAt = Date.now(); S._rev = (S._rev || 0) + 1; Store.save(S); if (!noRender) render(); }

/* ---------- Navigation ---------- */
const top = () => { const st = ui.stacks[ui.tab]; return st[st.length - 1]; };
function push(view) { ui.stacks[ui.tab].push(view); render(); window.scrollTo(0, 0); }
function pop() { const st = ui.stacks[ui.tab]; if (st.length > 1) { st.pop(); render(); return true; } return false; }
function goTab(t) {
  const st = ui.stacks[t];
  if (ui.tab === t || (st[st.length - 1] || {}).fresh) ui.stacks[t] = [st[0]];
  ui.tab = t; render(); window.scrollTo(0, 0);
}
window.__back = function () { if (closeSheet()) return true; if (pop()) return true; if (ui.tab !== 'home') { goTab('home'); return true; } return false; };
function header(title, opts = {}) {
  const st = ui.stacks[ui.tab];
  const back = opts.back !== false && st.length > 1 ? '<button class="icon-btn" data-act="back" aria-label="Back">' + IC.back + '</button>' : '';
  return '<div class="top">' + back + '<h1>' + esc(title) + '</h1>' + (opts.right || '') + '</div>' + (opts.sub ? '<div class="muted small" style="margin:0 2px 8px">' + opts.sub + '</div>' : '');
}
function tabsHtml() {
  const t = [['home', 'Home', IC.home], ['workout', 'Train', IC.lift], ['programs', 'Programs', IC.prog], ['progress', 'Progress', IC.chart], ['body', 'Body', IC.body]];
  return '<div class="tabs"><nav>' + t.map(([id, l, ic]) => '<button class="' + (ui.tab === id ? 'on' : '') + '" data-act="tab" data-t="' + id + '" aria-label="' + l + '">' + ic + (id === 'workout' && S.active ? '<span class="live"></span>' : '') + '<span>' + l + '</span></button>').join('') + '</nav></div>';
}
function render() {
  if (!S) return;
  if (!S.settings.onboarded) { root.innerHTML = '<div class="app">' + viewOnboarding() + '</div>'; return; }
  const v = top();
  const fn = VIEWS[v.v] || VIEWS.dash;
  let html;
  try { html = fn(v); } catch (e) { console.error(e); html = header('Something went wrong') + '<div class="card">' + esc(e.message) + '</div><button class="btn" data-act="tab" data-t="home">Home</button>'; }
  root.innerHTML = '<div class="app">' + html + '</div>' + tabsHtml();
  renderRest();
  hydrate();
}

/* ---------- Events ---------- */
const A = {}, IN = {}, CH = {};
document.addEventListener('click', e => {
  unlockAudio();
  const el = e.target.closest('[data-act]');
  if (!el) return;
  const fn = A[el.dataset.act];
  if (fn) { e.preventDefault(); fn(el, e); }
});
document.addEventListener('input', e => { const el = e.target; const fn = el.dataset && IN[el.dataset.in]; if (fn) fn(el, e); });
document.addEventListener('change', e => { const el = e.target; const fn = el.dataset && CH[el.dataset.ch]; if (fn) fn(el, e); });
A.back = () => window.__back();
A.tab = el => goTab(el.dataset.t);
A.closeSheet = () => closeSheet();
A.push = el => push(Object.assign({ v: el.dataset.v }, el.dataset.id ? { id: el.dataset.id } : {}));

/* ---------- Workout context ---------- */
const getW = key => key === 'active' ? S.active : S.workouts.find(w => w.id === key);
const getWex = (w, id) => w && w.exercises.find(x => x.id === id);
function ctxFrom(el) {
  const box = el.closest('[data-w]');
  const wkey = box ? box.dataset.w : 'active';
  const w = getW(wkey);
  const wexEl = el.closest('[data-x]');
  const wex = wexEl ? getWex(w, wexEl.dataset.x) : null;
  const setEl = el.closest('[data-s]');
  const set = setEl && wex ? wex.sets.find(s => s.id === setEl.dataset.s) : null;
  return { wkey, w, wex, set, ex: wex ? getEx(S, wex.exId) : null };
}
function ssLabels(w) {
  const out = {}; const groups = {};
  for (const x of w.exercises) if (x.ss) (groups[x.ss] = groups[x.ss] || []).push(x.id);
  for (const [g, ids] of Object.entries(groups)) if (ids.length > 1) ids.forEach((id, i) => out[id] = g + (i + 1));
  return out;
}
function prevSession(exId, beforeTs, excludeId) {
  const ss = (buildIndex(S).sessions[exId] || []).filter(s => s.date < beforeTs && s.wid !== excludeId);
  return ss[ss.length - 1] || null;
}
function setLabel(wex, s) {
  if (s.type === 'warmup') return 'W';
  if (s.type === 'drop') return 'D';
  if (s.type === 'failure') return 'F';
  if (s.type === 'myo') return 'M';
  if (s.type === 'myomini') return 'M+';
  if (s.type === 'partial') return 'P';
  let n = 0; for (const x of wex.sets) { if (x.type === 'normal') n++; if (x === s) return String(n); }
  return '•';
}
function perfTxt(s, ex) {
  if (ex.uni && (s.rL != null || s.rR != null)) return 'L ' + dispW(s.wL || 0) + '×' + (s.rL || 0) + ' R ' + dispW(s.wR || 0) + '×' + (s.rR || 0);
  if (ex.timed) return (s.w ? dispW(s.w) + ' ' + unit() + ' ' : '') + (s.r || 0) + 's';
  return dispW(s.w || 0) + '×' + (s.r || 0) + (s.rir !== '' && s.rir != null ? ' @' + s.rir : '');
}
function alignPrev(prev, wex, s) {
  if (!prev) return null;
  const ps = prev.wex.sets.filter(x => x.done);
  const sameKind = x => (x.type === 'warmup') === (s.type === 'warmup');
  const i = wex.sets.filter(sameKind).indexOf(s);
  const cand = ps.filter(sameKind);
  return cand[i] || null;
}
function rirTxt(r) { return r == null || r === '' ? '' : (S.settings.showRpe ? r + ' RIR (RPE ' + (10 - r) + ')' : r + ' RIR'); }

/* ---------- Logger rendering ---------- */
function wexHtml(w, wex, wkey, labels, i, n) {
  const ex = getEx(S, wex.exId);
  const prev = prevSession(wex.exId, w.start, w.id);
  const work = wex.sets.filter(s => s.type !== 'warmup');
  const t0 = (work[0] || {}).target || {};
  const ssl = labels[wex.id];
  const sticky = S.exNotes[wex.exId];
  let h = '<div class="wex' + (ssl ? ' ss' : '') + '" data-x="' + wex.id + '">';
  h += '<div class="wex-h"><div class="grow"><div class="name" data-act="exInfo" data-ex="' + ex.id + '">' + (ssl ? '<span class="ssl">' + ssl + '</span>' : '') + esc(ex.name) + '</div>';
  h += '<div class="meta">' + esc(MUSCLES[ex.primary] || '') + ' · ' + esc(EQUIPMENT[ex.load] || '') + (ex.uni ? ' · left/right' : '') + ' · rest ' + fmtDur(wex.rest || S.settings.defaultRest) + '</div></div>';
  h += '<button class="icon-btn" data-act="wexMenu" aria-label="Exercise options">' + IC.more + '</button></div>';
  if (sticky) h += '<div class="wex-note">' + esc(sticky) + '</div>';
  if (wex.itemNotes) h += '<div class="wex-note" style="border-color:var(--blue)">' + esc(wex.itemNotes) + '</div>';
  if (wex.repLo) {
    h += '<div class="target"><span>Target <b>' + work.length + ' × ' + wex.repLo + (wex.repHi > wex.repLo ? '–' + wex.repHi : '') + (ex.timed ? 's' : '') + '</b></span>' + (wex.rir != null ? '<span>@ <b>' + esc(rirTxt(wex.rir)) + '</b></span>' : '') + (t0.w != null ? '<span>· <b>' + dispW(t0.w) + ' ' + unit() + '</b> × <b>' + t0.r + '</b></span>' : '');
    if (wex.why && wex.why.length) h += '<button class="badge blue" style="border:0;cursor:pointer" data-act="toggleWhy">Why?</button>';
    h += '</div>';
    if (ui.why[wex.id] && wex.why) h += '<div class="why">' + wex.why.map(x => '<p>' + esc(x) + '</p>').join('') + '</div>';
  }
  const uniH = ex.uni;
  h += '<div class="sets">';
  h += uniH ? '<div class="sh" style="grid-template-columns:40px minmax(0,1fr) 126px 50px 44px"><span>Set</span><span>Previous</span><span>L/R ' + unit() + ' × reps</span><span>RIR</span><span></span></div>'
    : '<div class="sh"><span>Set</span><span>Previous</span><span>' + (loadType(ex) === 'bw' ? '+' + unit() : ex.assisted ? 'assist' : unit()) + '</span><span>' + (ex.timed ? 'sec' : 'reps') + '</span><span>RIR</span><span></span></div>';
  for (const s of wex.sets) {
    const pv = alignPrev(prev, wex, s);
    const tg = s.target || {};
    const ph = (v, f) => v == null || v === '' ? '' : (f === 'w' ? dispW(v) : String(v));
    const val = (f) => s[f] === '' || s[f] == null ? '' : (f[0] === 'w' ? dispW(s[f]) : String(s[f]));
    h += '<div class="sr' + (uniH ? ' uni-row' : '') + (s.done ? ' done' : '') + '" data-s="' + s.id + '">';
    h += '<button class="stype ' + s.type + '" data-act="setType" aria-label="Set type">' + setLabel(wex, s) + '</button>';
    h += '<div class="prev" data-act="fillPrev" title="Tap to copy">' + (pv ? esc(perfTxt(pv, ex)) : '<span style="opacity:.5">–</span>') + '</div>';
    if (uniH) {
      h += '<div class="lrbox">' + ['L', 'R'].map(side => '<div class="lrline"><span class="side">' + side + '</span><input inputmode="decimal" data-in="set" data-f="w' + side + '" value="' + val('w' + side) + '" placeholder="' + ph(tg.w, 'w') + '" aria-label="' + side + ' weight"><input inputmode="numeric" data-in="set" data-f="r' + side + '" value="' + val('r' + side) + '" placeholder="' + ph(tg.r) + '" aria-label="' + side + ' reps"></div>').join('') + '</div>';
    } else {
      h += '<input inputmode="decimal" data-in="set" data-f="w" value="' + val('w') + '" placeholder="' + ph(tg.w, 'w') + '" aria-label="Weight">';
      h += '<input inputmode="numeric" data-in="set" data-f="r" value="' + val('r') + '" placeholder="' + ph(tg.r) + '" aria-label="Reps">';
    }
    h += s.type === 'warmup' ? '<span class="side">–</span>' : '<input inputmode="decimal" data-in="set" data-f="rir" value="' + val('rir') + '" placeholder="' + (s.type === 'failure' ? '0' : ph(tg.rir)) + '" aria-label="Reps in reserve">';
    h += '<button class="chk" data-act="toggleDone" aria-label="Complete set">' + IC.check + '</button>';
    if (s.type === 'partial') h += '<div class="partials">+ partial reps <input inputmode="numeric" data-in="set" data-f="partials" value="' + val('partials') + '" aria-label="Partial reps"></div>';
    h += '</div>';
  }
  h += '</div>';
  h += '<div class="addset"><button class="btn ghost sm" data-act="addSet">' + IC.plus + ' Set</button>' + (['plates', 'db', 'stack', 'kb'].includes(loadType(ex)) ? '<button class="btn ghost sm" data-act="platesFor">' + IC.plate + (loadType(ex) === 'plates' ? ' Plates' : ' Loads') + '</button>' : '') + '<button class="btn ghost sm" data-act="toggleNotes">' + IC.note + ' Note</button></div>';
  if (ui.notesOpen[wex.id] || wex.notes) h += '<div class="wnotes"><textarea data-in="wexNote" placeholder="Notes for this exercise today">' + esc(wex.notes || '') + '</textarea></div>';
  h += '</div>';
  return h;
}
function loggerBody(w, wkey) {
  const labels = ssLabels(w);
  let h = '<div data-w="' + wkey + '">';
  w.exercises.forEach((x, i) => h += wexHtml(w, x, wkey, labels, i, w.exercises.length));
  h += '<button class="btn line block" data-act="addExercise" style="margin-top:6px">' + IC.plus + ' Add exercise</button>';
  h += '<label class="f">Workout notes</label><textarea data-in="wNote" placeholder="How did it feel? Sleep, energy, anything to remember">' + esc(w.notes || '') + '</textarea>';
  h += '</div>';
  return h;
}
function viewLogger() {
  const w = S.active;
  const gym = gymById(w.gymId);
  const done = w.exercises.reduce((a, x) => a + x.sets.filter(s => s.done && s.type !== 'warmup').length, 0);
  const total = w.exercises.reduce((a, x) => a + x.sets.filter(s => s.type !== 'warmup').length, 0);
  let h = '<div class="top"><div class="grow"><h1 data-act="renameWorkout" style="cursor:pointer">' + esc(w.name) + '</h1><div class="sub"><span class="num" id="wclock">' + fmtDur((Date.now() - w.start) / 1000) + '</span> · ' + done + '/' + total + ' sets · <button class="badge" style="border:0;cursor:pointer" data-act="pickGymActive">' + esc(gym.name) + '</button>' + (w.deload ? ' <span class="badge yellow">Deload</span>' : '') + '</div></div><button class="icon-btn" data-act="workoutMenu" aria-label="Workout options">' + IC.more + '</button><button class="btn sm" data-act="finishWorkout">Finish</button></div>';
  if (!w.exercises.length) h += '<div class="empty">No exercises yet. Add one to start logging.</div>';
  h += loggerBody(w, 'active');
  h += '<button class="btn danger block" style="margin-top:16px" data-act="discardWorkout">Discard workout</button>';
  return h;
}

/* ---------- Logger actions ---------- */
IN.set = el => {
  const { w, set } = ctxFrom(el);
  if (!set) return;
  const f = el.dataset.f;
  const raw = el.value.replace(',', '.').trim();
  if (raw === '') set[f] = '';
  else {
    const v = parseFloat(raw);
    if (isNaN(v)) return;
    set[f] = f[0] === 'w' ? fromUnit(v, unit()) : (f === 'rir' ? clamp(v, 0, 10) : Math.max(0, Math.round(v)));
  }
  commit(true);
};
IN.wexNote = el => { const { wex } = ctxFrom(el); if (wex) { wex.notes = el.value; commit(true); } };
IN.wNote = el => { const { w } = ctxFrom(el); if (w) { w.notes = el.value; commit(true); } };
A.toggleWhy = el => { const { wex } = ctxFrom(el); ui.why[wex.id] = !ui.why[wex.id]; render(); };
A.toggleNotes = el => { const { wex } = ctxFrom(el); ui.notesOpen[wex.id] = !ui.notesOpen[wex.id]; render(); };
A.fillPrev = el => {
  const { w, wex, set, ex } = ctxFrom(el);
  const prev = prevSession(wex.exId, w.start, w.id);
  const pv = alignPrev(prev, wex, set);
  if (!pv) return;
  for (const f of ['w', 'r', 'rir', 'wL', 'rL', 'wR', 'rR']) if (pv[f] !== undefined && pv[f] !== '') set[f] = pv[f];
  commit();
};
function fillFromTarget(set, ex, wex) {
  const t = set.target || {};
  const lastDone = [...wex.sets].reverse().find(s => s.done && s !== set && s.type === set.type);
  if (ex.uni) {
    for (const side of ['L', 'R']) {
      if (set['w' + side] === '' || set['w' + side] == null) set['w' + side] = t.w != null ? t.w : (lastDone ? lastDone['w' + side] : (loadType(ex) === 'bw' ? 0 : ''));
      if (set['r' + side] === '' || set['r' + side] == null) set['r' + side] = t.r != null ? t.r : '';
    }
  } else {
    if (set.w === '' || set.w == null) set.w = t.w != null ? t.w : (lastDone ? lastDone.w : (loadType(ex) === 'bw' || ex.timed ? 0 : ''));
    if (set.r === '' || set.r == null) set.r = t.r != null ? t.r : '';
  }
  if (set.type !== 'warmup' && (set.rir === '' || set.rir == null)) set.rir = set.type === 'failure' ? 0 : (t.rir != null ? t.rir : '');
}
A.toggleDone = el => {
  const { wkey, w, wex, set, ex } = ctxFrom(el);
  if (!set) return;
  if (set.done) { set.done = false; set.doneAt = null; commit(); return; }
  fillFromTarget(set, ex, wex);
  const reps = ex.uni ? (+set.rL || 0) + (+set.rR || 0) : +set.r;
  if (!(reps > 0)) { toast(ex.timed ? 'Enter the seconds first' : 'Enter your reps first'); render(); return; }
  if (!ex.uni && set.w === '' && loadType(ex) !== 'bw' && !ex.timed) { toast('Enter the weight first'); render(); return; }
  const now = Date.now();
  let lastAt = 0;
  for (const x of w.exercises) for (const s of x.sets) if (s.done && s.doneAt && s.doneAt > lastAt) lastAt = s.doneAt;
  set.done = true; set.doneAt = wkey === 'active' ? now : (set.doneAt || now);
  if (wkey === 'active' && lastAt && now - lastAt < 30 * 60 * 1000) set.rest = Math.round((now - lastAt) / 1000);
  // live record check
  if (set.type !== 'warmup' && !ex.timed) {
    const idx = buildIndex(S);
    const ss = (idx.sessions[ex.id] || []).filter(x => x.wid !== w.id && x.date < w.start);
    if (ss.length) {
      const k = idx.k[ex.id] ? idx.k[ex.id].k : idx.globalK;
      const bw = bodyweightAt(S, Date.now());
      const p = setPerf(set, ex);
      const e = e1rm(effLoad(ex, p.w, bw), p.r, setRir(set), k);
      const prevBest = Math.max(...ss.map(x => x.bestE || 0));
      if (FRESH_TYPES.includes(set.type) && e > prevBest * 1.001 && prevBest > 0) { toast('New estimated 1RM record: ' + eTxt(e)); buzz(80); }
    }
  }
  commit();
  if (wkey !== 'active') return;
  // rest timer: supersets rest after the round, drops and myo mini-sets use short or no rest
  const idxSet = wex.sets.indexOf(set);
  const next = wex.sets.slice(idxSet + 1).find(s => !s.done);
  let rest = wex.rest || S.settings.defaultRest, label = 'Next: ' + ex.name;
  if (set.type === 'warmup') rest = next && next.type === 'warmup' ? Math.min(60, S.settings.warmupRest) : S.settings.warmupRest;
  if (next && next.type === 'drop') rest = 0;
  if (next && next.type === 'myomini') rest = 15;
  if (wex.ss) {
    const group = w.exercises.filter(x => x.ss === wex.ss);
    if (group.length > 1) {
      const gi = group.indexOf(wex);
      const nextEx = group.slice(gi + 1).find(x => x.sets.some(s => !s.done && s.type !== 'warmup'));
      if (nextEx && set.type !== 'warmup') { rest = 0; toast('Superset: go to ' + getEx(S, nextEx.exId).name); }
      else if (set.type !== 'warmup') { const first = group.find(x => x.sets.some(s => !s.done && s.type !== 'warmup')); if (first) label = 'Next: ' + getEx(S, first.exId).name; }
    }
  }
  if (!next && !wex.ss) {
    const after = w.exercises.slice(w.exercises.indexOf(wex) + 1).find(x => x.sets.some(s => !s.done));
    label = after ? 'Next: ' + getEx(S, after.exId).name : 'Last set done';
  }
  if (rest > 0) startRest(rest, label);
};
A.addSet = el => {
  const { wex, ex } = ctxFrom(el);
  const work = wex.sets.filter(s => s.type !== 'warmup');
  const last = work[work.length - 1];
  const type = last && ['myo', 'myomini'].includes(last.type) ? 'myomini' : 'normal';
  const s = newSet(type, last && last.target ? { ...last.target } : null);
  if (last && last.done) { s.target = { w: last.w, r: last.r, rir: last.rir === '' ? null : last.rir }; if (ex.uni) s.target.w = last.wL; }
  if (ex.uni) { s.wL = ''; s.rL = ''; s.wR = ''; s.rR = ''; }
  wex.sets.push(s);
  commit();
};
A.setType = el => {
  const c = ctxFrom(el);
  ui.ctx = { wkey: c.wkey, x: c.wex.id, s: c.set.id };
  const types = [['warmup', 'Warm-up', 'Not counted toward volume or progression'], ['normal', 'Working set', 'Standard set'], ['drop', 'Drop set', 'Reduce the load and keep going'], ['failure', 'Failure set', 'Taken to 0 reps in reserve'], ['myo', 'Myo-rep activation', 'Hard set before short mini-sets'], ['myomini', 'Myo-rep mini-set', 'A few reps after about 15 seconds rest'], ['partial', 'Partial reps', 'Full reps plus extra partial reps']];
  openSheet('Set type', '<div class="list">' + types.map(([t, l, d]) => '<button class="li" data-act="chooseSetType" data-type="' + t + '"><div class="grow"><div class="t">' + l + (c.set.type === t ? ' ✓' : '') + '</div><div class="s">' + d + '</div></div></button>').join('') + '</div><button class="btn danger block" data-act="deleteSet">' + IC.trash + ' Delete set</button>');
};
function ctxSaved() { const w = getW(ui.ctx.wkey); const wex = getWex(w, ui.ctx.x); const set = wex && wex.sets.find(s => s.id === ui.ctx.s); return { w, wex, set, ex: wex ? getEx(S, wex.exId) : null }; }
A.chooseSetType = el => {
  const { wex, set, ex, w } = ctxSaved(); if (!set) return;
  const t = el.dataset.type;
  set.type = t;
  if (t === 'failure') { set.rir = set.rir === '' ? '' : 0; if (set.target) set.target.rir = 0; }
  if (t === 'drop' && (!set.target || set.target.w == null)) {
    const prevWork = [...wex.sets].slice(0, wex.sets.indexOf(set)).reverse().find(s => s.type !== 'warmup');
    const base = prevWork ? (prevWork.done ? (ex.uni ? prevWork.wL : prevWork.w) : prevWork.target && prevWork.target.w) : null;
    if (base) set.target = { w: roundLoad(base * 0.78, ex, gymById(w.gymId), 'floor'), r: prevWork.r || (prevWork.target && prevWork.target.r) || 8, rir: 0 };
  }
  closeSheet(true); commit();
};
A.deleteSet = () => { const { wex, set } = ctxSaved(); if (!set) return; wex.sets = wex.sets.filter(s => s !== set); closeSheet(true); commit(); };
A.exInfo = el => { const id = el.dataset.ex; push({ v: 'exercise', id }); };
A.wexMenu = el => {
  const c = ctxFrom(el);
  ui.ctx = { wkey: c.wkey, x: c.wex.id };
  const w = c.w, i = w.exercises.indexOf(c.wex);
  const opts = [
    ['exInfoCtx', IC.info, 'Exercise info and history'],
    ['swapEx', IC.swap, 'Swap exercise'],
    ['supersetWith', IC.link, c.wex.ss ? 'Change superset' : 'Superset with...'],
    c.wex.ss ? ['unSuperset', IC.link, 'Remove from superset'] : null,
    ['restFor', IC.timer, 'Rest timer: ' + fmtDur(c.wex.rest || S.settings.defaultRest)],
    ['warmupsCtx', IC.fire, 'Add warm-up sets'],
    ['stickyNote', IC.pin, S.exNotes[c.wex.exId] ? 'Edit pinned exercise note' : 'Pin a note to this exercise'],
    i > 0 ? ['moveEx', IC.up, 'Move up', -1] : null,
    i < w.exercises.length - 1 ? ['moveEx', IC.down, 'Move down', 1] : null,
    ['removeEx', IC.trash, 'Remove exercise']
  ].filter(Boolean);
  openSheet(c.ex.name, '<div class="list">' + opts.map(([a, ic, l, d]) => '<button class="li" data-act="' + a + '"' + (d ? ' data-d="' + d + '"' : '') + '>' + ic + '<span class="grow t">' + esc(l) + '</span></button>').join('') + '</div>');
};
A.exInfoCtx = () => { const { wex } = ctxSaved(); closeSheet(true); push({ v: 'exercise', id: wex.exId }); };
A.moveEx = el => { const { w, wex } = ctxSaved(); const i = w.exercises.indexOf(wex), j = i + +el.dataset.d; [w.exercises[i], w.exercises[j]] = [w.exercises[j], w.exercises[i]]; closeSheet(true); commit(); };
A.removeEx = () => { const { w, wex } = ctxSaved(); confirmSheet('Remove exercise?', 'Logged sets for this exercise in this workout will be removed.', 'Remove', () => { w.exercises = w.exercises.filter(x => x !== wex); commit(); }, true); };
A.unSuperset = () => { const { w, wex } = ctxSaved(); const g = wex.ss; wex.ss = null; const left = w.exercises.filter(x => x.ss === g); if (left.length === 1) left[0].ss = null; closeSheet(true); commit(); };
A.supersetWith = () => {
  const { w, wex } = ctxSaved();
  const others = w.exercises.filter(x => x !== wex);
  if (!others.length) { toast('Add another exercise first'); return; }
  openSheet('Superset with', '<p class="muted small">Supersetted exercises alternate set by set, and the rest timer runs after each round.</p><div class="list">' + others.map(x => '<button class="li" data-act="doSuperset" data-id="' + x.id + '"><span class="grow t">' + esc(getEx(S, x.exId).name) + '</span>' + (x.ss ? '<span class="badge blue">' + x.ss + '</span>' : '') + '</button>').join('') + '</div>');
};
A.doSuperset = el => {
  const { w, wex } = ctxSaved();
  const other = getWex(w, el.dataset.id);
  const used = new Set(w.exercises.map(x => x.ss).filter(Boolean));
  const g = other.ss || wex.ss || 'ABCDEFGHIJ'.split('').find(L => !used.has(L));
  wex.ss = g; other.ss = g;
  // keep group members adjacent
  const members = w.exercises.filter(x => x.ss === g);
  const firstIdx = Math.min(...members.map(m => w.exercises.indexOf(m)));
  const rest = w.exercises.filter(x => x.ss !== g);
  rest.splice(Math.min(firstIdx, rest.length), 0, ...members);
  w.exercises = rest;
  closeSheet(true); commit();
};
A.restFor = () => {
  const { wex } = ctxSaved();
  const opts = [30, 45, 60, 75, 90, 120, 150, 180, 240, 300];
  openSheet('Rest timer', '<div class="chips">' + opts.map(s => '<button class="chip' + ((wex.rest || S.settings.defaultRest) === s ? ' on' : '') + '" data-act="setRestFor" data-s="' + s + '">' + fmtDur(s) + '</button>').join('') + '</div><label class="f">Custom (seconds)</label><div class="row"><input id="rest-custom" inputmode="numeric" value="' + (wex.rest || '') + '"><button class="btn" data-act="setRestFor">Save</button></div>');
};
A.setRestFor = el => { const { wex } = ctxSaved(); const v = el.dataset.s ? +el.dataset.s : parseInt(document.getElementById('rest-custom').value, 10); if (v > 0) { wex.rest = v; closeSheet(true); commit(); } };
A.warmupsCtx = () => {
  const { w, wex, ex } = ctxSaved();
  const first = wex.sets.find(s => s.type !== 'warmup');
  if (first && (!first.target || first.target.w == null)) {
    const typed = ex.uni ? first.wL : first.w;
    if (typed !== '' && typed != null) first.target = Object.assign({}, first.target || {}, { w: +typed, r: first.target ? first.target.r : (+first.r || 8) });
  }
  const before = w.exercises.slice(0, w.exercises.indexOf(wex));
  const warm = before.some(x => { const e = getEx(S, x.exId); return e.primary === ex.primary || e.secondary.includes(ex.primary); });
  const n = addWarmups(S, wex, gymById(w.gymId), warm);
  closeSheet(true);
  toast(n ? 'Added ' + n + ' warm-up sets' : 'Enter a working weight first, or this exercise does not need loaded warm-ups');
  commit();
};
A.stickyNote = () => {
  const { wex, ex } = ctxSaved();
  openSheet('Pinned note: ' + ex.name, '<p class="muted small">Shows every time you do this exercise (seat height, grip, cues).</p><textarea id="sticky" autofocus>' + esc(S.exNotes[wex.exId] || '') + '</textarea><button class="btn block" style="margin-top:10px" data-act="saveSticky">Save</button>');
};
A.saveSticky = () => { const { wex } = ctxSaved(); const v = document.getElementById('sticky').value.trim(); if (v) S.exNotes[wex.exId] = v; else delete S.exNotes[wex.exId]; closeSheet(true); commit(); };
A.swapEx = () => {
  const { w, wex } = ctxSaved();
  openPicker({ mode: 'swap', exId: wex.exId, gymId: w.gymId }, ex => {
    const old = getEx(S, wex.exId);
    wex.exId = ex.id;
    const gym = gymById(w.gymId);
    const plan = { lo: wex.repLo || 8, hi: wex.repHi || 12, rir: wex.rir != null ? wex.rir : 2, deload: !!w.deload };
    const sug = suggest(S, ex, plan, gym);
    wex.why = ['Swapped from ' + old.name + '.'].concat(sug.why);
    wex.sets.forEach(s => { if (!s.done) { s.target = { w: s.type === 'warmup' ? null : sug.w, r: s.type === 'warmup' ? (s.target && s.target.r) : sug.reps, rir: s.type === 'warmup' ? null : plan.rir }; if (ex.uni) { s.wL = s.wL || ''; s.rL = s.rL || ''; s.wR = s.wR || ''; s.rR = s.rR || ''; } } });
    wex.sets = wex.sets.filter(s => s.type !== 'warmup' || s.done);
    commit();
  });
};
A.addExercise = el => {
  const { w, wkey } = ctxFrom(el);
  openPicker({ mode: 'add', gymId: w.gymId }, ex => {
    const gym = gymById(w.gymId);
    const plan = { lo: ex.timed ? 20 : 8, hi: ex.timed ? 45 : 12, rir: 2, deload: false };
    const sug = suggest(S, ex, plan, gym);
    const item = { exId: ex.id, sets: 3, repLo: plan.lo, repHi: plan.hi, setType: 'normal' };
    const wex = { id: uid(), exId: ex.id, ss: null, notes: '', rest: S.settings.defaultRest, repLo: plan.lo, repHi: plan.hi, rir: 2, why: sug.why, sets: buildSetsForItem(S, ex, item, { sets: 3, rir: 2, deload: false }, sug, gym) };
    if (wkey !== 'active') wex.sets.forEach(s => s.doneAt = null);
    w.exercises.push(wex);
    commit();
  });
};
A.renameWorkout = () => {
  openSheet('Rename workout', '<input id="wname" autofocus value="' + esc(S.active.name) + '"><button class="btn block" style="margin-top:10px" data-act="saveWName">Save</button>');
};
A.saveWName = () => { const v = document.getElementById('wname').value.trim(); if (v) S.active.name = v; closeSheet(true); commit(); };
A.workoutMenu = () => {
  openSheet('Workout', '<div class="list"><button class="li" data-act="renameWorkout">' + IC.edit + '<span class="grow t">Rename</span></button><button class="li" data-act="saveTemplateFrom" data-w="active">' + IC.copy + '<span class="grow t">Save as a reusable workout</span></button><button class="li" data-act="pickGymActive">' + IC.home + '<span class="grow t">Change gym profile</span></button><button class="li" data-act="platesFree">' + IC.plate + '<span class="grow t">Plate calculator</span></button><button class="li" data-act="discardWorkout">' + IC.trash + '<span class="grow t">Discard workout</span></button></div>');
};
A.discardWorkout = () => confirmSheet('Discard this workout?', 'Everything logged in this session will be deleted. This cannot be undone.', 'Discard', () => { S.active = null; stopRest(); keepAwake(false); commit(); }, true);
A.pickGymActive = () => {
  openSheet('Gym profile', '<p class="muted small">Targets round to the bars, plates and dumbbells available here.</p><div class="list">' + S.gyms.map(g => '<button class="li" data-act="setGymActive" data-id="' + g.id + '"><span class="grow t">' + esc(g.name) + '</span>' + (S.active && S.active.gymId === g.id ? IC.check : '') + '</button>').join('') + '</div>');
};
A.setGymActive = el => {
  const gym = gymById(el.dataset.id);
  const w = S.active;
  w.gymId = gym.id; S.settings.activeGymId = gym.id;
  for (const wex of w.exercises) { const ex = getEx(S, wex.exId); for (const s of wex.sets) if (!s.done && s.target && s.target.w != null) s.target.w = roundLoad(s.target.w, ex, gym, 'near'); }
  closeSheet(true); commit(); toast('Targets re-rounded for ' + gym.name);
};

/* ---------- Finishing ---------- */
A.finishWorkout = () => {
  const w = S.active;
  const done = w.exercises.reduce((a, x) => a + x.sets.filter(s => s.done).length, 0);
  const undone = w.exercises.reduce((a, x) => a + x.sets.filter(s => !s.done).length, 0);
  if (!done) { confirmSheet('Nothing logged yet', 'No sets are marked complete. Discard this workout?', 'Discard', () => { S.active = null; stopRest(); keepAwake(false); commit(); }, true); return; }
  openSheet('Finish workout?', '<p>' + done + ' sets logged' + (undone ? '. ' + undone + ' unchecked sets will be dropped.' : '.') + '</p><div class="stack"><button class="btn block" data-act="confirmFinish">Finish and save</button><button class="btn ghost block" data-act="closeSheet">Keep training</button></div>');
};
A.confirmFinish = () => {
  closeSheet(true);
  const w = S.active;
  w.end = Date.now();
  w.exercises.forEach(x => x.sets = x.sets.filter(s => s.done));
  w.exercises = w.exercises.filter(x => x.sets.length);
  w.restTotal = w.exercises.reduce((a, x) => a + x.sets.reduce((b, s) => b + (s.rest || 0), 0), 0);
  S.workouts.push(w);
  S.active = null;
  S._rev = (S._rev || 0) + 1;
  w.prs = prsForWorkout(S, w);
  const p = progById(w.programId);
  if (p) {
    const di = p.days.findIndex(d => d.id === w.dayId);
    if (di >= 0) {
      p.nextDay = di + 1;
      if (p.nextDay >= p.days.length) {
        p.nextDay = 0; p.week = (p.week || 0) + 1;
        if (p.week >= p.meso.weeks) {
          p.week = 0; p.cycles = (p.cycles || 0) + 1;
          const nx = progById(p.nextProgramId);
          if (nx && S.settings.activeProgramId === p.id) { S.settings.activeProgramId = nx.id; nx.week = 0; nx.nextDay = 0; setTimeout(() => toast('Block complete. Next phase: ' + nx.name, 4000), 300); }
          else setTimeout(() => toast('Block complete. A new block starts next session.', 3500), 300);
        }
      }
    }
  }
  stopRest(); keepAwake(false);
  ui.stacks.workout = [{ v: 'workout' }, { v: 'wdetail', id: w.id, fresh: true }];
  ui.tab = 'workout';
  commit();
  window.scrollTo(0, 0);
};

/* ---------- Starting workouts ---------- */
function startWorkout(w) {
  S.active = w;
  ui.stacks.workout = [{ v: 'workout' }];
  ui.tab = 'workout';
  keepAwake(true);
  commit();
  window.scrollTo(0, 0);
}
A.startDay = el => {
  if (S.active) { toast('Finish or discard the current workout first'); goTab('workout'); return; }
  const p = progById(el.dataset.p);
  const day = p.days.find(d => d.id === el.dataset.d);
  const gym = activeGym();
  const w = buildWorkoutFromItems(S, day.items, { name: day.name, programId: p.id, dayId: day.id }, gym, p, p.week || 0);
  startWorkout(w);
};
A.startTemplate = el => {
  if (S.active) { toast('Finish or discard the current workout first'); goTab('workout'); return; }
  const t = S.templates.find(x => x.id === el.dataset.id);
  const w = buildWorkoutFromItems(S, t.items, { name: t.name }, activeGym(), null, null);
  startWorkout(w);
};
A.startEmpty = () => {
  if (S.active) { toast('Finish or discard the current workout first'); goTab('workout'); return; }
  const d = new Date();
  startWorkout({ id: uid(), name: (d.getHours() < 12 ? 'Morning' : d.getHours() < 17 ? 'Afternoon' : 'Evening') + ' workout', programId: null, dayId: null, week: null, gymId: activeGym().id, start: Date.now(), end: null, notes: '', exercises: [] });
};
function itemsFromWorkout(w) {
  return w.exercises.map(x => {
    const work = x.sets.filter(s => s.type !== 'warmup');
    const reps = work.map(s => +s.r || +s.rL || 0).filter(Boolean);
    const lo = x.repLo || (reps.length ? Math.min(...reps) : 8), hi = x.repHi || (reps.length ? Math.max(...reps, lo) : 12);
    const st = work.some(s => s.type === 'myo') ? 'myo' : work.some(s => s.type === 'drop') ? 'drop' : work.some(s => s.type === 'failure') ? 'failure' : 'normal';
    return { id: uid(), exId: x.exId, sets: Math.max(1, work.filter(s => !['drop', 'myomini'].includes(s.type)).length + (st === 'myo' ? work.filter(s => s.type === 'myomini').length : 0)), repLo: lo, repHi: hi, rirMode: 'fixed', rir: x.rir != null ? x.rir : 2, rest: x.rest || S.settings.defaultRest, setType: st, ss: x.ss || null, notes: '' };
  });
}
A.repeatWorkout = el => {
  if (S.active) { toast('Finish or discard the current workout first'); return; }
  const src = S.workouts.find(w => w.id === el.dataset.id);
  const w = buildWorkoutFromItems(S, itemsFromWorkout(src), { name: src.name }, gymById(src.gymId) || activeGym(), null, null);
  startWorkout(w);
};
A.saveTemplateFrom = el => {
  const w = getW(el.dataset.w || el.dataset.id);
  const t = { id: uid(), name: w.name, items: itemsFromWorkout(w) };
  S.templates.push(t);
  closeSheet(true); commit(); toast('Saved "' + w.name + '" to your workouts');
};

/* ---------- Rest timer ---------- */
function restHtml() {
  if (!ui.rest) return '';
  const r = ui.rest, rem = (r.end - Date.now()) / 1000;
  return '<div class="restbar' + (rem <= 0 ? ' over' : '') + '" id="restbar"><div class="in"><div class="t" id="rest-t">' + (rem <= 0 ? '+' + fmtDur(-rem) : fmtDur(rem)) + '</div><div class="l">' + (rem <= 0 ? 'Rest is up' : 'Resting') + '<br>' + esc(r.label || '') + '</div><button data-act="restAdj" data-d="-15" aria-label="Minus 15 seconds">−15</button><button data-act="restAdj" data-d="15" aria-label="Plus 15 seconds">+15</button><button data-act="restSkip">' + (rem <= 0 ? 'Done' : 'Skip') + '</button><div class="bar" id="rest-bar" style="width:' + clamp(100 * (1 - rem / r.dur), 0, 100) + '%"></div></div></div>';
}
function renderRest() { const old = document.getElementById('restbar'); if (old) old.remove(); const h = restHtml(); if (h) document.body.insertAdjacentHTML('beforeend', h); }
function startRest(sec, label) {
  ui.rest = { end: Date.now() + sec * 1000, dur: sec, label, fired: false };
  const b = Store.bridge(); if (b && b.scheduleRest) try { b.scheduleRest(sec, 'Rest is up', label || 'Time for your next set'); } catch (e) {}
  renderRest();
}
function stopRest() { ui.rest = null; const b = Store.bridge(); if (b && b.cancelRest) try { b.cancelRest(); } catch (e) {} renderRest(); }
A.restSkip = () => stopRest();
A.restAdj = el => {
  if (!ui.rest) return;
  const d = +el.dataset.d;
  ui.rest.end += d * 1000; ui.rest.dur = Math.max(5, ui.rest.dur + d);
  const rem = (ui.rest.end - Date.now()) / 1000;
  if (rem > 0) ui.rest.fired = false;
  const b = Store.bridge(); if (b && b.scheduleRest && rem > 0) try { b.scheduleRest(Math.round(rem), 'Rest is up', ui.rest.label || ''); } catch (e) {}
  renderRest();
};
function tick() {
  const c = document.getElementById('wclock');
  if (c && S && S.active) c.textContent = fmtDur((Date.now() - S.active.start) / 1000);
  if (!ui.rest) return;
  const r = ui.rest, rem = (r.end - Date.now()) / 1000;
  if (rem <= 0 && !r.fired) {
    r.fired = true;
    if (S.settings.sound) beep();
    if (S.settings.vibrate) buzz([300, 150, 300]);
    renderRest(); return;
  }
  if (rem < -120) { stopRest(); return; }
  const t = document.getElementById('rest-t'), bar = document.getElementById('rest-bar');
  if (t) t.textContent = rem <= 0 ? '+' + fmtDur(-rem) : fmtDur(rem);
  if (bar) bar.style.width = clamp(100 * (1 - rem / r.dur), 0, 100) + '%';
}
let wakeLock = null;
async function keepAwake(on) {
  const b = Store.bridge();
  if (b && b.setKeepScreenOn) { try { b.setKeepScreenOn(!!(on && S.settings.keepAwake)); } catch (e) {} return; }
  try {
    if (on && S.settings.keepAwake && navigator.wakeLock && !wakeLock) { wakeLock = await navigator.wakeLock.request('screen'); wakeLock.addEventListener('release', () => wakeLock = null); }
    if (!on && wakeLock) { await wakeLock.release(); wakeLock = null; }
  } catch (e) { wakeLock = null; }
}
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') { if (S && S.active) keepAwake(true); tick(); } else Store.flush(); });
window.addEventListener('pagehide', () => Store.flush());
