/* Views: dashboard, train, programs, progress, body, settings, onboarding, pickers. */
const VIEWS = {};
const seg = (opts, curVal, act) => '<div class="seg" role="tablist">' + opts.map(([v, l]) => '<button class="' + (curVal === v ? 'on' : '') + '" data-act="' + act + '" data-v="' + v + '" role="tab" aria-selected="' + (curVal === v) + '">' + esc(l) + '</button>').join('') + '</div>';
const chk = (k, label, sub) => '<label class="li" style="cursor:pointer"><div class="grow"><div class="t">' + esc(label) + '</div>' + (sub ? '<div class="s">' + esc(sub) + '</div>' : '') + '</div><input type="checkbox" style="width:22px;min-height:22px" data-ch="setting" data-k="' + k + '"' + (S.settings[k] ? ' checked' : '') + '></label>';
const mUnit = () => unit() === 'lb' ? 'in' : 'cm';
const toM = cm => unit() === 'lb' ? cm / 2.54 : cm;
const fromM = v => unit() === 'lb' ? v * 2.54 : v;
function workoutStats(w) {
  let sets = 0, vol = 0;
  const bw = bodyweightAt(S, w.start);
  for (const x of w.exercises) { const ex = getEx(S, x.exId); for (const s of x.sets) if (isWork(s)) { sets++; vol += setVolume(s, ex, bw); } }
  return { sets, vol, dur: ((w.end || Date.now()) - w.start) / 1000 };
}
function hydrate() {
  document.querySelectorAll('img[data-photo]').forEach(async img => {
    const b = await Store.getPhoto(img.dataset.photo);
    if (b) img.src = URL.createObjectURL(b); else img.alt = 'Photo not on this device';
  });
}

/* ================= Dashboard ================= */
const W = {};
W.next = () => {
  const deco = '<div class="plates-deco" aria-hidden="true"><i style="height:74px;background:#d42a20"></i><i style="height:64px;background:#1d5bd0"></i><i style="height:54px;background:#e8a900"></i><i style="height:44px;background:#12864a"></i></div>';
  if (S.active) return '<div class="hero">' + deco + '<div class="k">In progress · ' + fmtDur((Date.now() - S.active.start) / 1000) + '</div><h3>' + esc(S.active.name) + '</h3><button class="btn" data-act="tab" data-t="workout">' + IC.play + ' Resume</button></div>';
  const p = activeProgram();
  if (!p || !p.days.length) return '<div class="hero">' + deco + '<div class="k">No active program</div><h3>Get a plan that adapts</h3><div class="row wrap"><button class="btn" data-act="goGen">Build my program</button><button class="btn ghost" data-act="tab" data-t="programs" style="background:rgba(255,255,255,.14);color:inherit">Browse library</button></div></div>';
  const day = p.days[(p.nextDay || 0) % p.days.length];
  const wi = weekInfo(p, p.week);
  const names = day.items.slice(0, 5).map(it => getEx(S, it.exId).name);
  const rir = day.items[0] ? itemPlan(p, day.items[0], p.week).rir : null;
  return '<div class="hero">' + deco + '<div class="k">' + esc(p.name) + ' · Week ' + (wi.week + 1) + ' of ' + wi.m.weeks + (wi.deload ? ' · Deload' : rir != null ? ' · about ' + rir + ' RIR' : '') + '</div><h3>' + esc(day.name) + '</h3><div class="small" style="opacity:.8;margin-bottom:12px;padding-right:60px">' + names.map(esc).join(' · ') + (day.items.length > 5 ? ' +' + (day.items.length - 5) : '') + '</div><button class="btn" data-act="startDay" data-p="' + p.id + '" data-d="' + day.id + '">' + IC.play + ' Start workout</button></div>';
};
function weekTotals(from, to) {
  let n = 0, sets = 0, vol = 0, dur = 0;
  for (const w of S.workouts) if (w.start >= from && w.start < to) { const st = workoutStats(w); n++; sets += st.sets; vol += st.vol; dur += st.dur; }
  return { n, sets, vol, dur };
}
W.week = () => {
  const ws = weekStart(Date.now());
  const a = weekTotals(ws, ws + 7 * DAY_MS), b = weekTotals(ws - 7 * DAY_MS, ws);
  const diff = (x, y) => y ? '<span class="tiny muted"> ' + (x >= y ? '+' : '') + Math.round(x - y) + ' vs last wk</span>' : '';
  return '<h2>This week</h2><div class="grid2"><div class="stat"><div class="v">' + a.n + '</div><div class="l">workouts' + diff(a.n, b.n) + '</div></div><div class="stat"><div class="v">' + a.sets + '</div><div class="l">working sets' + diff(a.sets, b.sets) + '</div></div><div class="stat"><div class="v">' + fmtBig(toUnit(a.vol, unit())) + '</div><div class="l">volume (' + unit() + ')</div></div><div class="stat"><div class="v">' + fmtDurShort(a.dur) + '</div><div class="l">training time</div></div></div>';
};
function muscleBars(vol, scale = 24) {
  const rows = Object.entries(vol).sort((x, y) => y[1] - x[1]);
  return '<div class="bars">' + rows.map(([m, v]) => {
    const cls = v === 0 ? '' : v < 10 ? 'low' : v <= 20 ? 'ok' : 'hi';
    return '<div class="b"><span>' + esc(MUSCLES[m]) + '</span><div class="trk"><div class="zone" style="left:' + (10 / scale * 100) + '%;width:' + (10 / scale * 100) + '%"></div><div class="fil ' + cls + '" style="width:' + Math.min(100, v / scale * 100) + '%"></div></div><span class="v">' + trimNum(v, 1) + '</span></div>';
  }).join('') + '</div><div class="tiny muted">Dashed zone: 10 to 20 sets a week, a common target range. Secondary muscles count as half a set; drop and myo mini-sets count as half.</div>';
}
W.muscles = () => {
  const ws = weekStart(Date.now());
  const vol = muscleVolume(S, ws, ws + 7 * DAY_MS);
  const top = Object.fromEntries(Object.entries(vol).filter(([, v]) => v > 0));
  return '<h2>Weekly sets per muscle</h2><div class="card">' + (Object.keys(top).length ? muscleBars(top) : '<div class="empty small">Log a workout this week to see your volume.</div>') + '</div>';
};
function topLifts(n) {
  const idx = buildIndex(S);
  const pins = S.settings.pinned.filter(id => idx.sessions[id]);
  if (pins.length) return pins;
  return Object.entries(idx.sessions).filter(([id]) => !getEx(S, id).timed).sort((a, b) => b[1].length - a[1].length).slice(0, n).map(([id]) => id);
}
W.strength = () => {
  const idx = buildIndex(S);
  const ids = topLifts(4);
  if (!ids.length) return '<h2>Strength trends</h2><div class="card empty small">Your estimated 1RM trends show up after a couple of sessions.</div>';
  return '<h2>Strength trends</h2><div class="list">' + ids.map(id => {
    const ss = idx.sessions[id].filter(s => s.bestE > 0), r = idx.rate[id];
    const last = ss[ss.length - 1];
    return '<button class="li" data-act="push" data-v="exercise" data-id="' + id + '"><div class="grow"><div class="t">' + esc(getEx(S, id).name) + '</div><div class="s">e1RM ' + (last ? wTxt(last.bestE) : '–') + (r && r.n >= 3 ? ' · ' + (r.pctWeek >= 0 ? '+' : '') + trimNum(r.pctWeek, 1) + '%/wk' : '') + (r && r.plateau ? ' · <span style="color:var(--red)">plateau</span>' : '') + '</div></div>' + sparkline(ss.slice(-12).map(s => s.bestE), 96, 32) + '</button>';
  }).join('') + '</div>';
};
const PR_LABEL = { e1rm: 'Estimated 1RM', weight: 'Heaviest weight', reps: 'Rep record', volume: 'Volume record' };
function prLine(pr, w) {
  const ex = getEx(S, pr.exId);
  const val = pr.kind === 'reps' ? pr.value + ' reps at ' + wTxt(pr.w) : pr.kind === 'volume' ? fmtBig(toUnit(pr.value, unit())) + ' ' + unit() : pr.kind === 'e1rm' ? eTxt(pr.value) : wTxt(pr.value);
  return '<div class="pr"><div class="ic">PR</div><div class="grow"><div class="t" style="font-weight:600">' + esc(ex.name) + '</div><div class="s small muted">' + PR_LABEL[pr.kind] + ': ' + esc(val) + (w ? ' · ' + fmtDate(w.start) : '') + '</div></div></div>';
}
W.prs = () => {
  const recent = S.workouts.filter(w => w.prs && w.prs.length && w.start > Date.now() - 45 * DAY_MS).sort((a, b) => b.start - a.start);
  const list = recent.flatMap(w => w.prs.filter(p => p.kind !== 'volume').map(p => [p, w])).slice(0, 6);
  return '<h2>Recent records</h2><div class="card">' + (list.length ? list.map(([p, w]) => prLine(p, w)).join('') : '<div class="empty small">Records you set show up here.</div>') + '</div>';
};
W.consistency = () => {
  const ws = weekStart(Date.now());
  const counts = [];
  for (let i = 11; i >= 0; i--) { const a = ws - i * 7 * DAY_MS; counts.push(S.workouts.filter(w => w.start >= a && w.start < a + 7 * DAY_MS).length); }
  let streak = 0; for (let i = counts.length - 1; i >= 0; i--) { if (counts[i] > 0) streak++; else if (i !== counts.length - 1) break; }
  const mx = Math.max(1, ...counts);
  return '<h2>Consistency</h2><div class="card"><div class="row" style="margin-bottom:8px"><div class="grow"><b class="num" style="font-size:24px">' + streak + '</b> <span class="muted small">week streak</span></div><span class="muted small">' + (counts.reduce((a, b) => a + b, 0) / 12).toFixed(1) + ' workouts/week avg</span></div><div class="colbars" aria-label="Workouts per week, last 12 weeks">' + counts.map((c, i) => '<div class="' + (i === 11 ? 'cur' : '') + '" style="height:' + (c / mx * 100) + '%" title="' + c + '"></div>').join('') + '</div><div class="row tiny muted" style="justify-content:space-between;margin-top:4px"><span>12 weeks ago</span><span>this week</span></div></div>';
};
function bwSeries(days) {
  const pts = S.body.filter(b => b.weight > 0).map(b => ({ x: dateTs(b.date), y: toUnit(b.weight, unit()) })).filter(p => !days || p.x > Date.now() - days * DAY_MS).sort((a, b) => a.x - b.x);
  const avg = pts.map((p, i) => { const win = pts.filter(q => q.x <= p.x && q.x > p.x - 7 * DAY_MS); return { x: p.x, y: win.reduce((a, q) => a + q.y, 0) / win.length }; });
  return { pts, avg };
}
W.bodyweight = () => {
  const { pts, avg } = bwSeries(90);
  if (!pts.length) return '<h2>Bodyweight</h2><div class="card empty small">Log your weight in Body to see the trend. <button class="btn sm ghost" data-act="logBody">Log weight</button></div>';
  return '<h2>Bodyweight</h2><div class="card"><div class="row"><div class="grow"><b class="num" style="font-size:24px">' + trimNum(avg[avg.length - 1].y, 1) + '</b> <span class="muted small">' + unit() + ' 7-day average</span></div><button class="btn sm ghost" data-act="logBody">Log</button></div>' + lineChart(avg, { label: 'Bodyweight trend', second: null, yFmt: v => trimNum(v, 1), extra: pts.map(p => p.y) }) + '</div>';
};
W.volume = () => {
  const ws = weekStart(Date.now());
  const pts = [];
  for (let i = 11; i >= 0; i--) { const a = ws - i * 7 * DAY_MS; pts.push({ x: a, y: toUnit(weekTotals(a, a + 7 * DAY_MS).vol, unit()) }); }
  if (!pts.some(p => p.y > 0)) return '';
  return '<h2>Weekly volume</h2><div class="card">' + lineChart(pts, { area: true, label: 'Weekly volume', yFmt: fmtBig }) + '<div class="tiny muted">Total weight × reps per week, in ' + unit() + '.</div></div>';
};
VIEWS.dash = () => {
  const d = new Date();
  let h = header('Overload', { back: false, right: '<button class="icon-btn" data-act="push" data-v="settings" aria-label="Settings">' + IC.gear + '</button>', sub: DOW[d.getDay()] + ', ' + MON[d.getMonth()] + ' ' + d.getDate() });
  for (const x of S.settings.dash) if (x.on && W[x.id]) h += W[x.id]();
  h += '<button class="btn line block" style="margin-top:18px" data-act="customizeDash">Customize dashboard</button>';
  return h;
};
function dashSheet() {
  return '<div class="list">' + S.settings.dash.map((x, i) => '<div class="li"><input type="checkbox" style="width:22px;min-height:22px" data-ch="dashOn" data-i="' + i + '"' + (x.on ? ' checked' : '') + ' aria-label="Show ' + esc(DASH_WIDGETS[x.id]) + '"><span class="grow t">' + esc(DASH_WIDGETS[x.id]) + '</span><button class="icon-btn" data-act="dashMove" data-i="' + i + '" data-d="-1" aria-label="Move up"' + (i === 0 ? ' disabled' : '') + '>' + IC.up + '</button><button class="icon-btn" data-act="dashMove" data-i="' + i + '" data-d="1" aria-label="Move down"' + (i === S.settings.dash.length - 1 ? ' disabled' : '') + '>' + IC.down + '</button></div>').join('') + '</div><p class="tiny muted">Pin lifts to Strength trends from any exercise page.</p>';
}
A.customizeDash = () => openSheet('Customize dashboard', dashSheet(), { onClose: render });
CH.dashOn = el => { S.settings.dash[+el.dataset.i].on = el.checked; commit(true); };
A.dashMove = el => { const i = +el.dataset.i, j = i + +el.dataset.d; const a = S.settings.dash; if (j < 0 || j >= a.length) return; [a[i], a[j]] = [a[j], a[i]]; commit(true); setSheetBody(dashSheet()); };

