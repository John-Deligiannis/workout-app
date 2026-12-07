/* Overload engine: units, load rounding, plate math, warm-ups, history,
   learned strength/endurance profile, rate of progress, auto-progression,
   periodization and the program generator. Pure functions over state. */
const KG_PER_LB = 0.45359237;
const DAY_MS = 86400000;
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const toUnit = (kg, unit) => (unit === 'lb' ? kg / KG_PER_LB : kg);
const fromUnit = (v, unit) => (unit === 'lb' ? v * KG_PER_LB : v);
function trimNum(x, d = 2) {
  if (x == null || x === '' || isNaN(x)) return '';
  const r = Math.round(x * 10 ** d) / 10 ** d;
  return String(r);
}

/* ---------- Load types and gym-aware rounding ---------- */
function loadType(ex) {
  const l = ex.load;
  if (l === 'bb' || l === 'ez' || l === 'trap' || l === 'smith') return 'plates';
  if (l === 'db') return 'db';
  if (l === 'cable' || l === 'machine') return 'stack';
  if (l === 'kb') return 'kb';
  if (l === 'band') return 'free';
  return 'bw';
}
function barWeight(ex, gym) {
  return (gym.bars && gym.bars[ex.load] != null) ? +gym.bars[ex.load] : 0;
}
function range(a, b, s) {
  const out = [];
  if (!(s > 0)) return out;
  for (let v = a; v <= b + 1e-9; v += s) out.push(Math.round(v * 1000) / 1000);
  return out;
}
const _plateCache = new Map();
function plateSideSums(gym) {
  const key = gym.id + '|' + JSON.stringify(gym.plates);
  if (_plateCache.has(key)) return _plateCache.get(key);
  const plates = (gym.plates || []).filter(p => p.w > 0 && p.n > 0);
  const ints = plates.map(p => Math.round(p.w * 100));
  const g = ints.reduce((a, b) => { while (b) [a, b] = [b, a % b]; return a; }, 0) || 1;
  const total = plates.reduce((s, p) => s + Math.round(p.w * 100) / g * p.n, 0);
  const can = new Uint8Array(total + 1); can[0] = 1;
  plates.forEach((p, i) => {
    const u = ints[i] / g;
    for (let c = 0; c < p.n; c++) for (let v = total; v >= u; v--) if (can[v - u]) can[v] = 1;
  });
  const sums = [];
  for (let v = 0; v <= total; v++) if (can[v]) sums.push(v * g / 100);
  _plateCache.set(key, sums);
  return sums;
}
function loadList(ex, gym) {
  const t = loadType(ex);
  const lb = gym.unit === 'lb';
  let list;
  if (t === 'plates') {
    const bar = barWeight(ex, gym);
    list = plateSideSums(gym).map(s => bar + 2 * s);
  } else if (t === 'db') {
    const d = gym.db || {};
    list = range(+d.min || (lb ? 5 : 2.5), +d.max || (lb ? 100 : 50), +d.step || (lb ? 5 : 2.5));
  } else if (t === 'stack') {
    const s = gym.stack || {};
    list = range(+s.step || (lb ? 10 : 5), +s.max || (lb ? 300 : 150), +s.step || (lb ? 10 : 5));
  } else if (t === 'kb') {
    list = (gym.kb || []).map(Number).filter(x => x > 0);
    if (!list.length) list = lb ? [18, 26, 35, 44, 53, 62, 70] : [8, 12, 16, 20, 24, 28, 32];
  } else {
    list = range(0, lb ? 200 : 100, lb ? 5 : 2.5);
  }
  return [...new Set(list)].sort((a, b) => a - b);
}
function toGym(kg, gym) { return toUnit(kg, gym.unit); }
function fromGym(v, gym) { return fromUnit(v, gym.unit); }
function roundLoad(kg, ex, gym, mode = 'near') {
  if (kg == null || isNaN(kg)) return kg;
  const list = loadList(ex, gym);
  if (!list.length) return kg;
  const g = toGym(kg, gym);
  let best = list[0];
  if (mode === 'floor') { for (const v of list) if (v <= g + 1e-6) best = v; }
  else if (mode === 'ceil') { best = list[list.length - 1]; for (let i = list.length - 1; i >= 0; i--) if (list[i] >= g - 1e-6) best = list[i]; }
  else { let d = Infinity; for (const v of list) { const dd = Math.abs(v - g); if (dd < d - 1e-9) { d = dd; best = v; } } }
  return fromGym(best, gym);
}
function stepLoad(kg, ex, gym, n) {
  const list = loadList(ex, gym);
  if (!list.length) return kg;
  const g = toGym(kg || 0, gym);
  let i = 0, d = Infinity;
  list.forEach((v, j) => { const dd = Math.abs(v - g); if (dd < d) { d = dd; i = j; } });
  return fromGym(list[clamp(i + n, 0, list.length - 1)], gym);
}
/* Plate breakdown per side for a total (in gym units). Exact search with counts, falls back to nearest below. */
function platesFor(total, barW, plates) {
  const avail = plates.filter(p => p.w > 0 && p.n > 0).slice().sort((a, b) => b.w - a.w);
  let perSide = (total - barW) / 2;
  if (perSide <= 0) return { side: [], achieved: barW, perSide: 0 };
  const target = Math.round(perSide * 100);
  let bestSum = -1, bestPick = [];
  const pick = [];
  (function dfs(i, sum) {
    if (sum > bestSum) { bestSum = sum; bestPick = pick.slice(); }
    if (bestSum === target || i >= avail.length) return;
    const u = Math.round(avail[i].w * 100);
    const maxC = Math.min(avail[i].n, Math.floor((target - sum) / u));
    for (let c = maxC; c >= 0; c--) {
      for (let k = 0; k < c; k++) pick.push(avail[i].w);
      dfs(i + 1, sum + c * u);
      pick.length -= c;
      if (bestSum === target) return;
    }
  })(0, 0);
  const side = bestPick;
  return { side, achieved: barW + 2 * side.reduce((s, w) => s + w, 0), perSide };
}

/* ---------- Strength model ----------
   e1RM from a set with reps-in-reserve:  E = w * (1 + (reps + RIR - 1) / k)
   k is the strength/endurance factor (higher k = more reps at a given % of max). */