/* ================= Train (start screen) ================= */
VIEWS.workout = () => S.active ? viewLogger() : viewStart();
function viewStart() {
  let h = header('Train', { back: false });
  h += W.next();
  const gym = activeGym();
  h += '<div class="row" style="margin:6px 2px"><span class="muted small grow">Gym profile</span><button class="chip" data-act="pickGymDefault">' + esc(gym.name) + ' ▾</button></div>';
  const p = activeProgram();
  if (p && p.days.length) {
    h += '<button class="btn ghost block" data-act="toggleDays">' + (ui.showDays ? 'Hide days' : 'Choose a different day') + '</button>';
    if (ui.showDays) h += '<div class="list">' + p.days.map((d, i) => '<button class="li" data-act="startDay" data-p="' + p.id + '" data-d="' + d.id + '"><div class="grow"><div class="t">' + esc(d.name) + (i === p.nextDay ? ' <span class="badge red">next</span>' : '') + '</div><div class="s">' + d.items.length + ' exercises</div></div>' + IC.play + '</button>').join('') + '</div>';
  }
  h += '<h2>Your workouts</h2>';
  h += S.templates.length ? '<div class="list">' + S.templates.map(t => '<div class="li"><div class="grow" data-act="push" data-v="template" data-id="' + t.id + '"><div class="t">' + esc(t.name) + '</div><div class="s">' + t.items.length + ' exercises</div></div><button class="btn sm" data-act="startTemplate" data-id="' + t.id + '">Start</button></div>').join('') + '</div>' : '<div class="card muted small">Save any workout as a reusable routine, or build one in Programs.</div>';
  h += '<button class="btn line block" data-act="startEmpty" style="margin-top:10px">' + IC.plus + ' Start an empty workout</button>';
  const recent = S.workouts.slice().sort((a, b) => b.start - a.start).slice(0, 5);
  if (recent.length) h += '<h2>Repeat a recent workout</h2><div class="list">' + recent.map(w => '<div class="li"><div class="grow" data-act="push" data-v="wdetail" data-id="' + w.id + '"><div class="t">' + esc(w.name) + '</div><div class="s">' + fmtDate(w.start, true) + ' · ' + w.exercises.length + ' exercises</div></div><button class="btn sm ghost" data-act="repeatWorkout" data-id="' + w.id + '">Repeat</button></div>').join('') + '</div>';
  return h;
}
A.toggleDays = () => { ui.showDays = !ui.showDays; render(); };
A.pickGymDefault = () => openSheet('Gym profile', '<div class="list">' + S.gyms.map(g => '<button class="li" data-act="setGymDefault" data-id="' + g.id + '"><div class="grow"><div class="t">' + esc(g.name) + '</div><div class="s">' + g.equipment.map(e => EQUIPMENT[e]).join(', ') + '</div></div>' + (g.id === S.settings.activeGymId ? IC.check : '') + '</button>').join('') + '</div><button class="btn ghost block" data-act="editGyms">Manage gym profiles</button>');
A.setGymDefault = el => { S.settings.activeGymId = el.dataset.id; closeSheet(true); commit(); };
A.editGyms = () => { closeSheet(true); ui.tab = 'home'; ui.stacks.home = [{ v: 'dash' }, { v: 'settings' }]; render(); };

/* ================= Workout detail ================= */
VIEWS.wdetail = v => {
  const w = S.workouts.find(x => x.id === v.id);
  if (!w) return header('Workout') + '<div class="empty">This workout was deleted.</div>';
  const st = workoutStats(w);
  let h = header(v.fresh ? 'Workout saved' : w.name, { right: '<button class="icon-btn" data-act="wdetailMenu" data-id="' + w.id + '" aria-label="Options">' + IC.more + '</button>', sub: (v.fresh ? esc(w.name) + ' · ' : '') + fmtDate(w.start, true) + ' · ' + new Date(w.start).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }) + ' · ' + esc(gymById(w.gymId).name) });
  h += '<div class="grid2"><div class="stat"><div class="v">' + fmtDurShort(st.dur) + '</div><div class="l">duration</div></div><div class="stat"><div class="v">' + st.sets + '</div><div class="l">working sets</div></div><div class="stat"><div class="v">' + fmtBig(toUnit(st.vol, unit())) + '</div><div class="l">volume (' + unit() + ')</div></div><div class="stat"><div class="v">' + fmtDurShort(w.restTotal || 0) + '</div><div class="l">total rest</div></div></div>';
  if (w.prs && w.prs.length) h += '<h2>Records</h2><div class="card">' + w.prs.map(p => prLine(p)).join('') + '</div>';
  if (ui.editW === w.id) {
    h += '<div class="row" style="margin-top:16px"><h2 class="grow" style="margin:0">Editing sets</h2><button class="btn sm" data-act="endEditW">Done</button></div>';
    h += loggerBody(w, w.id);
    return h;
  }
  h += '<h2>Exercises</h2>';
  for (const x of w.exercises) {
    const ex = getEx(S, x.exId);
    h += '<div class="card"><div class="row"><h3 class="grow" data-act="exInfo" data-ex="' + ex.id + '" style="cursor:pointer">' + esc(ex.name) + '</h3>' + (x.ss ? '<span class="badge blue">superset ' + x.ss + '</span>' : '') + '</div><table class="tbl" style="margin-top:6px"><tr><th>Set</th><th>Performance</th><th style="text-align:right">Rest</th></tr>' + x.sets.map(s => '<tr><td>' + setLabel(x, s) + '</td><td class="num" style="font-size:17px">' + esc(perfTxt(s, ex)) + (s.partials ? ' +' + s.partials + 'p' : '') + '</td><td class="n">' + (s.rest ? fmtDur(s.rest) : '') + '</td></tr>').join('') + '</table>' + (x.notes ? '<div class="wex-note" style="margin:8px 0 0">' + esc(x.notes) + '</div>' : '') + '</div>';
  }
  if (w.notes) h += '<h2>Notes</h2><div class="card">' + esc(w.notes) + '</div>';
  h += '<div class="stack" style="margin-top:14px"><button class="btn block" data-act="repeatWorkout" data-id="' + w.id + '">Repeat this workout</button><button class="btn ghost block" data-act="editW" data-id="' + w.id + '">Edit sets</button></div>';
  return h;
};
A.editW = el => { ui.editW = el.dataset.id; render(); };
A.endEditW = () => { const w = S.workouts.find(x => x.id === ui.editW); ui.editW = null; if (w) { w.exercises.forEach(x => x.sets = x.sets.filter(s => s.done)); w.exercises = w.exercises.filter(x => x.sets.length); S._rev++; w.prs = prsForWorkout(S, w); } commit(); };
A.wdetailMenu = el => {
  const id = el.dataset.id;
  openSheet('Workout', '<div class="list"><button class="li" data-act="renamePast" data-id="' + id + '">' + IC.edit + '<span class="grow t">Rename and notes</span></button><button class="li" data-act="saveTemplateFrom" data-id="' + id + '">' + IC.copy + '<span class="grow t">Save as a reusable workout</span></button><button class="li" data-act="deletePast" data-id="' + id + '">' + IC.trash + '<span class="grow t">Delete workout</span></button></div>');
};
A.renamePast = el => {
  const w = S.workouts.find(x => x.id === el.dataset.id);
  openSheet('Workout details', '<label class="f">Name</label><input id="pw-name" value="' + esc(w.name) + '"><label class="f">Notes</label><textarea id="pw-notes">' + esc(w.notes || '') + '</textarea><button class="btn block" style="margin-top:10px" data-act="savePast" data-id="' + w.id + '">Save</button>');
};
A.savePast = el => { const w = S.workouts.find(x => x.id === el.dataset.id); w.name = document.getElementById('pw-name').value.trim() || w.name; w.notes = document.getElementById('pw-notes').value; closeSheet(true); commit(); };
A.deletePast = el => { const id = el.dataset.id; confirmSheet('Delete workout?', 'This removes the workout and its sets from your history and charts. This cannot be undone.', 'Delete', () => { S.workouts = S.workouts.filter(w => w.id !== id); pop(); commit(); }, true); };