const DEFAULT_K = 30;
function e1rm(w, reps, rir, k = DEFAULT_K) {
  if (!(w > 0) || !(reps > 0)) return 0;
  const n = reps + (rir || 0);
  return n <= 1 ? w : w * (1 + (n - 1) / k);
}
function repsAt(E, w, rir, k) { return w > 0 ? 1 + k * (E / w - 1) - rir : 0; }
function weightFor(E, reps, rir, k) { const n = reps + rir; return n <= 1 ? E : E / (1 + (n - 1) / k); }

/* Bodyweight at a date (kg): latest body log on or before date, else setting, else null */
function bodyweightAt(state, ts) {
  let best = null;
  for (const b of state.body || []) {
    if (b.weight > 0) {
      const t = new Date(b.date + 'T12:00:00').getTime();
      if (t <= (ts || Date.now()) + DAY_MS && (!best || t > best.t)) best = { t, w: b.weight };
    }
  }
  return best ? best.w : (state.settings.bodyweight || null);
}
function effLoad(ex, rawKg, bw) {
  const t = loadType(ex);
  if (ex.assisted) return Math.max(1, (bw || 75) - (rawKg || 0));
  if (t === 'bw') return (bw || 75) + (rawKg || 0);
  return rawKg || 0;
}
function rawFromEff(ex, effKg, bw) {
  const t = loadType(ex);
  if (ex.assisted) return Math.max(0, (bw || 75) - effKg);
  if (t === 'bw') return Math.max(0, effKg - (bw || 75));
  return effKg;
}
const WORK_TYPES = ['normal', 'failure', 'partial', 'myo', 'drop', 'myomini'];
const FRESH_TYPES = ['normal', 'failure', 'partial', 'myo'];
function setRir(s) {
  if (s.rir !== '' && s.rir != null && !isNaN(s.rir)) return +s.rir;
  if (s.type === 'failure') return 0;
  if (s.target && s.target.rir != null) return +s.target.rir;
  return 2;
}
/* Performance of a set: for unilateral sets use the weaker side. Returns raw kg, reps */
function setPerf(s, ex) {
  if (ex.uni && (s.rL != null || s.rR != null)) {
    const L = { w: +s.wL || 0, r: +s.rL || 0 }, R = { w: +s.wR || 0, r: +s.rR || 0 };
    if (!L.r) return R; if (!R.r) return L;
    return e1rm(L.w || 1, L.r, 0) <= e1rm(R.w || 1, R.r, 0) ? L : R;
  }
  return { w: +s.w || 0, r: +s.r || 0 };
}
function setVolume(s, ex, bw) {
  if (ex.timed) return 0;
  if (ex.uni && (s.rL != null || s.rR != null)) return effLoad(ex, +s.wL || 0, bw) * (+s.rL || 0) + effLoad(ex, +s.wR || 0, bw) * (+s.rR || 0);
  return effLoad(ex, +s.w || 0, bw) * (+s.r || 0);
}
function isWork(s) { return s.done && WORK_TYPES.includes(s.type); }

/* ---------- History index (memoized per state revision) ---------- */
let _idx = null, _idxRev = -1, _idxState = null;
function getEx(state, id) {
  return LIBRARY[id] || (state.customExercises || []).find(e => e.id === id) || { id, name: 'Unknown exercise', primary: 'chest', secondary: [], equip: ['bw'], load: 'bw', pattern: 'core', cues: [], setup: '' };
}
function allExercises(state) {
  return Object.values(LIBRARY).concat(state.customExercises || []);
}
function buildIndex(state) {
  if (_idx && _idxRev === state._rev && _idxState === state) return _idx;
  const sessions = {};
  const ws = (state.workouts || []).slice().sort((a, b) => a.start - b.start);
  for (const w of ws) {
    const bw = bodyweightAt(state, w.start);
    for (const we of w.exercises) {
      const ex = getEx(state, we.exId);
      const work = we.sets.filter(isWork);
      if (!work.length) continue;
      let bestE0 = 0, bestSet = null, topRaw = 0, vol = 0, first = null, bestSec = 0, reps = 0;
      const counts = {};
      for (const s of work) {
        const p = setPerf(s, ex);
        vol += setVolume(s, ex, bw);
        reps += p.r;
        if (ex.timed) { bestSec = Math.max(bestSec, p.r); continue; }
        if (FRESH_TYPES.includes(s.type)) {
          const eff = effLoad(ex, p.w, bw);
          const e = e1rm(eff, p.r, setRir(s), DEFAULT_K);
          if (e > bestE0) { bestE0 = e; bestSet = s; }
          if (!first) first = { eff, n: p.r + setRir(s), raw: p.w, r: p.r };
          topRaw = Math.max(topRaw, p.w);
          const key = trimNum(p.w, 3); counts[key] = (counts[key] || 0) + 1;
        }
      }
      let workRaw = topRaw, mc = 0;
      for (const [k, c] of Object.entries(counts)) if (c > mc || (c === mc && +k > workRaw)) { mc = c; workRaw = +k; }
      (sessions[we.exId] = sessions[we.exId] || []).push({
        date: w.start, wid: w.id, wex: we, bw, sets: work.length, vol, reps, bestSec,
        bestE0, bestSet, topRaw, workRaw, first, lastReps: bestSet ? setPerf(bestSet, ex).r : 0
      });
    }
  }
  // learn strength/endurance factor per exercise from fresh first sets at different loads
  const kMap = {};
  const kVals = [];
  for (const [id, ss] of Object.entries(sessions)) {
    let k = DEFAULT_K, n = 0;
    for (let i = 1; i < ss.length; i++) {
      const a = ss[i - 1].first, b = ss[i].first;
      if (!a || !b) continue;
      if (ss[i].date - ss[i - 1].date > 21 * DAY_MS) continue;
      const rel = Math.abs(a.eff - b.eff) / Math.max(a.eff, b.eff);
      if (rel < 0.07 || Math.abs(a.n - b.n) < 2) continue;
      const ki = (b.eff * (b.n - 1) - a.eff * (a.n - 1)) / (a.eff - b.eff);
      if (!isFinite(ki) || ki < 8 || ki > 90) continue;
      k = 0.75 * k + 0.25 * clamp(ki, 15, 50); n++;
    }
    kMap[id] = { k, n };
    if (n >= 2) kVals.push(k);
  }
  const globalK = kVals.length ? kVals.reduce((a, b) => a + b, 0) / kVals.length : DEFAULT_K;
  for (const v of Object.values(kMap)) if (v.n === 0) v.k = globalK;
  // recompute bestE with personalized k, rate of progress, plateau
  const rate = {};
  for (const [id, ss] of Object.entries(sessions)) {
    const ex = getEx(state, id);
    const k = kMap[id].k;
    for (const s of ss) {
      s.bestE = 0;
      if (ex.timed) continue;
      for (const st of s.wex.sets.filter(isWork)) {
        if (!FRESH_TYPES.includes(st.type)) continue;
        const p = setPerf(st, ex);
        const e = e1rm(effLoad(ex, p.w, s.bw), p.r, setRir(st), k);
        if (e > s.bestE) s.bestE = e;
      }
    }
    const recent = ss.filter(s => s.bestE > 0 && s.date >= Date.now() - 70 * DAY_MS).slice(-8);
    let slope = 0, pctWeek = 0;
    if (recent.length >= 3) {
      const x0 = recent[0].date;
      const xs = recent.map(s => (s.date - x0) / DAY_MS), ys = recent.map(s => s.bestE);
      const mx = xs.reduce((a, b) => a + b, 0) / xs.length, my = ys.reduce((a, b) => a + b, 0) / ys.length;
      let num = 0, den = 0;
      xs.forEach((x, i) => { num += (x - mx) * (ys[i] - my); den += (x - mx) ** 2; });
      slope = den > 0 ? num / den : 0;
      pctWeek = my > 0 ? slope * 7 / my * 100 : 0;
    }
    const es = ss.filter(s => s.bestE > 0);
    let plateau = false;
    if (es.length >= 5) {
      const last3 = Math.max(...es.slice(-3).map(s => s.bestE));
      const prior = Math.max(...es.slice(0, -3).map(s => s.bestE));
      plateau = last3 <= prior * 1.005;
    }
    rate[id] = { slope, pctWeek, n: recent.length, plateau };
  }
  _idx = { sessions, k: kMap, globalK, rate };
  _idxRev = state._rev; _idxState = state;
  return _idx;
}