/* ================= Programs ================= */
VIEWS.programs = () => {
  let h = header('Programs', { back: false });
  const ap = activeProgram();
  h += '<div class="row wrap"><button class="btn grow" data-act="goGen">' + IC.fire + ' Build my program</button><button class="btn ghost grow" data-act="newProgram">' + IC.plus + ' From scratch</button></div>';
  h += '<h2>My programs</h2>';
  h += S.programs.length ? '<div class="list">' + S.programs.map(p => { const wi = weekInfo(p, p.week); return '<button class="li" data-act="push" data-v="program" data-id="' + p.id + '"><div class="grow"><div class="t">' + esc(p.name) + (ap && ap.id === p.id ? ' <span class="badge red">active</span>' : '') + '</div><div class="s">' + p.days.length + ' days/week · week ' + (wi.week + 1) + ' of ' + wi.m.weeks + '</div></div><span class="chev">' + IC.chev + '</span></button>'; }).join('') + '</div>' : '<div class="card muted small">No programs yet. Build one from your goals, pick one from the library below, or make your own.</div>';
  h += '<h2>Program library</h2><p class="muted small" style="margin:-4px 2px 8px">Original programs in popular styles. Exercises adapt to your gym profile, and loads auto-progress.</p>';
  h += '<div class="list">' + PRESETS.map(pr => '<button class="li" data-act="presetInfo" data-k="' + pr.key + '"><div class="grow"><div class="t">' + esc(pr.name) + '</div><div class="s">' + esc(pr.tag) + ' · ' + esc(pr.level) + ' · ' + pr.days.join(' or ') + ' days</div></div><span class="chev">' + IC.chev + '</span></button>').join('') + '</div>';
  h += '<h2>Reusable workouts</h2>';
  h += (S.templates.length ? '<div class="list">' + S.templates.map(t => '<button class="li" data-act="push" data-v="template" data-id="' + t.id + '"><div class="grow"><div class="t">' + esc(t.name) + '</div><div class="s">' + t.items.length + ' exercises</div></div><span class="chev">' + IC.chev + '</span></button>').join('') + '</div>' : '') + '<button class="btn ghost block" data-act="newTemplate">' + IC.plus + ' New workout</button>';
  h += '<h2>Import</h2><div class="card small"><p style="margin-top:0">Import a program from a spreadsheet saved as CSV. Exercise names must match the library exactly.</p><div class="row wrap"><label class="btn ghost sm" style="cursor:pointer">' + IC.upload + ' Import CSV<input type="file" accept=".csv,text/csv,text/plain" data-ch="importProgramCSV" hidden></label><button class="btn ghost sm" data-act="csvTemplate">' + IC.download + ' Get template</button></div></div>';
  return h;
};
A.presetInfo = el => {
  const pr = PRESETS.find(x => x.key === el.dataset.k);
  ui.preset = { key: pr.key, days: pr.days[0], emphasis: [] };
  openSheet(pr.name, presetSheet());
};
function presetSheet() {
  const pr = PRESETS.find(x => x.key === ui.preset.key);
  let h = '<p>' + esc(pr.desc) + '</p><p class="small muted">' + esc(pr.level) + ' · about ' + pr.minutes + ' minutes per session</p>';
  if (pr.days.length > 1) h += '<label class="f">Days per week</label><div class="chips">' + pr.days.map(d => '<button class="chip' + (ui.preset.days === d ? ' on' : '') + '" data-act="presetDays" data-d="' + d + '">' + d + ' days</button>').join('') + '</div>';
  if (pr.emphasis) h += '<label class="f">Weak points (up to 3)</label><div class="chips">' + Object.keys(EMPHASIS).map(k => '<button class="chip' + (ui.preset.emphasis.includes(k) ? ' on' : '') + '" data-act="presetEmph" data-k="' + k + '">' + k[0].toUpperCase() + k.slice(1) + '</button>').join('') + '</div>';
  h += '<p class="small muted">Gym profile: ' + esc(activeGym().name) + '. Exercises your gym cannot support are swapped automatically.</p><button class="btn block" data-act="createPreset">Create and make active</button>';
  return h;
}
A.presetDays = el => { ui.preset.days = +el.dataset.d; setSheetBody(presetSheet()); };
A.presetEmph = el => { const e = ui.preset.emphasis, k = el.dataset.k; const i = e.indexOf(k); if (i >= 0) e.splice(i, 1); else if (e.length < 3) e.push(k); setSheetBody(presetSheet()); };
A.createPreset = () => {
  const pr = PRESETS.find(x => x.key === ui.preset.key);
  const progs = pr.build(activeGym(), ui.preset.days, ui.preset.emphasis);
  S.programs.push(...progs);
  S.settings.activeProgramId = progs[0].id;
  closeSheet(true);
  ui.tab = 'programs'; ui.stacks.programs = [{ v: 'programs' }, { v: 'program', id: progs[0].id }];
  commit(); toast(progs.length > 1 ? 'Created ' + progs.length + ' phases. Phase 1 is active.' : 'Program created and set as active');
};
A.newProgram = () => {
  const p = { id: uid(), name: 'My program', goal: 'custom', createdAt: Date.now(), week: 0, nextDay: 0, notes: '', meso: { weeks: 5, deload: true, rirStart: 3, rirEnd: 1, addSets: false }, days: [{ id: uid(), name: 'Day 1', items: [] }] };
  S.programs.push(p);
  if (!S.settings.activeProgramId) S.settings.activeProgramId = p.id;
  ui.stacks.programs.push({ v: 'program', id: p.id });
  commit();
};
A.newTemplate = () => { const t = { id: uid(), name: 'New workout', items: [] }; S.templates.push(t); ui.tab = 'programs'; ui.stacks.programs.push({ v: 'template', id: t.id }); commit(); };
A.goGen = () => { ui.gen = { goal: 'hypertrophy', experience: 'intermediate', days: 4, minutes: 60, emphasis: [], gymId: S.settings.activeGymId }; ui.tab = 'programs'; ui.stacks.programs = [{ v: 'programs' }, { v: 'gen' }]; render(); window.scrollTo(0, 0); };

VIEWS.program = v => {
  const p = progById(v.id);
  if (!p) return header('Program') + '<div class="empty">Program not found.</div>';
  const wi = weekInfo(p, p.week);
  const isActive = S.settings.activeProgramId === p.id;
  let h = header(p.name, { right: '<button class="icon-btn" data-act="programMenu" data-id="' + p.id + '" aria-label="Program options">' + IC.more + '</button>' });
  if (!isActive) h += '<button class="btn block" data-act="setActiveProgram" data-id="' + p.id + '">Make this my active program</button>';
  if (p.notes) h += '<div class="card small">' + esc(p.notes) + '</div>';
  h += '<div class="card"><div class="row"><h3 class="grow">Week ' + (wi.week + 1) + ' of ' + wi.m.weeks + (wi.deload ? ' · deload' : '') + '</h3><button class="icon-btn" data-act="progWeek" data-d="-1" aria-label="Previous week">' + IC.back + '</button><button class="icon-btn" data-act="progWeek" data-d="1" aria-label="Next week">' + IC.chev + '</button></div>';
  h += '<div class="tiny muted" style="margin:4px 0 10px">Reps in reserve by week: ' + Array.from({ length: wi.m.weeks }, (_, i) => { const r = weekInfo(p, i).deload ? 'deload' : itemPlan(p, { sets: 3, rirMode: 'meso' }, i).rir; return (i === wi.week ? '<b style="color:var(--ink)">' : '') + 'W' + (i + 1) + ' ' + r + (i === wi.week ? '</b>' : ''); }).join(' · ') + '</div>';
  h += '<div class="mini"><div><label>Weeks</label><input inputmode="numeric" data-in="meso" data-ch="meso" data-id="' + p.id + '" data-f="weeks" value="' + p.meso.weeks + '"></div><div><label>RIR start</label><input inputmode="numeric" data-in="meso" data-ch="meso" data-id="' + p.id + '" data-f="rirStart" value="' + p.meso.rirStart + '"></div><div><label>RIR end</label><input inputmode="numeric" data-in="meso" data-ch="meso" data-id="' + p.id + '" data-f="rirEnd" value="' + p.meso.rirEnd + '"></div><div><label>Deload</label><select data-ch="mesoBool" data-id="' + p.id + '" data-f="deload"><option value="1"' + (p.meso.deload ? ' selected' : '') + '>Last week</option><option value="0"' + (!p.meso.deload ? ' selected' : '') + '>None</option></select></div></div>';
  h += '<label class="row small" style="margin-top:10px;gap:8px"><input type="checkbox" style="width:20px;min-height:20px" data-ch="mesoBool" data-id="' + p.id + '" data-f="addSets"' + (p.meso.addSets ? ' checked' : '') + '> Add one set per exercise in the second half of each block</label></div>';
  h += '<h2>Days</h2><div class="list">' + p.days.map((d, i) => '<button class="li" data-act="openDay" data-p="' + p.id + '" data-d="' + d.id + '"><div class="grow"><div class="t">' + esc(d.name) + (isActive && i === p.nextDay ? ' <span class="badge red">next</span>' : '') + '</div><div class="s">' + (d.items.map(it => getEx(S, it.exId).name).slice(0, 4).map(esc).join(', ') || 'No exercises yet') + (d.items.length > 4 ? '…' : '') + '</div></div><span class="chev">' + IC.chev + '</span></button>').join('') + '</div>';
  h += '<button class="btn ghost block" data-act="addDay" data-id="' + p.id + '">' + IC.plus + ' Add day</button>';
  if (p.nextProgramId && progById(p.nextProgramId)) h += '<p class="small muted">After this block, you move on to: ' + esc(progById(p.nextProgramId).name) + '.</p>';
  return h;
};
IN.meso = el => { const p = progById(el.dataset.id); const v = parseInt(el.value, 10); if (isNaN(v)) return; const f = el.dataset.f; p.meso[f] = f === 'weeks' ? clamp(v, 1, 16) : clamp(v, 0, 5); if (p.week >= p.meso.weeks) p.week = 0; commit(true); };
CH.meso = () => render();
CH.mesoBool = el => { const p = progById(el.dataset.id); p.meso[el.dataset.f] = el.type === 'checkbox' ? el.checked : el.value === '1'; commit(); };
A.progWeek = el => { const p = progById(top().id); p.week = clamp((p.week || 0) + +el.dataset.d, 0, p.meso.weeks - 1); commit(); };
A.setActiveProgram = el => { S.settings.activeProgramId = el.dataset.id; commit(); toast('Active program set'); };
A.openDay = el => push({ v: 'day', pid: el.dataset.p, did: el.dataset.d });
A.addDay = el => { const p = progById(el.dataset.id); const d = { id: uid(), name: 'Day ' + (p.days.length + 1), items: [] }; p.days.push(d); commit(true); push({ v: 'day', pid: p.id, did: d.id }); };
A.programMenu = el => {
  const id = el.dataset.id;
  openSheet('Program', '<div class="list"><button class="li" data-act="renameProgram" data-id="' + id + '">' + IC.edit + '<span class="grow t">Rename and notes</span></button><button class="li" data-act="dupProgram" data-id="' + id + '">' + IC.copy + '<span class="grow t">Duplicate</span></button><button class="li" data-act="exportProgramCSV" data-id="' + id + '">' + IC.download + '<span class="grow t">Export as spreadsheet (CSV)</span></button><button class="li" data-act="resetProgram" data-id="' + id + '">' + IC.timer + '<span class="grow t">Restart at week 1, day 1</span></button><button class="li" data-act="deleteProgram" data-id="' + id + '">' + IC.trash + '<span class="grow t">Delete program</span></button></div>');
};
A.renameProgram = el => { const p = progById(el.dataset.id); openSheet('Program details', '<label class="f">Name</label><input id="pg-name" value="' + esc(p.name) + '"><label class="f">Notes</label><textarea id="pg-notes">' + esc(p.notes || '') + '</textarea><button class="btn block" style="margin-top:10px" data-act="saveProgramMeta" data-id="' + p.id + '">Save</button>'); };
A.saveProgramMeta = el => { const p = progById(el.dataset.id); p.name = document.getElementById('pg-name').value.trim() || p.name; p.notes = document.getElementById('pg-notes').value; closeSheet(true); commit(); };
A.dupProgram = el => { const p = JSON.parse(JSON.stringify(progById(el.dataset.id))); p.id = uid(); p.name += ' (copy)'; p.week = 0; p.nextDay = 0; p.nextProgramId = null; p.days.forEach(d => { d.id = uid(); d.items.forEach(i => i.id = uid()); }); S.programs.push(p); closeSheet(true); commit(); toast('Duplicated'); };
A.resetProgram = el => { const p = progById(el.dataset.id); p.week = 0; p.nextDay = 0; closeSheet(true); commit(); };
A.deleteProgram = el => { const id = el.dataset.id; confirmSheet('Delete program?', 'Your logged workouts stay in your history.', 'Delete', () => { S.programs = S.programs.filter(p => p.id !== id); if (S.settings.activeProgramId === id) S.settings.activeProgramId = S.programs[0] ? S.programs[0].id : null; pop(); commit(); }, true); };
A.exportProgramCSV = async el => { const p = progById(el.dataset.id); closeSheet(true); const r = await Store.saveFile(p.name.replace(/[^\w\- ]+/g, '') + '.csv', 'text/csv', programToCSV(S, p)); if (r !== 'declined') toast('Spreadsheet exported'); };
A.csvTemplate = async () => { const body = PROGRAM_CSV_HEADER.join(',') + '\nMy Program,Push,Barbell Bench Press,3,6,10,,150,normal,,\nMy Program,Push,Cable Lateral Raise,3,12,20,1,60,myo,,\nMy Program,Pull,Lat Pulldown,3,8,12,,120,normal,A,\nMy Program,Pull,Incline Dumbbell Curl,3,10,15,,90,normal,A,\n'; await Store.saveFile('overload-program-template.csv', 'text/csv', body); };
CH.importProgramCSV = async el => {
  const f = el.files[0]; if (!f) return;
  const txt = await readFile(f);
  const { programs, errors } = programsFromCSV(S, txt);
  el.value = '';
  if (errors.length) { openSheet('Import problems', '<p>Nothing was imported. Fix these lines and try again:</p><div class="card small">' + errors.slice(0, 30).map(e => '<div>' + esc(e) + '</div>').join('') + '</div>'); return; }
  S.programs.push(...programs);
  if (!S.settings.activeProgramId && programs[0]) S.settings.activeProgramId = programs[0].id;
  commit(); toast('Imported ' + programs.length + ' program' + (programs.length === 1 ? '' : 's'));
};

/* ----- Day / template editor ----- */
function itemsCtx(v) {
  if (v.v === 'template') { const t = S.templates.find(x => x.id === v.id); return t ? { items: t.items, owner: t, program: null, key: 't:' + t.id } : null; }
  const p = progById(v.pid); const d = p && p.days.find(x => x.id === v.did);
  return d ? { items: d.items, owner: d, program: p, key: 'p:' + p.id + ':' + d.id } : null;
}
function ctxByKey(key) { const [k, a, b] = key.split(':'); return k === 't' ? itemsCtx({ v: 'template', id: a }) : itemsCtx({ v: 'day', pid: a, did: b }); }
function itemEditor(c) {
  const gym = activeGym();
  if (!c.items.length) return '<div class="empty">No exercises yet.</div>';
  return '<div class="card" data-items="' + c.key + '">' + c.items.map((it, i) => {
    const ex = getEx(S, it.exId);
    let preview = '';
    if (c.program) {
      const plan = itemPlan(c.program, it, c.program.week);
      const sug = suggest(S, ex, { lo: +it.repLo, hi: +it.repHi, rir: plan.rir, deload: plan.deload }, gym);
      preview = 'This week: ' + plan.sets + ' × ' + (sug.reps || it.repLo) + (ex.timed ? 's' : '') + (sug.w != null ? ' at ' + wTxt(sug.w) : '') + ', ' + rirTxt(plan.rir);
    }
    const ssOpts = ['', 'A', 'B', 'C', 'D', 'E', 'F'].map(L => '<option value="' + L + '"' + ((it.ss || '') === L ? ' selected' : '') + '>' + (L || 'None') + '</option>').join('');
    const types = [['normal', 'Straight sets'], ['myo', 'Myo-reps'], ['drop', 'Last set + drop'], ['failure', 'Last set to failure'], ['partial', 'Last set + partials']].map(([v, l]) => '<option value="' + v + '"' + ((it.setType || 'normal') === v ? ' selected' : '') + '>' + l + '</option>').join('');
    return '<div class="item-ed" data-i="' + i + '"><div class="row"><div class="grow"><div class="t" style="font-weight:700;cursor:pointer" data-act="itemSwap">' + (it.ss ? '<span class="ssl">' + it.ss + '</span>' : '') + esc(ex.name) + '</div>' + (preview ? '<div class="tiny muted">' + esc(preview) + '</div>' : '') + '</div><button class="icon-btn" data-act="itemMove" data-d="-1" aria-label="Move up"' + (i ? '' : ' disabled') + '>' + IC.up + '</button><button class="icon-btn" data-act="itemMove" data-d="1" aria-label="Move down"' + (i < c.items.length - 1 ? '' : ' disabled') + '>' + IC.down + '</button><button class="icon-btn" data-act="itemDel" aria-label="Remove">' + IC.trash + '</button></div>' +
      '<div class="mini" style="margin-top:6px"><div><label>Sets</label><input inputmode="numeric" data-in="item" data-f="sets" value="' + it.sets + '"></div><div><label>Reps low</label><input inputmode="numeric" data-in="item" data-f="repLo" value="' + it.repLo + '"></div><div><label>Reps high</label><input inputmode="numeric" data-in="item" data-f="repHi" value="' + it.repHi + '"></div><div><label>Rest (s)</label><input inputmode="numeric" data-in="item" data-f="rest" value="' + it.rest + '"></div></div>' +
      '<div class="mini r2" style="margin-top:6px"><div><label>RIR</label><select data-ch="item" data-f="rirMode">' + (c.program ? '<option value="meso"' + (it.rirMode !== 'fixed' ? ' selected' : '') + '>Weekly plan</option>' : '') + '<option value="fixed"' + (it.rirMode === 'fixed' || !c.program ? ' selected' : '') + '>Fixed</option></select></div><div><label>' + (it.rirMode === 'fixed' || !c.program ? 'RIR value' : 'Offset') + '</label><input inputmode="numeric" data-in="item" data-f="' + (it.rirMode === 'fixed' || !c.program ? 'rir' : 'rirOffset') + '" value="' + (it.rirMode === 'fixed' || !c.program ? it.rir : (it.rirOffset || 0)) + '"></div><div><label>Superset</label><select data-ch="item" data-f="ss">' + ssOpts + '</select></div></div>' +
      '<div class="mini r3" style="margin-top:6px"><div><label>Technique</label><select data-ch="item" data-f="setType">' + types + '</select></div></div>' +
      '<input style="margin-top:6px;min-height:38px;font-size:15px" data-in="item" data-f="notes" placeholder="Notes shown during the workout" value="' + esc(it.notes || '') + '"></div>';
  }).join('') + '</div>';
}
function dayView(v) {
  const c = itemsCtx(v);
  if (!c) return header('Workout') + '<div class="empty">Not found.</div>';
  const isT = v.v === 'template';
  let h = header(c.owner.name, { right: '<button class="icon-btn" data-act="renameDay" aria-label="Rename">' + IC.edit + '</button>' });
  h += itemEditor(c);
  h += '<button class="btn ghost block" data-act="itemAdd" data-k="' + c.key + '">' + IC.plus + ' Add exercise</button>';
  h += '<div class="stack" style="margin-top:14px">';
  if (isT) h += '<button class="btn block" data-act="startTemplate" data-id="' + c.owner.id + '">' + IC.play + ' Start this workout</button>';
  else h += '<button class="btn block" data-act="startDay" data-p="' + c.program.id + '" data-d="' + c.owner.id + '">' + IC.play + ' Start this day</button>';
  h += '<button class="btn danger block" data-act="deleteDay">' + (isT ? 'Delete workout' : 'Delete day') + '</button></div>';
  return h;
}
VIEWS.day = dayView;
VIEWS.template = dayView;
function itemFrom(el) { const box = el.closest('[data-items]'); const c = ctxByKey(box.dataset.items); const i = +el.closest('[data-i]').dataset.i; return { c, i, it: c.items[i] }; }
IN.item = el => {
  const { it } = itemFrom(el); const f = el.dataset.f;
  if (f === 'notes') it.notes = el.value;
  else { const v = parseFloat(el.value); if (isNaN(v)) return; it[f] = f === 'rirOffset' ? clamp(Math.round(v), -3, 3) : f === 'rir' ? clamp(v, 0, 5) : Math.max(f === 'rest' ? 0 : 1, Math.round(v)); }
  commit(true);
};
CH.item = el => { const { it } = itemFrom(el); const f = el.dataset.f; it[f] = f === 'ss' ? (el.value || null) : el.value; commit(); };
A.itemMove = el => { const { c, i } = itemFrom(el); const j = i + +el.dataset.d; [c.items[i], c.items[j]] = [c.items[j], c.items[i]]; commit(); };
A.itemDel = el => { const { c, i } = itemFrom(el); c.items.splice(i, 1); commit(); };
A.itemSwap = el => { const { it } = itemFrom(el); openPicker({ mode: 'swap', exId: it.exId, gymId: S.settings.activeGymId }, ex => { it.exId = ex.id; if (ex.timed) { it.repLo = 20; it.repHi = 45; } commit(); }); };
A.itemAdd = el => {
  const c = ctxByKey(el.dataset.k);
  openPicker({ mode: 'add', gymId: S.settings.activeGymId }, ex => {
    c.items.push({ id: uid(), exId: ex.id, sets: 3, repLo: ex.timed ? 20 : 8, repHi: ex.timed ? 45 : 12, rirMode: c.program ? 'meso' : 'fixed', rir: 2, rirOffset: 0, rest: S.settings.defaultRest, setType: 'normal', ss: null, notes: '' });
    commit();
  });
};
A.renameDay = () => { const c = itemsCtx(top()); openSheet('Rename', '<input id="dname" autofocus value="' + esc(c.owner.name) + '"><button class="btn block" style="margin-top:10px" data-act="saveDayName">Save</button>'); };
A.saveDayName = () => { const c = itemsCtx(top()); c.owner.name = document.getElementById('dname').value.trim() || c.owner.name; closeSheet(true); commit(); };
A.deleteDay = () => {
  const v = top();
  confirmSheet('Delete?', 'This cannot be undone.', 'Delete', () => {
    if (v.v === 'template') S.templates = S.templates.filter(t => t.id !== v.id);
    else { const p = progById(v.pid); p.days = p.days.filter(d => d.id !== v.did); p.nextDay = p.days.length ? p.nextDay % p.days.length : 0; }
    pop(); commit();
  }, true);
};

/* ----- Program generator ----- */
const GEN_OPTS = {
  goal: [['strength', 'Strength', 'Get stronger on the big lifts'], ['hypertrophy', 'Muscle growth', 'Maximize size'], ['both', 'Both', 'Strength and size together']],
  experience: [['beginner', 'Beginner', 'Under a year of consistent lifting'], ['intermediate', 'Intermediate', '1 to 3 years'], ['advanced', 'Advanced', '3+ years, close to your limits']]
};
function genForm() {
  const g = ui.gen;
  const opt = (k, arr) => arr.map(([v, l, d]) => '<button class="opt' + (g[k] === v ? ' on' : '') + '" data-act="genSet" data-k="' + k + '" data-v="' + v + '"><b>' + l + '</b><span>' + d + '</span></button>').join('');
  let h = '<label class="f">Goal</label>' + opt('goal', GEN_OPTS.goal);
  h += '<label class="f">Experience</label>' + opt('experience', GEN_OPTS.experience);
  h += '<label class="f">Days per week</label><div class="chips">' + [2, 3, 4, 5, 6].map(d => '<button class="chip' + (g.days === d ? ' on' : '') + '" data-act="genSet" data-k="days" data-v="' + d + '">' + d + '</button>').join('') + '</div>';
  h += '<label class="f">Time per session</label><div class="chips">' + [30, 45, 60, 75, 90].map(m => '<button class="chip' + (g.minutes === m ? ' on' : '') + '" data-act="genSet" data-k="minutes" data-v="' + m + '">' + m + ' min</button>').join('') + '</div>';
  h += '<label class="f">Muscles to emphasize (optional)</label><div class="chips">' + Object.keys(EMPHASIS).map(k => '<button class="chip' + (g.emphasis.includes(k) ? ' on' : '') + '" data-act="genEmph" data-k="' + k + '">' + k[0].toUpperCase() + k.slice(1) + '</button>').join('') + '</div>';
  h += '<label class="f">Gym profile</label><div class="chips">' + S.gyms.map(x => '<button class="chip' + (g.gymId === x.id ? ' on' : '') + '" data-act="genSet" data-k="gymId" data-v="' + x.id + '">' + esc(x.name) + '</button>').join('') + '</div>';
  return h;
}
VIEWS.gen = () => {
  if (!ui.gen) ui.gen = { goal: 'hypertrophy', experience: 'intermediate', days: 4, minutes: 60, emphasis: [], gymId: S.settings.activeGymId };
  return header('Build my program', { sub: 'Answer a few questions. You can edit everything afterwards.' }) + genForm() + '<button class="btn block" style="margin-top:18px" data-act="genGo">Generate program</button>';
};
A.genSet = el => { const k = el.dataset.k; ui.gen[k] = ['days', 'minutes'].includes(k) ? +el.dataset.v : el.dataset.v; render(); };
A.genEmph = el => { const e = ui.gen.emphasis, k = el.dataset.k; const i = e.indexOf(k); if (i >= 0) e.splice(i, 1); else e.push(k); render(); };
A.genGo = () => {
  const gym = gymById(ui.gen.gymId);
  const p = generateProgram(S, ui.gen, gym);
  S.programs.push(p);
  S.settings.activeProgramId = p.id;
  S.settings.activeGymId = gym.id;
  if (!S.settings.onboarded) { S.settings.onboarded = true; ui.ob = null; }
  ui.tab = 'programs'; ui.stacks.programs = [{ v: 'programs' }, { v: 'program', id: p.id }];
  commit(); window.scrollTo(0, 0);
  toast('Program ready. It is now your active program.');
};