/* ---------- Periodization ---------- */
function weekInfo(program, week) {
  const m = program.meso || { weeks: 5, deload: true, rirStart: 3, rirEnd: 1, addSets: false };
  const w = clamp(week || 0, 0, m.weeks - 1);
  const deload = !!m.deload && w === m.weeks - 1 && m.weeks > 1;
  const acc = m.deload ? Math.max(1, m.weeks - 1) : m.weeks;
  return { week: w, deload, acc, m };
}
function itemPlan(program, item, week) {
  const wi = weekInfo(program, week);
  let rir, sets = +item.sets || 3;
  if (wi.deload) { rir = 4; sets = Math.max(1, Math.ceil(sets / 2)); }
  else {
    if (item.rirMode === 'fixed') rir = +item.rir;
    else {
      const t = wi.acc <= 1 ? 0 : wi.week / (wi.acc - 1);
      rir = Math.round(wi.m.rirStart + (wi.m.rirEnd - wi.m.rirStart) * t + (+item.rirOffset || 0));
    }
    rir = clamp(rir, 0, 5);
    if (wi.m.addSets && wi.week >= Math.ceil(wi.acc / 2)) sets += 1;
  }
  return { rir, sets, deload: wi.deload };
}

/* ---------- Auto-progression ----------
   Rules, applied in order:
   1. Estimate today's e1RM: smoothed recent best, plus your measured rate of progress since last session (capped).
   2. Predict reps at your last working load at today's RIR target using your strength/endurance profile.
   3. If the prediction sits in the rep range, keep the load and chase reps.
   4. If it overshoots the top of the range, move to the heaviest available load that still lands in the range.
   5. If it falls short of the bottom, drop to the heaviest load that reaches the bottom of the range. */