/* ================= Exercise picker ================= */
function openPicker(opts, cb) {
  ui.pick = { opts, cb, q: '', m: '', avail: true };
  openSheet(opts.mode === 'swap' ? 'Swap exercise' : 'Add exercise', '<div class="search">' + IC.search + '<input id="pick-q" placeholder="Search ' + allExercises(S).length + ' exercises" data-in="pickQ" autocomplete="off"></div><div class="chips" style="margin:10px 0" id="pick-m">' + pickChips() + '</div><label class="row small" style="gap:8px;margin-bottom:6px"><input type="checkbox" style="width:20px;min-height:20px" data-ch="pickAvail" checked> Only show what ' + esc(gymById(opts.gymId).name) + ' has</label><div id="pick-list">' + pickList() + '</div><button class="btn ghost block" style="margin-top:10px" data-act="newCustomEx">' + IC.plus + ' Create custom exercise</button>');
}
function pickChips() { return '<button class="chip' + (!ui.pick.m ? ' on' : '') + '" data-act="pickM" data-m="">All</button>' + Object.entries(MUSCLES).map(([k, l]) => '<button class="chip' + (ui.pick.m === k ? ' on' : '') + '" data-act="pickM" data-m="' + k + '">' + l + '</button>').join(''); }
function exRow(ex, act) { return '<button class="li" data-act="' + act + '" data-id="' + ex.id + '"><div class="grow"><div class="t">' + esc(ex.name) + (ex.custom ? ' <span class="badge">custom</span>' : '') + '</div><div class="s">' + esc(MUSCLES[ex.primary] || '') + ' · ' + esc(ex.equip.filter(e => e !== 'bw' || ex.equip.length === 1).map(e => EQUIPMENT[e]).join(', ')) + '</div></div></button>'; }
function pickList() {
  const { opts, q, m, avail } = ui.pick;
  const gym = gymById(opts.gymId);
  const ql = q.trim().toLowerCase();
  let h = '';
  if (opts.mode === 'swap' && !ql && !m) {
    const sw = swapSuggestions(S, opts.exId, gym).filter(e => !avail || available(e, gym));
    if (sw.length) h += '<div class="small muted" style="margin:6px 2px">Suggested swaps: same movement and muscles</div><div class="list">' + sw.map(e => exRow(e, 'pickEx')).join('') + '</div><div class="small muted" style="margin:6px 2px">All exercises</div>';
  }
  const list = allExercises(S).filter(e => (!m || e.primary === m || e.secondary.includes(m)) && (!ql || e.name.toLowerCase().includes(ql) || (MUSCLES[e.primary] || '').toLowerCase().includes(ql)) && (!avail || available(e, gym))).sort((a, b) => (ql ? (b.name.toLowerCase().startsWith(ql) - a.name.toLowerCase().startsWith(ql)) : 0) || (m ? (b.primary === m) - (a.primary === m) : 0) || a.name.localeCompare(b.name));
  h += list.length ? '<div class="list">' + list.slice(0, 120).map(e => exRow(e, 'pickEx')).join('') + '</div>' : '<div class="empty small">No matches. Try another search or create a custom exercise.</div>';
  return h;
}
IN.pickQ = el => { ui.pick.q = el.value; document.getElementById('pick-list').innerHTML = pickList(); };
A.pickM = el => { ui.pick.m = el.dataset.m; document.getElementById('pick-m').innerHTML = pickChips(); document.getElementById('pick-list').innerHTML = pickList(); };
CH.pickAvail = el => { ui.pick.avail = el.checked; document.getElementById('pick-list').innerHTML = pickList(); };
A.pickEx = el => { const ex = getEx(S, el.dataset.id); const cb = ui.pick.cb; closeSheet(true); cb(ex); };

/* ----- Custom exercises ----- */
function customForm(e) {
  e = e || { name: '', primary: 'chest', secondary: [], equip: ['db'], pattern: 'hpush', uni: false, timed: false, assisted: false, setup: '', cues: [] };
  ui.cx = JSON.parse(JSON.stringify(e));
  const opts = (obj, sel) => Object.entries(obj).map(([k, v]) => '<option value="' + k + '"' + (k === sel ? ' selected' : '') + '>' + v + '</option>').join('');
  return '<label class="f">Name</label><input id="cx-name" value="' + esc(e.name) + '" autofocus><div class="grid2"><div><label class="f">Primary muscle</label><select id="cx-primary">' + opts(MUSCLES, e.primary) + '</select></div><div><label class="f">Movement</label><select id="cx-pattern">' + opts(PATTERNS, e.pattern) + '</select></div></div><label class="f">Loaded with</label><select id="cx-load">' + opts(EQUIPMENT, e.equip[0]) + '</select><label class="f">Secondary muscles</label><div class="chips" id="cx-sec">' + Object.entries(MUSCLES).map(([k, l]) => '<button class="chip' + (e.secondary.includes(k) ? ' on' : '') + '" data-act="cxSec" data-k="' + k + '">' + l + '</button>').join('') + '</div><label class="f">Also needs</label><div class="chips" id="cx-eq">' + ['bench', 'rack', 'pullup', 'dip'].map(k => '<button class="chip' + (e.equip.slice(1).includes(k) ? ' on' : '') + '" data-act="cxEq" data-k="' + k + '">' + EQUIPMENT[k] + '</button>').join('') + '</div><div class="list" style="margin-top:12px"><label class="li"><span class="grow t">Track left and right separately</span><input type="checkbox" id="cx-uni" style="width:22px;min-height:22px"' + (e.uni ? ' checked' : '') + '></label><label class="li"><span class="grow t">Timed (seconds instead of reps)</span><input type="checkbox" id="cx-timed" style="width:22px;min-height:22px"' + (e.timed ? ' checked' : '') + '></label><label class="li"><span class="grow t">Assisted (more weight is easier)</span><input type="checkbox" id="cx-assist" style="width:22px;min-height:22px"' + (e.assisted ? ' checked' : '') + '></label></div><label class="f">Setup</label><textarea id="cx-setup">' + esc(e.setup) + '</textarea><label class="f">Cues (one per line)</label><textarea id="cx-cues">' + esc(e.cues.join('\n')) + '</textarea><button class="btn block" style="margin-top:12px" data-act="saveCustomEx">Save exercise</button>';
}
A.cxSec = el => { const k = el.dataset.k, a = ui.cx.secondary; const i = a.indexOf(k); i >= 0 ? a.splice(i, 1) : a.push(k); el.classList.toggle('on'); };
A.cxEq = el => { const k = el.dataset.k, a = ui.cx.equip; const i = a.indexOf(k, 1); i >= 1 ? a.splice(i, 1) : a.push(k); el.classList.toggle('on'); };
A.newCustomEx = () => { ui.cxReturn = ui.pick; openSheet('Custom exercise', customForm()); };
A.editCustomEx = el => { ui.cxReturn = null; openSheet('Edit exercise', customForm(S.customExercises.find(e => e.id === el.dataset.id))); };
A.saveCustomEx = () => {
  const name = document.getElementById('cx-name').value.trim();
  if (!name) { toast('Give it a name'); return; }
  if (allExercises(S).some(e => e.name.toLowerCase() === name.toLowerCase() && e.id !== ui.cx.id)) { toast('An exercise with that name already exists'); return; }
  const load = document.getElementById('cx-load').value;
  const e = Object.assign(ui.cx, {
    name, primary: document.getElementById('cx-primary').value, pattern: document.getElementById('cx-pattern').value,
    equip: [load].concat(ui.cx.equip.slice(1).filter(x => x !== load)), load,
    uni: document.getElementById('cx-uni').checked, timed: document.getElementById('cx-timed').checked, assisted: document.getElementById('cx-assist').checked,
    setup: document.getElementById('cx-setup').value.trim(), cues: document.getElementById('cx-cues').value.split('\n').map(s => s.trim()).filter(Boolean), custom: true
  });
  e.secondary = e.secondary.filter(m => m !== e.primary);
  if (!e.id) { e.id = 'c_' + uid(); S.customExercises.push(e); }
  const ret = ui.cxReturn;
  closeSheet(true);
  commit();
  if (ret && ret.cb) ret.cb(getEx(S, e.id)); else toast('Saved');
};

/* ================= Progress ================= */
VIEWS.progress = () => {
  let h = header('Progress', { back: false });
  h += seg([['history', 'History'], ['exercises', 'Exercises'], ['records', 'Records'], ['muscles', 'Muscles']], ui.progSeg, 'progSeg');
  if (ui.progSeg === 'history') h += historyList();
  else if (ui.progSeg === 'exercises') h += exerciseLib();
  else if (ui.progSeg === 'records') h += recordsView();
  else h += musclesView();
  return h;
};
A.progSeg = el => { ui.progSeg = el.dataset.v; render(); };
function historyList() {
  const ws = S.workouts.slice().sort((a, b) => b.start - a.start);
  if (!ws.length) return '<div class="empty">No workouts logged yet.</div>';
  let h = '', lastM = '';
  for (const w of ws) {
    const d = new Date(w.start); const m = MON[d.getMonth()] + ' ' + d.getFullYear();
    if (m !== lastM) { if (lastM) h += '</div>'; h += '<h2>' + m + '</h2><div class="list">'; lastM = m; }
    const st = workoutStats(w);
    h += '<button class="li" data-act="push" data-v="wdetail" data-id="' + w.id + '"><div class="grow"><div class="t">' + esc(w.name) + (w.prs && w.prs.length ? ' <span class="badge yellow">' + w.prs.length + ' PR</span>' : '') + '</div><div class="s">' + fmtDate(w.start, true) + ' · ' + fmtDurShort(st.dur) + ' · ' + st.sets + ' sets · ' + fmtBig(toUnit(st.vol, unit())) + ' ' + unit() + '</div></div><span class="chev">' + IC.chev + '</span></button>';
  }
  return h + '</div>';
}
function exerciseLib() {
  const idx = buildIndex(S);
  const ql = ui.lib.q.toLowerCase(), m = ui.lib.m;
  let h = '<div class="search" style="margin-top:12px">' + IC.search + '<input placeholder="Search exercises" data-in="libQ" value="' + esc(ui.lib.q) + '" id="lib-q"></div>';
  h += '<div class="chips scroll" style="margin:10px 0">' + '<button class="chip' + (!m ? ' on' : '') + '" data-act="libM" data-m="">All</button>' + Object.entries(MUSCLES).map(([k, l]) => '<button class="chip' + (m === k ? ' on' : '') + '" data-act="libM" data-m="' + k + '">' + l + '</button>').join('') + '</div>';
  h += '<div id="lib-list">' + libList(idx, ql, m) + '</div>';
  h += '<button class="btn ghost block" data-act="newCustomExLib">' + IC.plus + ' Create custom exercise</button>';
  return h;
}
function libList(idx, ql, m) {
  const list = allExercises(S).filter(e => (!m || e.primary === m) && (!ql || e.name.toLowerCase().includes(ql)));
  list.sort((a, b) => ((idx.sessions[b.id] || []).length - (idx.sessions[a.id] || []).length) || a.name.localeCompare(b.name));
  return '<div class="list">' + list.map(e => { const ss = idx.sessions[e.id] || []; const last = ss.filter(s => s.bestE > 0).pop(); return '<button class="li" data-act="push" data-v="exercise" data-id="' + e.id + '"><div class="grow"><div class="t">' + esc(e.name) + (e.custom ? ' <span class="badge">custom</span>' : '') + '</div><div class="s">' + esc(MUSCLES[e.primary]) + (ss.length ? ' · ' + ss.length + ' sessions' + (last ? ' · e1RM ' + eTxt(last.bestE) : '') : '') + '</div></div><span class="chev">' + IC.chev + '</span></button>'; }).join('') + '</div>';
}
IN.libQ = el => { ui.lib.q = el.value; document.getElementById('lib-list').innerHTML = libList(buildIndex(S), el.value.toLowerCase(), ui.lib.m); };
A.libM = el => { ui.lib.m = el.dataset.m; render(); };
A.newCustomExLib = () => { ui.cxReturn = null; openSheet('Custom exercise', customForm()); };
function recordsView() {
  const idx = buildIndex(S);
  const ids = Object.keys(idx.sessions).filter(id => !getEx(S, id).timed);
  if (!ids.length) return '<div class="empty">Records appear once you have logged a few workouts.</div>';
  let h = '<h2>Personal records</h2><div class="list">';
  const rows = ids.map(id => { const ss = idx.sessions[id]; const ex = getEx(S, id); return { id, ex, e: Math.max(...ss.map(s => s.bestE || 0)), w: ex.assisted ? null : Math.max(...ss.map(s => s.topRaw || 0)), v: Math.max(...ss.map(s => s.vol || 0)), n: ss.length }; }).sort((a, b) => b.n - a.n);
  h += rows.map(r => '<button class="li" data-act="push" data-v="exercise" data-id="' + r.id + '"><div class="grow"><div class="t">' + esc(r.ex.name) + '</div><div class="s">Best e1RM ' + wTxt(r.e) + (r.w ? ' · heaviest ' + wTxt(r.w) : '') + ' · best volume ' + fmtBig(toUnit(r.v, unit())) + '</div></div><span class="chev">' + IC.chev + '</span></button>').join('') + '</div>';
  const feed = S.workouts.filter(w => w.prs && w.prs.length).sort((a, b) => b.start - a.start).flatMap(w => w.prs.map(p => [p, w])).slice(0, 25);
  if (feed.length) h += '<h2>Record timeline</h2><div class="card">' + feed.map(([p, w]) => prLine(p, w)).join('') + '</div>';
  return h;
}
function musclesView() {
  const ws = weekStart(Date.now());
  let vol, label;
  if (ui.muscleSeg === 'this') { vol = muscleVolume(S, ws, ws + 7 * DAY_MS); label = 'This week so far'; }
  else if (ui.muscleSeg === 'last') { vol = muscleVolume(S, ws - 7 * DAY_MS, ws); label = 'Last week'; }
  else { vol = muscleVolume(S, ws - 28 * DAY_MS, ws); Object.keys(vol).forEach(k => vol[k] /= 4); label = 'Average of the last 4 full weeks'; }
  return '<div style="margin-top:12px">' + seg([['this', 'This week'], ['last', 'Last week'], ['avg', '4-week avg']], ui.muscleSeg, 'muscleSeg') + '</div><div class="card"><div class="small muted" style="margin-bottom:6px">' + label + '</div>' + muscleBars(vol) + '</div>';
}
A.muscleSeg = el => { ui.muscleSeg = el.dataset.v; render(); };

/* ----- Exercise detail ----- */
VIEWS.exercise = v => {
  const ex = getEx(S, v.id);
  const idx = buildIndex(S);
  const ss = idx.sessions[ex.id] || [];
  const pinned = S.settings.pinned.includes(ex.id);
  let h = header(ex.name, { right: '<button class="icon-btn" data-act="pinLift" data-id="' + ex.id + '" aria-label="' + (pinned ? 'Unpin from dashboard' : 'Pin to dashboard') + '" style="' + (pinned ? 'color:var(--red)' : '') + '">' + IC.pin + '</button>' });
  h += '<div class="row wrap" style="gap:6px"><span class="badge red">' + esc(MUSCLES[ex.primary]) + '</span>' + ex.secondary.map(m => '<span class="badge">' + esc(MUSCLES[m]) + '</span>').join('') + '<span class="badge blue">' + esc(PATTERNS[ex.pattern] || '') + '</span>' + ex.equip.filter(e => e !== 'bw' || ex.equip.length === 1).map(e => '<span class="badge">' + esc(EQUIPMENT[e]) + '</span>').join('') + (ex.uni ? '<span class="badge">left/right</span>' : '') + '</div>';
  if (S.exNotes[ex.id]) h += '<div class="wex-note" style="margin:10px 0">' + esc(S.exNotes[ex.id]) + '</div>';
  if (ex.setup || ex.cues.length) h += '<div class="card"><h3>Setup</h3><p class="small" style="margin:6px 0 10px">' + esc(ex.setup) + '</p><h3>Technique</h3><ul class="small" style="margin:6px 0 0;padding-left:20px">' + ex.cues.map(c => '<li>' + esc(c) + '</li>').join('') + '</ul></div>';
  if (ex.custom) h += '<div class="row"><button class="btn ghost sm grow" data-act="editCustomEx" data-id="' + ex.id + '">' + IC.edit + ' Edit</button><button class="btn danger sm grow" data-act="deleteCustomEx" data-id="' + ex.id + '">' + IC.trash + ' Delete</button></div>';
  if (!ss.length) return h + '<div class="empty">No history for this exercise yet.</div>';
  const es = ss.filter(s => s.bestE > 0);
  const r = idx.rate[ex.id] || {}, k = idx.k[ex.id] || { k: DEFAULT_K, n: 0 };
  if (!ex.timed && es.length) {
    h += '<div class="grid3" style="margin-top:12px"><div class="stat"><div class="v">' + dispW(es[es.length - 1].bestE) + '</div><div class="l">e1RM (' + unit() + ')</div></div><div class="stat"><div class="v">' + (r.n >= 3 ? (r.pctWeek >= 0 ? '+' : '') + trimNum(r.pctWeek, 1) + '%' : '–') + '</div><div class="l">per week</div></div><div class="stat"><div class="v">' + ss.length + '</div><div class="l">sessions</div></div></div>';
    if (r.plateau) h += '<div class="card small" style="border-color:var(--red)"><b>Plateau detected.</b> Your estimated max has not improved over the last 3 sessions. Options: take a deload, swap to a similar exercise for a block, or change the rep range.</div>';
    h += '<h2>Estimated 1RM</h2><div class="card">' + lineChart(es.map(s => ({ x: s.date, y: toUnit(s.bestE, unit()) })), { label: 'Estimated 1RM over time', yFmt: v => trimNum(v, 0) }) + '<div class="tiny muted">Estimated from your best set each session, adjusted for reps in reserve.</div></div>';
    h += '<div class="card small"><b>Strength/endurance profile:</b> k = ' + trimNum(k.k, 1) + (k.n ? ' (learned from ' + k.n + ' comparisons)' : ' (default, learns once you train this lift at different rep counts)') + '. ' + (k.k > DEFAULT_K + 1.5 ? 'You get more reps than average at a given percent of your max.' : k.k < DEFAULT_K - 1.5 ? 'You get fewer reps than average at a given percent of your max.' : 'Close to average.') + '</div>';
    const rm = repMaxes(S, ex.id);
    const keys = Object.keys(rm).map(Number).sort((a, b) => a - b).slice(0, 10);
    if (keys.length) h += '<h2>Rep records</h2><div class="card"><table class="tbl"><tr><th>Reps</th><th style="text-align:right">Best weight</th><th style="text-align:right">Date</th></tr>' + keys.map(n => '<tr><td>' + n + (n === 1 ? ' rep' : ' reps') + '</td><td class="n">' + wTxt(rm[n].w) + '</td><td class="n" style="font-size:14px">' + fmtDate(rm[n].date) + '</td></tr>').join('') + '</table></div>';
  }
  h += '<h2>Volume per session</h2><div class="card">' + lineChart(ss.map(s => ({ x: s.date, y: ex.timed ? s.bestSec : toUnit(s.vol, unit()) })), { area: true, label: 'Volume per session', yFmt: ex.timed ? (v => trimNum(v, 0) + 's') : fmtBig }) + '</div>';
  h += '<h2>History</h2><div class="list">' + ss.slice().reverse().slice(0, 40).map(s => '<button class="li" data-act="pushTabWorkout" data-id="' + s.wid + '"><div class="grow"><div class="t">' + fmtDate(s.date, true) + '</div><div class="s num" style="font-size:16px">' + s.wex.sets.filter(isWork).map(x => esc(perfTxt(x, ex))).join(', ') + '</div></div></button>').join('') + '</div>';
  return h;
};
A.pushTabWorkout = el => push({ v: 'wdetail', id: el.dataset.id });
A.pinLift = el => { const id = el.dataset.id, a = S.settings.pinned; const i = a.indexOf(id); if (i >= 0) a.splice(i, 1); else a.push(id); commit(); toast(i >= 0 ? 'Unpinned' : 'Pinned to your dashboard'); };
A.deleteCustomEx = el => {
  const id = el.dataset.id;
  const used = S.workouts.some(w => w.exercises.some(x => x.exId === id)) || S.programs.some(p => p.days.some(d => d.items.some(i => i.exId === id)));
  confirmSheet('Delete custom exercise?', used ? 'It is used in your history or programs, which will show it as an unknown exercise.' : 'This cannot be undone.', 'Delete', () => { S.customExercises = S.customExercises.filter(e => e.id !== id); pop(); commit(); }, true);
};

/* ================= Body ================= */
const MEASURES = { waist: 'Waist', chest: 'Chest', hips: 'Hips', arms: 'Arms', thighs: 'Thighs', calves: 'Calves', neck: 'Neck', shoulders: 'Shoulders', bf: 'Body fat %' };
VIEWS.body = () => {
  let h = header('Body', { back: false, right: '<button class="btn sm" data-act="logBody">' + IC.plus + ' Log</button>' });
  h += seg([['weight', 'Weight'], ['measure', 'Measurements'], ['photos', 'Photos']], ui.bodySeg, 'bodySeg');
  if (ui.bodySeg === 'weight') {
    const { pts, avg } = bwSeries(0);
    if (!pts.length) return h + '<div class="empty">Log your weight to see your trend. Weighing at the same time each day gives the cleanest average.</div>';
    const last = avg[avg.length - 1];
    const ago = avg.filter(p => p.x <= last.x - 28 * DAY_MS).pop();
    h += '<div class="grid3" style="margin-top:12px"><div class="stat"><div class="v">' + trimNum(pts[pts.length - 1].y, 1) + '</div><div class="l">latest (' + unit() + ')</div></div><div class="stat"><div class="v">' + trimNum(last.y, 1) + '</div><div class="l">7-day average</div></div><div class="stat"><div class="v">' + (ago ? (last.y - ago.y >= 0 ? '+' : '') + trimNum(last.y - ago.y, 1) : '–') + '</div><div class="l">vs 4 weeks ago</div></div></div>';
    h += '<div class="card">' + lineChart(pts, { dotsOnly: true, second: avg, label: 'Bodyweight', yFmt: v => trimNum(v, 1) }) + '<div class="tiny muted">Dots: daily weigh-ins. Dashed line: 7-day average.</div></div>';
    h += bodyList(b => b.weight > 0, b => trimNum(toUnit(b.weight, unit()), 1) + ' ' + unit() + (b.bf ? ' · ' + b.bf + '% fat' : ''));
  } else if (ui.bodySeg === 'measure') {
    h += '<div class="chips scroll" style="margin:12px 0">' + Object.entries(MEASURES).map(([k, l]) => '<button class="chip' + (ui.measure === k ? ' on' : '') + '" data-act="measureSel" data-k="' + k + '">' + l + '</button>').join('') + '</div>';
    const k = ui.measure;
    const pts = S.body.filter(b => b[k] > 0).map(b => ({ x: dateTs(b.date), y: k === 'bf' ? b[k] : toM(b[k]) })).sort((a, b) => a.x - b.x);
    h += '<div class="card">' + (pts.length ? lineChart(pts, { label: MEASURES[k], yFmt: v => trimNum(v, 1) }) : '<div class="empty small">No ' + MEASURES[k].toLowerCase() + ' entries yet.</div>') + '</div>';
    h += bodyList(b => Object.keys(MEASURES).some(m => b[m] > 0), b => Object.keys(MEASURES).filter(m => b[m] > 0).map(m => MEASURES[m].replace(' %', '') + ' ' + (m === 'bf' ? b[m] + '%' : trimNum(toM(b[m]), 1))).join(' · '));
  } else {
    h += '<div class="row wrap" style="margin:12px 0"><label class="btn grow" style="cursor:pointer">' + IC.camera + ' Add photo<input type="file" accept="image/*" data-ch="addPhoto" hidden></label><button class="btn ghost grow" data-act="comparePhotos"' + (ui.photoSel.length === 2 ? '' : ' disabled') + '>Compare (' + ui.photoSel.length + '/2)</button></div>';
    const ps = S.photos.slice().sort((a, b) => b.date.localeCompare(a.date));
    h += ps.length ? '<p class="tiny muted">Tap a photo to view it, then choose Select to compare two.</p><div class="photos">' + ps.map(p => '<button data-act="viewPhoto" data-id="' + p.id + '" class="' + (ui.photoSel.includes(p.id) ? 'sel' : '') + '"><img data-photo="' + p.id + '" alt="Progress photo ' + esc(p.date) + '"><span class="cap">' + fmtDate(dateTs(p.date)) + ' · ' + esc(p.pose) + '</span></button>').join('') + '</div><p class="tiny muted">Photos stay on this device and are not included in JSON backups.</p>' : '<div class="empty">No progress photos yet. Same light, same poses, every few weeks works best.</div>';
  }
  return h;
};
function bodyList(filter, txt) {
  const rows = S.body.filter(filter).sort((a, b) => b.date.localeCompare(a.date)).slice(0, 60);
  if (!rows.length) return '';
  return '<h2>Entries</h2><div class="list">' + rows.map(b => '<button class="li" data-act="logBody" data-id="' + b.id + '"><div class="grow"><div class="t">' + fmtDate(dateTs(b.date), true) + '</div><div class="s">' + esc(txt(b)) + '</div></div>' + IC.edit + '</button>').join('') + '</div>';
}
A.bodySeg = el => { ui.bodySeg = el.dataset.v; render(); };
A.measureSel = el => { ui.measure = el.dataset.k; render(); };
A.logBody = el => {
  const b = el && el.dataset && el.dataset.id ? S.body.find(x => x.id === el.dataset.id) : (S.body.find(x => x.date === todayStr()) || { date: todayStr() });
  ui.bodyEdit = b.id || null;
  const f = (k, l, v) => '<div><label class="f">' + l + '</label><input inputmode="decimal" id="b-' + k + '" value="' + (v ? esc(v) : '') + '"></div>';
  openSheet(b.id ? 'Edit entry' : 'Log body metrics', '<label class="f">Date</label><input type="date" id="b-date" value="' + b.date + '"><div class="grid2">' + f('weight', 'Weight (' + unit() + ')', b.weight ? trimNum(toUnit(b.weight, unit()), 2) : '') + f('bf', 'Body fat %', b.bf) + '</div><details style="margin-top:10px"><summary class="small" style="cursor:pointer;min-height:32px">Measurements (' + mUnit() + ')</summary><div class="grid2">' + Object.keys(MEASURES).filter(k => k !== 'bf').map(k => f(k, MEASURES[k], b[k] ? trimNum(toM(b[k]), 1) : '')).join('') + '</div></details><label class="f">Note</label><input id="b-note" value="' + esc(b.note || '') + '"><div class="row" style="margin-top:12px">' + (b.id ? '<button class="btn danger" data-act="delBody">Delete</button>' : '') + '<button class="btn grow" data-act="saveBody">Save</button></div>');
};
A.saveBody = () => {
  const date = document.getElementById('b-date').value || todayStr();
  let b = ui.bodyEdit ? S.body.find(x => x.id === ui.bodyEdit) : S.body.find(x => x.date === date);
  if (!b) { b = { id: uid(), date }; S.body.push(b); }
  b.date = date;
  const num = id => { const v = parseFloat((document.getElementById('b-' + id).value || '').replace(',', '.')); return isNaN(v) ? null : v; };
  const w = num('weight'); b.weight = w != null ? fromUnit(w, unit()) : null;
  b.bf = num('bf');
  for (const k of Object.keys(MEASURES)) if (k !== 'bf') { const v = num(k); b[k] = v != null ? fromM(v) : null; }
  b.note = document.getElementById('b-note').value.trim();
  if (!b.weight && !b.bf && !Object.keys(MEASURES).some(k => b[k])) S.body = S.body.filter(x => x !== b);
  closeSheet(true); commit(); toast('Saved');
};
A.delBody = () => { S.body = S.body.filter(x => x.id !== ui.bodyEdit); closeSheet(true); commit(); };
CH.addPhoto = async el => {
  const f = el.files[0]; el.value = '';
  if (!f) return;
  try {
    const blob = await resizeImage(f);
    const id = uid();
    await Store.putPhoto(id, blob);
    const p = { id, date: todayStr(), pose: 'front', note: '' };
    S.photos.push(p); commit();
    ui.photoEdit = id;
    openPhotoSheet(p);
  } catch (e) { toast('Could not read that image'); }
};
function openPhotoSheet(p) {
  openSheet('Progress photo', '<img data-photo="' + p.id + '" style="width:100%;border-radius:12px;display:block" alt="Progress photo"><div class="grid2"><div><label class="f">Date</label><input type="date" id="ph-date" value="' + p.date + '"></div><div><label class="f">Pose</label><select id="ph-pose">' + ['front', 'side', 'back', 'other'].map(x => '<option' + (p.pose === x ? ' selected' : '') + '>' + x + '</option>').join('') + '</select></div></div><div class="row" style="margin-top:12px"><button class="btn danger" data-act="delPhoto">Delete</button><button class="btn ghost" data-act="selPhoto">' + (ui.photoSel.includes(p.id) ? 'Unselect' : 'Select to compare') + '</button><button class="btn grow" data-act="savePhoto">Save</button></div>');
  hydrate();
}
A.viewPhoto = el => { const p = S.photos.find(x => x.id === el.dataset.id); ui.photoEdit = p.id; openPhotoSheet(p); };
A.savePhoto = () => { const p = S.photos.find(x => x.id === ui.photoEdit); p.date = document.getElementById('ph-date').value || p.date; p.pose = document.getElementById('ph-pose').value; closeSheet(true); commit(); };
A.selPhoto = () => { const id = ui.photoEdit, a = ui.photoSel; const i = a.indexOf(id); if (i >= 0) a.splice(i, 1); else { a.push(id); if (a.length > 2) a.shift(); } closeSheet(true); render(); };
A.delPhoto = () => confirmSheet('Delete photo?', 'This cannot be undone.', 'Delete', async () => { const id = ui.photoEdit; await Store.delPhoto(id); S.photos = S.photos.filter(p => p.id !== id); ui.photoSel = ui.photoSel.filter(x => x !== id); commit(); }, true);
A.comparePhotos = () => {
  const ps = ui.photoSel.map(id => S.photos.find(p => p.id === id)).filter(Boolean).sort((a, b) => a.date.localeCompare(b.date));
  if (ps.length !== 2) return;
  const days = Math.round((dateTs(ps[1].date) - dateTs(ps[0].date)) / DAY_MS);
  openSheet('Compare', '<div class="compare">' + ps.map(p => '<div><img data-photo="' + p.id + '" alt="Photo ' + esc(p.date) + '"><div class="small muted" style="margin-top:4px">' + fmtDate(dateTs(p.date)) + '</div></div>').join('') + '</div><p class="small muted">' + days + ' days apart.</p>');
  hydrate();
};