function suggest(state, ex, plan, gym) {
  const { lo, hi, rir } = plan;
  const why = [];
  const idx = buildIndex(state);
  const ss = idx.sessions[ex.id] || [];
  const u = state.settings.unit;
  const fmt = kg => trimNum(toUnit(kg, u), 1) + ' ' + u;
  if (ex.timed) {
    const last = ss[ss.length - 1];
    if (!last) return { w: null, reps: lo, rir, why: ['First time: hold for about ' + lo + ' seconds.'] };
    const next = last.bestSec >= hi ? hi : Math.min(hi, Math.max(lo, last.bestSec + 5));
    why.push('Last best hold: ' + last.bestSec + ' s.' + (last.bestSec >= hi ? ' You are at the top of the range, so add load or a harder variation.' : ' Add about 5 seconds.'));
    return { w: last.workRaw || null, reps: next, rir, why };
  }
  if (!ss.length || !(ss[ss.length - 1].bestE > 0)) {
    return { w: null, reps: hi, rir, why: ['First time on this lift: pick a load you can do for ' + lo + ' to ' + hi + ' reps with about ' + rir + ' reps in reserve. Targets start adapting after this session.'] };
  }
  const k = idx.k[ex.id] ? idx.k[ex.id].k : idx.globalK;
  const es = ss.filter(s => s.bestE > 0);
  const last = es[es.length - 1], prev = es[es.length - 2];
  let base = prev ? Math.max(last.bestE * 0.98, 0.7 * last.bestE + 0.3 * prev.bestE) : last.bestE;
  const r = idx.rate[ex.id] || { slope: 0, pctWeek: 0 };
  const days = clamp((Date.now() - last.date) / DAY_MS, 0, 14);
  const gain = clamp(r.slope, 0, base * 0.004) * days;
  const E = base + gain;
  const bw = bodyweightAt(state, Date.now()) || 75;
  const lbl = loadType(ex) === 'bw' || ex.assisted;
  why.push('Estimated max today: ' + fmt(E) + (gain > 0 ? ' (includes your trend of +' + trimNum(r.pctWeek, 1) + '% per week)' : '') + '.');
  if (Math.abs(k - DEFAULT_K) > 1.5) why.push('Your strength/endurance profile on this lift (k = ' + trimNum(k, 1) + ') means you get ' + (k > DEFAULT_K ? 'more' : 'fewer') + ' reps at a given load than average; targets account for it.');
  const cands = loadList(ex, gym).map(v => { const raw = fromGym(v, gym); return { raw, eff: effLoad(ex, raw, bw) }; }).sort((a, b) => a.eff - b.eff);
  const R = c => repsAt(E, c.eff, rir, k);
  const lastRaw = last.workRaw;
  let cur = cands.reduce((best, c) => (!best || Math.abs(c.raw - lastRaw) < Math.abs(best.raw - lastRaw)) ? c : best, null);
  if (!cur) cur = { raw: lastRaw, eff: effLoad(ex, lastRaw, bw) };
  let pick = cur, reps;
  const rc = R(cur);
  const floorR = x => Math.floor(x + 0.2);
  if (plan.deload) {
    const ok = cands.filter(c => R(c) >= lo);
    pick = ok.length ? ok[ok.length - 1] : cands[0];
    if (ex.assisted) pick = ok.length ? ok[ok.length - 1] : pick;
    reps = lo;
    why.push('Deload week: lighter load, fewer sets, about 4 reps in reserve to let fatigue drop.');
  } else if (rc >= lo && rc < hi + 1) {
    reps = clamp(floorR(rc), lo, hi);
    why.push('At ' + fmt(cur.raw) + (lbl ? ' added' : '') + ' you are projected to get about ' + trimNum(rc, 1) + ' reps at ' + rir + ' RIR, so the load stays and the rep target is ' + reps + '.');
  } else if (rc >= hi + 1) {
    const heavier = cands.filter(c => c.eff > cur.eff + 1e-6 && R(c) >= lo);
    if (heavier.length) {
      const midFloor = hi - lo >= 4 ? lo + 1 : lo;
      const good = heavier.filter(c => R(c) >= midFloor);
      pick = good.length ? good[good.length - 1] : heavier[0];
      reps = clamp(floorR(R(pick)), lo, hi);
      why.push('You have outgrown ' + hi + ' reps at ' + fmt(cur.raw) + ', so the load goes up to ' + fmt(pick.raw) + ' for about ' + reps + ' reps.');
    } else {
      reps = hi;
      why.push('You are projected past ' + hi + ' reps but the next available load jump is too big for this rep range. Stay at ' + fmt(cur.raw) + ', aim for ' + hi + ' reps and slow the lowering phase, or add smaller plates in your gym profile.');
    }
  } else {
    const ok = cands.filter(c => R(c) >= lo);
    pick = ok.length ? ok[ok.length - 1] : cands[0];
    reps = lo;
    why.push('At ' + fmt(cur.raw) + ' you are projected below ' + lo + ' reps at ' + rir + ' RIR, so the load drops to ' + fmt(pick.raw) + '.');
  }
  if (r.plateau && !plan.deload) why.push('Plateau check: your estimated max has not improved over the last 3 sessions. Consider swapping the exercise or taking your deload early.');
  if (lbl && !state.settings.bodyweight && !(state.body || []).some(b => b.weight > 0)) why.push('Log your bodyweight in Body for better bodyweight-exercise targets (assuming 75 kg).');
  return { w: pick.raw, reps, rir, why, E, k, plateau: r.plateau };
}

/* ---------- Warm-ups ---------- */
function warmupSets(ex, workKg, reps, gym, alreadyWarm) {
  const t = loadType(ex);
  if (!(workKg > 0) || t === 'bw' || t === 'free' || ex.timed || ex.assisted) return [];
  let scheme;
  if (alreadyWarm) scheme = reps <= 6 ? [[0.6, 4], [0.8, 2]] : [[0.65, 5]];
  else if (reps <= 5) scheme = [[0, 10], [0.4, 5], [0.6, 3], [0.75, 2], [0.88, 1]];
  else if (reps <= 10) scheme = [[0, 10], [0.5, 6], [0.7, 4], [0.85, 2]];
  else scheme = [[0.5, 8], [0.75, 4]];
  const bar = fromGym(barWeight(ex, gym), gym);
  const out = [];
  let lastW = -1;
  for (const [p, r] of scheme) {
    let w = p === 0 ? bar : roundLoad(workKg * p, ex, gym, 'floor');
    if (t === 'plates') w = Math.max(w, bar);
    if (p === 0 && !(bar > 0)) continue;
    if (w >= workKg * 0.97 || w <= lastW + 1e-6) continue;
    out.push({ w, r });
    lastW = w;
  }
  return out;
}

/* ---------- Volume per muscle ---------- */
function muscleVolume(state, fromTs, toTs) {
  const vol = {}; Object.keys(MUSCLES).forEach(m => vol[m] = 0);
  for (const w of state.workouts || []) {
    if (w.start < fromTs || w.start >= toTs) continue;
    for (const we of w.exercises) {
      const ex = getEx(state, we.exId);
      let n = 0;
      for (const s of we.sets) if (isWork(s)) n += (s.type === 'drop' || s.type === 'myomini') ? 0.5 : 1;
      if (!n) continue;
      if (vol[ex.primary] != null) vol[ex.primary] += n;
      for (const m of ex.secondary) if (vol[m] != null) vol[m] += n * 0.5;
    }
  }
  return vol;
}

/* ---------- PRs ---------- */
function prsForWorkout(state, w) {
  // Compare each exercise in workout w against everything before it
  const out = [];
  const before = (state.workouts || []).filter(x => x.start < w.start && x.id !== w.id);
  const idx = buildIndex(state);
  for (const we of w.exercises) {
    const ex = getEx(state, we.exId);
    if (ex.timed) continue;
    const k = idx.k[ex.id] ? idx.k[ex.id].k : DEFAULT_K;
    const bw = bodyweightAt(state, w.start);
    let prevE = 0, prevW = 0, prevVol = 0; const prevRepsAt = {};
    for (const b of before) for (const be of b.exercises) {
      if (be.exId !== we.exId) continue;
      const bbw = bodyweightAt(state, b.start);
      let v = 0;
      for (const s of be.sets.filter(isWork)) {
        const p = setPerf(s, ex);
        v += setVolume(s, ex, bbw);
        if (!FRESH_TYPES.includes(s.type)) continue;
        prevE = Math.max(prevE, e1rm(effLoad(ex, p.w, bbw), p.r, setRir(s), k));
        if (!ex.assisted) prevW = Math.max(prevW, p.w);
        const key = trimNum(p.w, 2); prevRepsAt[key] = Math.max(prevRepsAt[key] || 0, p.r);
      }
      prevVol = Math.max(prevVol, v);
    }
    const hadHistory = prevE > 0;
    let bestE = 0, bestW = 0, vol = 0, repPR = null;
    for (const s of we.sets.filter(isWork)) {
      const p = setPerf(s, ex);
      vol += setVolume(s, ex, bw);
      if (!FRESH_TYPES.includes(s.type)) continue;
      bestE = Math.max(bestE, e1rm(effLoad(ex, p.w, bw), p.r, setRir(s), k));
      if (!ex.assisted) bestW = Math.max(bestW, p.w);
      const key = trimNum(p.w, 2);
      if (prevRepsAt[key] != null && p.r > prevRepsAt[key] && (!repPR || p.r - prevRepsAt[key] > repPR.gain)) repPR = { w: p.w, r: p.r, gain: p.r - prevRepsAt[key] };
    }
    if (!hadHistory) continue;
    if (bestE > prevE * 1.001) out.push({ exId: ex.id, kind: 'e1rm', value: bestE, prev: prevE });
    if (bestW > prevW + 1e-6 && bestW > 0) out.push({ exId: ex.id, kind: 'weight', value: bestW, prev: prevW });
    if (repPR) out.push({ exId: ex.id, kind: 'reps', value: repPR.r, w: repPR.w });
    if (vol > prevVol * 1.001 && prevVol > 0) out.push({ exId: ex.id, kind: 'volume', value: vol, prev: prevVol });
  }
  return out;
}
/* Rep records: heaviest weight lifted for exactly N reps */
function repMaxes(state, exId) {
  const ex = getEx(state, exId);
  const best = {};
  for (const w of state.workouts || []) for (const we of w.exercises) {
    if (we.exId !== exId) continue;
    for (const s of we.sets.filter(isWork)) {
      if (!FRESH_TYPES.includes(s.type)) continue;
      const p = setPerf(s, ex);
      if (!(p.r > 0)) continue;
      const n = p.r; if (n <= 20 && (!best[n] || p.w > best[n].w)) best[n] = { w: p.w, date: w.start, actual: p.r };
    }
  }
  return best;
}

/* ---------- Workout building ---------- */
function newSet(type, target) {
  return { id: uid(), type: type || 'normal', w: '', r: '', rir: '', done: false, target: target || null };
}
function buildSetsForItem(state, ex, item, plan, sug, gym) {
  const sets = [];
  const t = { w: sug.w, r: sug.reps, rir: plan.rir };
  const st = item.setType || 'normal';
  if (st === 'myo') {
    sets.push(newSet('myo', { ...t, r: Math.max(sug.reps, +item.repHi || sug.reps) }));
    for (let i = 1; i < plan.sets; i++) sets.push(newSet('myomini', { w: sug.w, r: Math.max(3, Math.round((+item.repHi || sug.reps) / 3)), rir: 1 }));
  } else {
    for (let i = 0; i < plan.sets; i++) sets.push(newSet('normal', { ...t }));
    if (!plan.deload) {
      if (st === 'failure') { const s = sets[sets.length - 1]; s.type = 'failure'; s.target.rir = 0; }
      if (st === 'partial') sets[sets.length - 1].type = 'partial';
      if (st === 'drop') sets.push(newSet('drop', { w: sug.w ? roundLoad(sug.w * 0.78, ex, gym, 'floor') : null, r: Math.max(6, sug.reps), rir: 0 }));
    }
  }
  if (ex.uni) sets.forEach(s => { s.wL = ''; s.rL = ''; s.wR = ''; s.rR = ''; });
  return sets;
}
function addWarmups(state, wex, gym, alreadyWarm) {
  const ex = getEx(state, wex.exId);
  const first = wex.sets.find(s => s.type !== 'warmup');
  const work = first && first.target && first.target.w;
  const reps = first && first.target ? first.target.r : 8;
  const ws = warmupSets(ex, work || 0, reps || 8, gym, alreadyWarm);
  const sets = ws.map(x => { const s = newSet('warmup', { w: x.w, r: x.r, rir: null }); s.w = x.w; s.r = x.r; if (ex.uni) { s.wL = x.w; s.rL = x.r; s.wR = x.w; s.rR = x.r; } return s; });
  wex.sets = sets.concat(wex.sets.filter(s => s.type !== 'warmup'));
  return sets.length;
}
function buildWorkoutFromItems(state, items, meta, gym, program, week) {
  const w = { id: uid(), name: meta.name || 'Workout', programId: meta.programId || null, dayId: meta.dayId || null, week: week == null ? null : week, gymId: gym.id, start: Date.now(), end: null, notes: '', exercises: [], deload: false };
  const warmed = new Set();
  for (const item of items) {
    const ex = getEx(state, item.exId);
    const plan = program ? itemPlan(program, item, week) : { sets: +item.sets || 3, rir: item.rir != null && item.rir !== '' ? +item.rir : 2, deload: false };
    if (plan.deload) w.deload = true;
    const sug = suggest(state, ex, { lo: +item.repLo || 8, hi: +item.repHi || 12, rir: plan.rir, deload: plan.deload }, gym);
    const wex = { id: uid(), exId: item.exId, ss: item.ss || null, notes: '', itemNotes: item.notes || '', rest: +item.rest || state.settings.defaultRest, repLo: +item.repLo || 8, repHi: +item.repHi || 12, rir: plan.rir, why: sug.why, sets: buildSetsForItem(state, ex, item, plan, sug, gym) };
    if (state.settings.autoWarmup) {
      const already = warmed.has(ex.primary);
      addWarmups(state, wex, gym, already);
    }
    warmed.add(ex.primary); ex.secondary.forEach(m => warmed.add(m));
    w.exercises.push(wex);
  }
  return w;
}