/* ================= Settings ================= */
VIEWS.settings = () => {
  let h = header('Settings');
  h += '<h2>Units</h2>' + seg([['kg', 'Kilograms'], ['lb', 'Pounds']], unit(), 'setUnit');
  h += '<h2>Training</h2><div class="list"><div class="li"><div class="grow"><div class="t">Default rest timer</div><div class="s">Used when an exercise has no rest set</div></div><select data-ch="settingNum" data-k="defaultRest" style="width:110px">' + [60, 90, 120, 150, 180, 240].map(s => '<option value="' + s + '"' + (S.settings.defaultRest === s ? ' selected' : '') + '>' + fmtDur(s) + '</option>').join('') + '</select></div><div class="li"><div class="grow"><div class="t">Rest after warm-up sets</div></div><select data-ch="settingNum" data-k="warmupRest" style="width:110px">' + [30, 45, 60, 90].map(s => '<option value="' + s + '"' + (S.settings.warmupRest === s ? ' selected' : '') + '>' + fmtDur(s) + '</option>').join('') + '</select></div>' + chk('autoWarmup', 'Smart warm-ups', 'Add warm-up sets automatically, fewer when the muscle is already warm') + chk('showRpe', 'Show RPE next to RIR', 'RPE = 10 minus reps in reserve') + '</div>';
  h += '<h2>Timer and screen</h2><div class="list">' + chk('sound', 'Sound when rest is up') + chk('vibrate', 'Vibrate when rest is up') + chk('keepAwake', 'Keep screen on during workouts') + '</div>';
  h += '<h2>Gym profiles</h2><div class="list">' + S.gyms.map(g => '<button class="li" data-act="push" data-v="gym" data-id="' + g.id + '"><div class="grow"><div class="t">' + esc(g.name) + (g.id === S.settings.activeGymId ? ' <span class="badge red">default</span>' : '') + '</div><div class="s">' + g.unit + ' · ' + g.equipment.length + ' equipment types</div></div><span class="chev">' + IC.chev + '</span></button>').join('') + '</div><button class="btn ghost block" data-act="addGym">' + IC.plus + ' Add gym profile</button>';
  h += '<h2>Plate calculator</h2><button class="btn ghost block" data-act="platesFree">' + IC.plate + ' Open plate calculator</button>';
  h += '<h2>Your data</h2><div class="list"><button class="li" data-act="exportJSON">' + IC.download + '<div class="grow"><div class="t">Export full backup (JSON)</div><div class="s">Everything except photos</div></div></button><label class="li" style="cursor:pointer">' + IC.upload + '<div class="grow"><div class="t">Restore from backup</div><div class="s">Replaces all current data</div></div><input type="file" accept=".json,application/json,text/plain" data-ch="importJSON" hidden></label><button class="li" data-act="exportCSV">' + IC.download + '<div class="grow"><div class="t">Export workout history (CSV)</div><div class="s">Opens in Excel or Google Sheets</div></div></button><button class="li" data-act="clearAll">' + IC.trash + '<div class="grow"><div class="t" style="color:var(--red)">Delete all data</div></div></button></div>';
  h += '<div class="card small muted">Overload ' + APP_VERSION + '. Everything is stored on this device' + (Store.isRemote() ? ' and in your private copy of this page' : '') + '. No accounts, no ads, no tracking. Back up regularly with Export.</div>';
  return h;
};
A.setUnit = el => { S.settings.unit = el.dataset.v; commit(); };
CH.setting = el => { S.settings[el.dataset.k] = el.checked; commit(true); if (el.dataset.k === 'keepAwake' && S.active) keepAwake(el.checked); };
CH.settingNum = el => { S.settings[el.dataset.k] = +el.value; commit(true); };
A.addGym = () => openSheet('New gym profile', '<p class="small muted">Start from a preset, then adjust equipment, plates and dumbbells.</p><div class="list">' + [['commercial', 'Commercial gym', 'Everything'], ['home', 'Home gym', 'Barbell, rack, bench, dumbbells, pull-up bar'], ['travel', 'Hotel / travel', 'Light dumbbells, a cable or machine'], ['bodyweight', 'Bodyweight only', 'Bands, pull-up bar, dip bars']].map(([k, l, d]) => '<button class="li" data-act="createGym" data-k="' + k + '"><div class="grow"><div class="t">' + l + '</div><div class="s">' + d + '</div></div></button>').join('') + '</div>');
A.createGym = el => { const g = presetGym(el.dataset.k, unit()); S.gyms.push(g); closeSheet(true); commit(true); push({ v: 'gym', id: g.id }); };
VIEWS.gym = v => {
  const g = gymById(v.id);
  let h = header(g.name);
  h += '<label class="f">Name</label><input data-in="gym" data-f="name" value="' + esc(g.name) + '">';
  h += '<label class="f">This gym\'s weights are in</label>' + seg([['kg', 'kg'], ['lb', 'lb']], g.unit, 'gymUnit');
  h += '<h2>Equipment</h2><div class="chips">' + Object.entries(EQUIPMENT).filter(([k]) => k !== 'bw').map(([k, l]) => '<button class="chip' + (g.equipment.includes(k) ? ' on' : '') + '" data-act="gymEq" data-k="' + k + '">' + l + '</button>').join('') + '</div>';
  const bars = [['bb', 'Barbell'], ['ez', 'EZ bar'], ['trap', 'Trap bar'], ['smith', 'Smith bar (effective)']].filter(([k]) => g.equipment.includes(k));
  if (bars.length) h += '<h2>Bars (' + g.unit + ')</h2><div class="grid2">' + bars.map(([k, l]) => '<div><label class="f">' + l + '</label><input inputmode="decimal" data-in="gymBar" data-k="' + k + '" value="' + (g.bars[k] != null ? g.bars[k] : '') + '"></div>').join('') + '</div>';
  if (['bb', 'ez', 'trap', 'smith'].some(k => g.equipment.includes(k))) {
    h += '<h2>Plates (' + g.unit + ')</h2><p class="small muted" style="margin-top:-4px">Weight of each plate and how many pairs you have.</p><div class="card">' + g.plates.map((p, i) => '<div class="row" style="margin:6px 0"><input inputmode="decimal" data-in="plate" data-i="' + i + '" data-f="w" value="' + p.w + '" aria-label="Plate weight"><span class="muted small">×</span><input inputmode="numeric" data-in="plate" data-i="' + i + '" data-f="n" value="' + p.n + '" aria-label="Pairs" style="max-width:80px"><span class="muted small">pairs</span><button class="icon-btn" data-act="delPlate" data-i="' + i + '" aria-label="Remove plate">' + IC.trash + '</button></div>').join('') + '<button class="btn ghost sm" data-act="addPlate">' + IC.plus + ' Add plate</button></div>';
  }
  if (g.equipment.includes('db')) h += '<h2>Dumbbells (' + g.unit + ')</h2><div class="grid3"><div><label class="f">Lightest</label><input inputmode="decimal" data-in="gymNum" data-o="db" data-k="min" value="' + g.db.min + '"></div><div><label class="f">Heaviest</label><input inputmode="decimal" data-in="gymNum" data-o="db" data-k="max" value="' + g.db.max + '"></div><div><label class="f">Step</label><input inputmode="decimal" data-in="gymNum" data-o="db" data-k="step" value="' + g.db.step + '"></div></div>';
  if (g.equipment.includes('cable') || g.equipment.includes('machine')) h += '<h2>Cable and machine stacks (' + g.unit + ')</h2><div class="grid2"><div><label class="f">Pin step</label><input inputmode="decimal" data-in="gymNum" data-o="stack" data-k="step" value="' + g.stack.step + '"></div><div><label class="f">Max</label><input inputmode="decimal" data-in="gymNum" data-o="stack" data-k="max" value="' + g.stack.max + '"></div></div>';
  if (g.equipment.includes('kb')) h += '<h2>Kettlebells (' + g.unit + ')</h2><input data-in="gymKb" value="' + g.kb.join(', ') + '" placeholder="e.g. 8, 12, 16, 20">';
  h += '<div class="stack" style="margin-top:18px">' + (g.id !== S.settings.activeGymId ? '<button class="btn block" data-act="setGymDefault" data-id="' + g.id + '">Make default</button>' : '') + (S.gyms.length > 1 ? '<button class="btn danger block" data-act="delGym" data-id="' + g.id + '">Delete profile</button>' : '') + '</div>';
  return h;
};
const curGym = () => gymById(top().id);
IN.gym = el => { curGym().name = el.value; commit(true); };
A.gymUnit = el => {
  const g = curGym(); const to = el.dataset.v; if (g.unit === to) return;
  const f = to === 'lb' ? 1 / KG_PER_LB : KG_PER_LB;
  const r = (x, s) => Math.round(x * f / s) * s;
  const p = presetGym(g.equipment.length > 10 ? 'commercial' : 'home', to);
  for (const k of Object.keys(g.bars)) g.bars[k] = p.bars[k];
  g.plates = p.plates; g.db = { min: r(g.db.min, to === 'lb' ? 5 : 2.5) || p.db.min, max: r(g.db.max, to === 'lb' ? 5 : 2.5), step: p.db.step }; g.stack = p.stack; g.kb = p.kb;
  g.unit = to; commit(); toast('Converted to standard ' + to + ' equipment. Check your plates.');
};
A.gymEq = el => { const g = curGym(), k = el.dataset.k; const i = g.equipment.indexOf(k); i >= 0 ? g.equipment.splice(i, 1) : g.equipment.push(k); commit(); };
IN.gymBar = el => { const v = parseFloat(el.value); if (!isNaN(v)) { curGym().bars[el.dataset.k] = v; commit(true); } };
IN.plate = el => { const v = parseFloat(el.value); if (!isNaN(v)) { curGym().plates[+el.dataset.i][el.dataset.f] = el.dataset.f === 'n' ? Math.max(0, Math.round(v)) : v; commit(true); } };
A.addPlate = () => { curGym().plates.push({ w: 0.5, n: 2 }); commit(); };
A.delPlate = el => { curGym().plates.splice(+el.dataset.i, 1); commit(); };
IN.gymNum = el => { const v = parseFloat(el.value); if (!isNaN(v) && v > 0) { curGym()[el.dataset.o][el.dataset.k] = v; commit(true); } };
IN.gymKb = el => { curGym().kb = el.value.split(/[ ,;]+/).map(Number).filter(x => x > 0); commit(true); };
A.delGym = el => { const id = el.dataset.id; confirmSheet('Delete gym profile?', 'Past workouts keep their numbers.', 'Delete', () => { S.gyms = S.gyms.filter(g => g.id !== id); if (S.settings.activeGymId === id) S.settings.activeGymId = S.gyms[0].id; pop(); commit(); }, true); };