/* ---------- Program generator ---------- */
const PREF = {
  squat: ['bb_squat', 'hack_squat', 'leg_press', 'pendulum_squat', 'smith_squat', 'front_squat', 'belt_squat', 'goblet_squat', 'kb_goblet', 'bss', 'bw_squat'],
  squat2: ['leg_press', 'hack_squat', 'pendulum_squat', 'smith_squat', 'front_squat', 'goblet_squat', 'kb_goblet', 'split_squat', 'bw_squat'],
  hinge: ['rdl', 'db_rdl', 'sldl', 'good_morning', 'back_ext', 'trap_dl', 'sl_rdl', 'kb_swing', 'cable_pull_through', 'glute_bridge'],
  hingeMain: ['deadlift', 'trap_dl', 'rdl', 'sumo_dl', 'db_rdl', 'sl_rdl', 'kb_swing', 'glute_bridge'],
  lunge: ['bss', 'db_lunge', 'rev_lunge', 'smith_split', 'split_squat', 'step_up', 'bw_lunge'],
  hpush: ['bb_bench', 'db_bench', 'mach_chest_press', 'smith_bench', 'dip_chest', 'deficit_pushup', 'pushup'],
  ipush: ['db_incline', 'bb_incline', 'smith_incline', 'mach_incline_press', 'landmine_press', 'deficit_pushup', 'pushup'],
  vpush: ['ohp', 'db_ohp', 'mach_shoulder_press', 'smith_ohp', 'db_ohp_stand', 'arnold', 'landmine_press', 'kb_press', 'pike_pushup'],
  hpull: ['cable_row', 'chest_supported_row', 'bb_row', 'mach_row', 'db_row', 'seal_row', 'tbar_row', 'single_cable_row', 'kb_row', 'inverted_row', 'band_row'],
  vpull: ['lat_pulldown', 'pullup', 'chinup', 'close_pulldown', 'mach_pulldown', 'assisted_pullup', 'single_pulldown', 'band_pulldown'],
  fly: ['cable_fly', 'pec_deck', 'db_fly', 'incline_db_fly', 'cable_fly_low', 'deficit_pushup'],
  latraise: ['cable_lat_raise', 'db_lat_raise', 'mach_lat_raise', 'lean_lat_raise', 'band_lat_raise'],
  reardelt: ['reverse_pec_deck', 'face_pull', 'cable_rear_fly', 'db_rear_fly', 'band_pull_apart'],
  curl: ['incline_curl', 'cable_curl', 'ez_curl', 'db_curl', 'preacher_curl', 'bayesian_curl', 'hammer_curl', 'bb_curl', 'mach_preacher', 'band_curl'],
  triext: ['oh_cable_ext', 'pushdown', 'skullcrusher', 'rope_pushdown', 'db_oh_ext', 'mach_tri_ext', 'db_skull', 'dip_tri', 'bench_dip', 'band_pushdown'],
  kext: ['leg_ext', 'single_leg_ext', 'sissy_squat', 'reverse_nordic'],
  kflex: ['seated_curl', 'lying_curl', 'standing_leg_curl', 'nordic', 'slider_curl'],
  glute: ['hip_thrust', 'mach_hip_thrust', 'smith_hip_thrust', 'sl_hip_thrust', 'glute_bridge'],
  calf: ['standing_calf', 'seated_calf', 'leg_press_calf', 'smith_calf', 'db_calf', 'bw_calf'],
  abs: ['cable_crunch', 'hanging_leg_raise', 'mach_crunch', 'decline_situp', 'reverse_crunch', 'crunch'],
  core: ['ab_wheel', 'pallof', 'dead_bug', 'plank'],
  pullover: ['straight_arm_pulldown', 'db_pullover'],
  shrug: ['db_shrug', 'bb_shrug', 'trap_shrug'],
  adduct: ['hip_adduction', 'copenhagen']
};
const DAY_T = {
  FB_A: [['squat', 'main'], ['hpush', 'main'], ['hpull', 'sec'], ['hinge', 'sec'], ['latraise', 'acc'], ['curl', 'acc'], ['triext', 'acc'], ['calf', 'acc'], ['abs', 'acc']],
  FB_B: [['hingeMain', 'main'], ['vpush', 'main'], ['vpull', 'sec'], ['lunge', 'sec'], ['fly', 'acc'], ['reardelt', 'acc'], ['kflex', 'acc'], ['curl', 'acc'], ['core', 'acc']],
  FB_C: [['squat', 'main'], ['hpull', 'main'], ['ipush', 'sec'], ['glute', 'sec'], ['latraise', 'acc'], ['triext', 'acc'], ['kext', 'acc'], ['calf', 'acc'], ['abs', 'acc']],
  UP_A: [['hpush', 'main'], ['hpull', 'main'], ['vpush', 'sec'], ['vpull', 'sec'], ['latraise', 'acc'], ['triext', 'acc'], ['curl', 'acc'], ['reardelt', 'acc']],
  UP_B: [['vpull', 'main'], ['ipush', 'main'], ['hpull', 'sec'], ['fly', 'acc'], ['latraise', 'acc'], ['curl', 'acc'], ['triext', 'acc'], ['shrug', 'acc']],
  LO_A: [['squat', 'main'], ['hinge', 'sec'], ['kext', 'acc'], ['kflex', 'acc'], ['calf', 'acc'], ['abs', 'acc'], ['adduct', 'acc']],
  LO_B: [['hingeMain', 'main'], ['lunge', 'sec'], ['squat2', 'sec'], ['kflex', 'acc'], ['glute', 'acc'], ['calf', 'acc'], ['core', 'acc']],
  PUSH: [['hpush', 'main'], ['vpush', 'sec'], ['ipush', 'sec'], ['fly', 'acc'], ['latraise', 'acc'], ['triext', 'acc'], ['triext', 'acc']],
  PULL: [['vpull', 'main'], ['hpull', 'sec'], ['hpull', 'sec'], ['pullover', 'acc'], ['reardelt', 'acc'], ['curl', 'acc'], ['curl', 'acc'], ['shrug', 'acc']],
  LEGS: [['squat', 'main'], ['hinge', 'sec'], ['lunge', 'sec'], ['kflex', 'acc'], ['kext', 'acc'], ['calf', 'acc'], ['abs', 'acc']]
};
const SPLITS = {
  2: [['Full Body A', 'FB_A', 0], ['Full Body B', 'FB_B', 0]],
  3: [['Full Body A', 'FB_A', 0], ['Full Body B', 'FB_B', 0], ['Full Body C', 'FB_C', 1]],
  4: [['Upper A', 'UP_A', 0], ['Lower A', 'LO_A', 0], ['Upper B', 'UP_B', 0], ['Lower B', 'LO_B', 0]],
  5: [['Upper', 'UP_A', 0], ['Lower', 'LO_A', 0], ['Push', 'PUSH', 1], ['Pull', 'PULL', 1], ['Legs', 'LEGS', 1]],
  6: [['Push A', 'PUSH', 0], ['Pull A', 'PULL', 0], ['Legs A', 'LEGS', 0], ['Push B', 'PUSH', 1], ['Pull B', 'PULL', 1], ['Legs B', 'LEGS', 1]]
};
const EMPHASIS = {
  chest: ['chest'], back: ['lats', 'upback'], shoulders: ['sdelt', 'rdelt', 'fdelt'], arms: ['biceps', 'triceps'],
  quads: ['quads'], glutes: ['glutes', 'hams'], calves: ['calves'], abs: ['abs', 'obliques']
};
function available(ex, gym) {
  const eq = new Set(gym.equipment || []);
  return ex.equip.every(e => e === 'bw' || eq.has(e));
}
function generateProgram(state, opts, gym) {
  const { goal, experience, days, minutes, emphasis = [] } = opts;
  const split = SPLITS[clamp(days, 2, 6)];
  const setsBy = { beginner: { main: 3, sec: 2, acc: 2 }, intermediate: { main: 3, sec: 3, acc: 3 }, advanced: { main: 4, sec: 3, acc: 3 } }[experience] || { main: 3, sec: 3, acc: 3 };
  const repsBy = {
    strength: { main: [3, 5], sec: [5, 8], acc: [8, 12] },
    hypertrophy: { main: [6, 10], sec: [8, 12], acc: [10, 15] },
    both: { main: [4, 6], sec: [6, 10], acc: [10, 15] }
  }[goal];
  const restBy = { strength: { main: 210, sec: 150, acc: 90 }, hypertrophy: { main: 150, sec: 120, acc: 75 }, both: { main: 180, sec: 120, acc: 90 } }[goal];
  const emph = new Set(emphasis.flatMap(e => EMPHASIS[e] || []));
  const program = {
    id: uid(), name: ({ strength: 'Strength', hypertrophy: 'Hypertrophy', both: 'Strength + Size' })[goal] + ' ' + days + '-day', goal, generated: true,
    createdAt: Date.now(), week: 0, nextDay: 0, notes: 'Generated for ' + experience + ', ' + days + ' days a week, about ' + minutes + ' minutes per session.',
    meso: { weeks: experience === 'beginner' ? 6 : 5, deload: true, rirStart: 3, rirEnd: experience === 'beginner' ? 2 : 1, addSets: experience !== 'beginner' },
    days: []
  };
  for (const [dname, tkey, variant] of split) {
    const used = new Set();
    const items = [];
    let time = 0;
    const slots = DAY_T[tkey];
    for (const [pref, role] of slots) {
      const cands = (PREF[pref] || []).map(id => LIBRARY[id]).filter(ex => ex && available(ex, gym) && !used.has(ex.id));
      if (!cands.length) continue;
      const ex = cands[Math.min(variant, cands.length - 1)];
      let sets = setsBy[role];
      const targetMuscles = [ex.primary];
      if (role !== 'main' && targetMuscles.some(m => emph.has(m))) sets += 1;
      const rest = restBy[role];
      const est = sets * (rest + 45) + 90;
      if (role !== 'main' && time + est > minutes * 60) continue;
      time += est;
      used.add(ex.id);
      const [lo, hi] = repsBy[role];
      items.push({
        id: uid(), exId: ex.id, sets, repLo: ex.timed ? 20 : lo, repHi: ex.timed ? 45 : hi, rirMode: 'meso', rir: 2,
        rirOffset: role === 'acc' ? -1 : 0, rest, setType: 'normal', ss: null, notes: '', role
      });
    }
    // Emphasis: add one extra accessory for emphasized muscles if time remains
    for (const e of emphasis) {
      const muscles = EMPHASIS[e] || [];
      if (items.some(it => muscles.includes(LIBRARY[it.exId].primary) && it.role === 'acc')) continue;
      const pool = Object.values(LIBRARY).filter(ex => muscles.includes(ex.primary) && available(ex, gym) && !used.has(ex.id) && !['hpush', 'squat', 'hinge', 'vpush'].includes(ex.pattern));
      const ok = slots.some(([pref]) => (PREF[pref] || []).some(id => LIBRARY[id] && muscles.includes(LIBRARY[id].primary)));
      if (!ok || !pool.length || time + 3 * (restBy.acc + 45) + 90 > minutes * 60 * 1.1) continue;
      const ex = pool[0];
      used.add(ex.id);
      items.push({ id: uid(), exId: ex.id, sets: setsBy.acc, repLo: repsBy.acc[0], repHi: repsBy.acc[1], rirMode: 'meso', rir: 2, rirOffset: -1, rest: restBy.acc, setType: 'normal', ss: null, notes: 'Added for your emphasis.', role: 'acc' });
      time += 3 * (restBy.acc + 45) + 90;
    }
    // Short sessions: superset accessories in pairs to save time
    if (minutes <= 45) {
      const acc = items.filter(it => it.role === 'acc');
      let letter = 0;
      for (let i = 0; i + 1 < acc.length; i += 2) { const L = 'ABCDEFG'[letter++]; acc[i].ss = L; acc[i + 1].ss = L; }
    }
    // Last accessory of hypertrophy days gets a myo-rep finisher for intermediates and up
    if (goal !== 'strength' && experience !== 'beginner') {
      const lastAcc = [...items].reverse().find(it => it.role === 'acc' && !it.ss && !LIBRARY[it.exId].timed && ['latraise', 'curl', 'triext', 'kext', 'calf', 'fly'].includes(LIBRARY[it.exId].pattern));
      if (lastAcc) { lastAcc.setType = 'myo'; lastAcc.sets = Math.max(lastAcc.sets, 4); lastAcc.notes = 'Myo-reps: one activation set, then short mini-sets with about 15 seconds rest.'; }
    }
    program.days.push({ id: uid(), name: dname, items });
  }
  return program;
}

/* ---------- Swap suggestions ---------- */
function swapSuggestions(state, exId, gym) {
  const ex = getEx(state, exId);
  const all = allExercises(state).filter(e => e.id !== exId);
  const score = e => (e.pattern === ex.pattern ? 4 : 0) + (e.primary === ex.primary ? 3 : 0) + e.secondary.filter(m => ex.secondary.includes(m)).length * 0.5 + (gym && available(e, gym) ? 2 : -3);
  return all.map(e => ({ e, s: score(e) })).filter(x => x.s >= 4).sort((a, b) => b.s - a.s).slice(0, 12).map(x => x.e);
}

/* ---------- CSV ---------- */
function parseCSV(text) {
  const rows = []; let row = [], cur = '', q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) { if (c === '"') { if (text[i + 1] === '"') { cur += '"'; i++; } else q = false; } else cur += c; }
    else if (c === '"') q = true;
    else if (c === ',') { row.push(cur); cur = ''; }
    else if (c === '\n' || c === '\r') { if (c === '\r' && text[i + 1] === '\n') i++; row.push(cur); rows.push(row); row = []; cur = ''; }
    else cur += c;
  }
  if (cur !== '' || row.length) { row.push(cur); rows.push(row); }
  return rows.filter(r => r.some(x => x.trim() !== ''));
}
const csvCell = v => { const s = v == null ? '' : String(v); return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
const PROGRAM_CSV_HEADER = ['Program', 'Day', 'Exercise', 'Sets', 'Rep Low', 'Rep High', 'RIR', 'Rest (s)', 'Set Type', 'Superset', 'Notes'];
function programToCSV(state, p) {
  const lines = [PROGRAM_CSV_HEADER.join(',')];
  for (const d of p.days) for (const it of d.items) lines.push([p.name, d.name, getEx(state, it.exId).name, it.sets, it.repLo, it.repHi, it.rirMode === 'fixed' ? it.rir : '', it.rest, it.setType || 'normal', it.ss || '', it.notes || ''].map(csvCell).join(','));
  return lines.join('\n');
}
function programsFromCSV(state, text) {
  const rows = parseCSV(text);
  const errors = [];
  if (!rows.length) return { programs: [], errors: ['The file is empty.'] };
  const head = rows[0].map(h => h.trim().toLowerCase());
  const want = PROGRAM_CSV_HEADER.map(h => h.toLowerCase());
  for (let i = 0; i < 6; i++) if (head[i] !== want[i]) { errors.push('Header must start with: ' + PROGRAM_CSV_HEADER.slice(0, 6).join(', ') + '. Found column ' + (i + 1) + ' = "' + (rows[0][i] || '') + '".'); return { programs: [], errors }; }
  const byName = {};
  for (const e of allExercises(state)) byName[e.name.toLowerCase()] = e;
  const progs = {};
  rows.slice(1).forEach((r, i) => {
    const line = i + 2;
    const [pn, dn, en, sets, lo, hi, rir, rest, st, ss, notes] = r.map(x => (x || '').trim());
    if (!pn || !dn || !en) { errors.push('Line ' + line + ': Program, Day and Exercise are required.'); return; }
    const ex = byName[en.toLowerCase()];
    if (!ex) { errors.push('Line ' + line + ': no exercise named exactly "' + en + '". Names must match the library (create a custom exercise first if needed).'); return; }
    const nSets = parseInt(sets, 10), nLo = parseInt(lo, 10), nHi = parseInt(hi, 10);
    if (!(nSets > 0 && nSets <= 12)) { errors.push('Line ' + line + ': Sets must be 1 to 12.'); return; }
    if (!(nLo > 0 && nHi >= nLo && nHi <= 100)) { errors.push('Line ' + line + ': Rep Low and Rep High must be numbers with Low no greater than High.'); return; }
    const type = (st || 'normal').toLowerCase();
    if (!['normal', 'myo', 'drop', 'failure', 'partial'].includes(type)) { errors.push('Line ' + line + ': Set Type must be normal, myo, drop, failure or partial.'); return; }
    const p = progs[pn] = progs[pn] || { id: uid(), name: pn, goal: 'custom', createdAt: Date.now(), week: 0, nextDay: 0, notes: 'Imported from spreadsheet.', meso: { weeks: 5, deload: true, rirStart: 3, rirEnd: 1, addSets: false }, days: [] };
    let d = p.days.find(x => x.name === dn);
    if (!d) { d = { id: uid(), name: dn, items: [] }; p.days.push(d); }
    d.items.push({ id: uid(), exId: ex.id, sets: nSets, repLo: nLo, repHi: nHi, rirMode: rir === '' ? 'meso' : 'fixed', rir: rir === '' ? 2 : clamp(parseFloat(rir) || 0, 0, 5), rirOffset: 0, rest: parseInt(rest, 10) || 120, setType: type, ss: ss ? ss.toUpperCase().slice(0, 1) : null, notes: notes || '' });
  });
  return { programs: Object.values(progs), errors };
}
function workoutsToCSV(state) {
  const u = state.settings.unit;
  const lines = [['Date', 'Workout', 'Exercise', 'Set', 'Type', 'Weight (' + u + ')', 'Reps', 'RIR', 'Left weight', 'Left reps', 'Right weight', 'Right reps', 'Partials', 'Rest (s)', 'Exercise notes', 'Workout notes'].join(',')];
  const ws = (state.workouts || []).slice().sort((a, b) => a.start - b.start);
  for (const w of ws) for (const we of w.exercises) {
    const ex = getEx(state, we.exId);
    we.sets.filter(s => s.done).forEach((s, i) => {
      const cv = x => x === '' || x == null ? '' : trimNum(toUnit(+x, u), 2);
      lines.push([new Date(w.start).toISOString().slice(0, 16).replace('T', ' '), w.name, ex.name, i + 1, s.type, cv(s.w), s.r, s.rir, cv(s.wL), s.rL ?? '', cv(s.wR), s.rR ?? '', s.partials || '', s.rest || '', we.notes || '', w.notes || ''].map(csvCell).join(','));
    });
  }
  return lines.join('\n');
}