/* ----- Plate calculator ----- */
function plateHtml(totalGym, barKey, g) {
  const barW = g.bars[barKey] != null ? +g.bars[barKey] : 0;
  const res = platesFor(totalGym, barW, g.plates);
  const sorted = g.plates.map(p => p.w).sort((a, b) => b - a);
  const cls = w => 'p' + Math.min(6, sorted.indexOf(w));
  const side = res.side.slice().sort((a, b) => b - a);
  const maxW = sorted[0] || 1;
  const plates = arr => arr.map(w => '<div class="plate ' + cls(w) + '" style="height:' + (40 + 70 * Math.sqrt(w / maxW)) + 'px;width:' + (w >= maxW * 0.5 ? 16 : 11) + 'px">' + trimNum(w, 2) + '</div>').join('');
  let h = '<div class="barviz" aria-label="Loaded bar"><div class="sleeve"></div>' + plates(side.slice().reverse()) + '<div class="collar"></div><div class="shaft"></div><div class="collar"></div>' + plates(side) + '<div class="sleeve"></div></div>';
  h += '<div class="card" style="text-align:center"><div class="num" style="font-size:30px;font-weight:700">' + trimNum(res.achieved, 2) + ' ' + g.unit + '</div><div class="small muted">' + (side.length ? 'Each side: ' + side.map(w => trimNum(w, 2)).join(' + ') : 'Empty bar') + ' · bar ' + trimNum(barW, 2) + '</div>' + (Math.abs(res.achieved - totalGym) > 0.01 ? '<div class="small" style="color:var(--red);margin-top:4px">Closest you can load with your plates (' + trimNum(totalGym, 2) + ' asked)</div>' : '') + '</div>';
  return h;
}
function openPlates(kg, barKey, gym, title) {
  ui.plate = { gymId: gym.id, bar: barKey || 'bb', total: kg != null ? toGym(kg, gym) : (gym.unit === 'lb' ? 135 : 60) };
  openSheet(title || 'Plate calculator', plateSheet());
}
function plateSheet() {
  const g = gymById(ui.plate.gymId);
  const bars = [['bb', 'Barbell'], ['ez', 'EZ bar'], ['trap', 'Trap bar'], ['smith', 'Smith']].filter(([k]) => g.bars[k] != null);
  return '<div class="row"><input id="pl-total" inputmode="decimal" value="' + trimNum(ui.plate.total, 2) + '" data-in="plTotal" aria-label="Total weight" style="font:700 22px var(--cond)"><span class="muted">' + g.unit + '</span></div><div class="chips" style="margin:10px 0">' + bars.map(([k, l]) => '<button class="chip' + (ui.plate.bar === k ? ' on' : '') + '" data-act="plBar" data-k="' + k + '">' + l + ' ' + trimNum(g.bars[k], 2) + '</button>').join('') + '</div><div id="pl-out">' + plateHtml(ui.plate.total, ui.plate.bar, g) + '</div><p class="tiny muted">Using plates from ' + esc(g.name) + '. Edit them under Settings, Gym profiles.</p>';
}
IN.plTotal = el => { const v = parseFloat(el.value); if (isNaN(v)) return; ui.plate.total = v; document.getElementById('pl-out').innerHTML = plateHtml(v, ui.plate.bar, gymById(ui.plate.gymId)); };
A.plBar = el => { ui.plate.bar = el.dataset.k; setSheetBody(plateSheet()); };
A.platesFree = () => { closeSheet(true); const g = S.active ? gymById(S.active.gymId) : activeGym(); openPlates(null, 'bb', g); };
A.platesFor = el => {
  const { w, wex, ex } = ctxFrom(el);
  const gym = gymById(w.gymId);
  const s = wex.sets.find(x => !x.done && x.type !== 'warmup') || wex.sets[wex.sets.length - 1];
  const kg = s ? (s.w !== '' && s.w != null ? +s.w : s.target && s.target.w) : null;
  const t = loadType(ex);
  if (t === 'plates') { openPlates(kg, ex.load, gym, 'Plates: ' + ex.name); return; }
  const list = loadList(ex, gym);
  const g = kg != null ? toGym(kg, gym) : null;
  openSheet('Available loads: ' + ex.name, '<p class="small muted">' + esc(gym.name) + ' (' + gym.unit + ')' + (g != null ? ', target ' + trimNum(g, 2) : '') + '</p><div class="chips">' + list.slice(0, 80).map(v => '<span class="chip' + (g != null && Math.abs(v - g) < 0.01 ? ' on' : '') + '">' + trimNum(v, 2) + '</span>').join('') + '</div>');
};

/* ----- Backup ----- */
A.exportJSON = async () => {
  const data = JSON.stringify({ app: 'overload', version: APP_VERSION, exportedAt: new Date().toISOString(), state: JSON.parse(JSON.stringify(S, (k, v) => k === '_rev' ? undefined : v)) });
  const r = await Store.saveFile('overload-backup-' + todayStr() + '.json', 'application/json', data);
  if (r === 'failed') openSheet('Copy your backup', '<p class="small">Downloads are blocked here. Copy this text and save it somewhere safe.</p><textarea style="min-height:200px">' + esc(data) + '</textarea>');
  else if (r !== 'declined') toast('Backup exported');
};
A.exportCSV = async () => { const r = await Store.saveFile('overload-workouts-' + todayStr() + '.csv', 'text/csv', workoutsToCSV(S)); if (r !== 'declined' && r !== 'failed') toast('History exported'); };
CH.importJSON = async el => {
  const f = el.files[0]; el.value = ''; if (!f) return;
  try {
    const d = JSON.parse(await readFile(f));
    if (d.app !== 'overload' || !d.state) throw new Error('not an Overload backup');
    confirmSheet('Restore backup?', 'This replaces everything on this device with the backup from ' + (d.exportedAt || 'an unknown date').slice(0, 10) + ' (' + (d.state.workouts || []).length + ' workouts).', 'Restore', () => { S = migrate(d.state); S.settings.onboarded = true; S.updatedAt = Date.now(); S._rev = 1; commit(); toast('Backup restored'); }, true);
  } catch (e) { toast('That file is not an Overload backup'); }
};
A.clearAll = () => confirmSheet('Delete all data?', 'Every workout, program, body entry and photo on this device will be erased. Export a backup first if you might want it.', 'Delete everything', async () => { await Store.clearAll(); S = defaultState(); S._rev = 1; ui.tab = 'home'; commit(); }, true);

/* ================= Onboarding ================= */
function viewOnboarding() {
  if (!ui.ob) ui.ob = { step: 0, unit: 'kg', gym: 'commercial' };
  const o = ui.ob;
  if (o.step === 0) return '<div class="ob"><div class="hero" style="padding:22px"><div class="plates-deco" aria-hidden="true" style="top:20px"><i style="height:90px;background:#d42a20"></i><i style="height:78px;background:#1d5bd0"></i><i style="height:66px;background:#e8a900"></i><i style="height:54px;background:#12864a"></i></div><div class="k">Overload</div><h1 style="font:700 40px/1.02 var(--cond);margin:6px 0 10px;padding-right:70px">Training that adjusts to you</h1><p style="opacity:.8;margin:0 0 6px;padding-right:40px">Log sets fast. Get weight, rep and effort targets that update after every session from your own rate of progress.</p></div><button class="btn block" data-act="obNext" style="margin-top:14px">Get started</button><button class="btn ghost block" style="margin-top:8px" data-act="obRestore">I have a backup file</button></div>';
  if (o.step === 1) return '<div class="ob"><h1>Your setup</h1><p class="lead">Pick units and where you train most. You can add more gym profiles later.</p><label class="f">Units</label>' + seg([['kg', 'Kilograms'], ['lb', 'Pounds']], o.unit, 'obUnit') + '<label class="f" style="margin-top:14px">Gym</label>' + [['commercial', 'Commercial gym', 'Barbells, dumbbells, cables and machines'], ['home', 'Home gym', 'Barbell, rack, bench, dumbbells, pull-up bar'], ['travel', 'Hotel / travel', 'Light dumbbells, a cable or machine'], ['bodyweight', 'Bodyweight only', 'Bands, pull-up bar, dip bars']].map(([k, l, d]) => '<button class="opt' + (o.gym === k ? ' on' : '') + '" data-act="obGym" data-k="' + k + '"><b>' + l + '</b><span>' + d + '</span></button>').join('') + '<button class="btn block" style="margin-top:14px" data-act="obSetup">Continue</button></div>';
  return '<div><h1 style="font:700 36px/1.05 var(--cond);margin:20px 0 6px">Build your program</h1><p class="muted" style="margin:0 0 6px">Programs use progressive overload with weekly effort targets and adapt after each session.</p>' + genForm() + '<button class="btn block" style="margin-top:18px" data-act="genGo">Generate my program</button><button class="btn ghost block" style="margin-top:8px" data-act="obSkip">Skip, I will log freely or pick from the library</button></div>';
}
A.obNext = () => { ui.ob.step = 1; render(); };
A.obUnit = el => { ui.ob.unit = el.dataset.v; render(); };
A.obGym = el => { ui.ob.gym = el.dataset.k; render(); };
A.obSetup = () => {
  const g = presetGym(ui.ob.gym, ui.ob.unit);
  S.settings.unit = ui.ob.unit; S.gyms = [g]; S.settings.activeGymId = g.id;
  ui.gen = { goal: 'hypertrophy', experience: 'intermediate', days: 4, minutes: 60, emphasis: [], gymId: g.id };
  ui.ob.step = 2; commit(); window.scrollTo(0, 0);
};
A.obSkip = () => { S.settings.onboarded = true; ui.ob = null; commit(); };
A.obRestore = () => { S.settings.onboarded = true; ui.ob = null; ui.tab = 'home'; ui.stacks.home = [{ v: 'dash' }, { v: 'settings' }]; commit(); toast('Use "Restore from backup" below'); };
