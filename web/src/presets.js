/* Built-in program library. Original programs written for Overload, in common training styles.
   Exercises are resolved against the chosen gym profile, so every program adapts to available equipment.
   Slot: [prefKey, sets, repLo, repHi, rirOffset, restSec, setType, variant] */
Object.assign(PREF, {
  hpushM: ['mach_chest_press', 'smith_bench', 'db_bench', 'bb_bench', 'dip_chest', 'pushup'],
  ipushM: ['smith_incline', 'mach_incline_press', 'db_incline', 'bb_incline', 'landmine_press', 'deficit_pushup'],
  vpushM: ['mach_shoulder_press', 'db_ohp', 'smith_ohp', 'ohp', 'arnold', 'kb_press', 'pike_pushup'],
  hpullM: ['mach_row', 'chest_supported_row', 'cable_row', 'seal_row', 'db_row', 'tbar_row', 'inverted_row', 'band_row'],
  vpullM: ['lat_pulldown', 'mach_pulldown', 'close_pulldown', 'pullup', 'assisted_pullup', 'chinup', 'band_pulldown'],
  squatM: ['hack_squat', 'pendulum_squat', 'leg_press', 'smith_squat', 'bb_squat', 'belt_squat', 'goblet_squat', 'bw_squat']
});
const MYO_NOTE = 'Myo-reps: one hard activation set, then mini-sets of a few reps with about 15 seconds rest.';
function resolveDay(name, slots, gym) {
  const used = new Set();
  const items = [];
  for (const sl of slots) {
    const [pref, sets, lo, hi, off = 0, rest = 120, type = 'normal', variant = 0] = sl;
    const cands = (PREF[pref] || []).map(id => LIBRARY[id]).filter(ex => ex && available(ex, gym) && !used.has(ex.id));
    if (!cands.length) continue;
    const ex = cands[Math.min(variant, cands.length - 1)];
    used.add(ex.id);
    const t = ex.timed ? 'normal' : (type || 'normal');
    items.push({ id: uid(), exId: ex.id, sets: t === 'myo' ? Math.max(sets, 3) : sets, repLo: ex.timed ? 20 : lo, repHi: ex.timed ? 45 : hi, rirMode: 'meso', rir: 2, rirOffset: off, rest, setType: t, ss: null, notes: t === 'myo' ? MYO_NOTE : '' });
  }
  return { id: uid(), name, items };
}
function fromRoles(tkey, variant, spec) {
  return DAY_T[tkey].map(([pref, role]) => { const s = spec[role]; return [pref, s[0], s[1], s[2], s[3], s[4], 'normal', variant]; });
}
function newProgram(name, meso, notes, preset) {
  return { id: uid(), name, goal: 'preset', preset, generated: true, createdAt: Date.now(), week: 0, nextDay: 0, notes, meso, days: [] };
}
const WEAK = {
  chest: [['ipushM', 3, 8, 12, 0, 120], ['fly', 3, 12, 15, -1, 75, 'normal', 1]],
  back: [['vpull', 3, 8, 12, 0, 120, 'normal', 1], ['hpullM', 3, 10, 12, 0, 120, 'normal', 1]],
  shoulders: [['vpushM', 3, 8, 12, 0, 120, 'normal', 1], ['latraise', 3, 15, 20, -1, 60, 'myo', 2]],
  arms: [['curl', 3, 10, 12, -1, 75, 'normal', 3], ['triext', 3, 10, 12, -1, 75, 'normal', 3]],
  quads: [['squat2', 3, 8, 12, 0, 150, 'normal', 1], ['kext', 3, 12, 15, -1, 75, 'normal', 1]],
  glutes: [['glute', 3, 8, 12, 0, 120], ['hinge', 2, 10, 12, 0, 120, 'normal', 2]],
  calves: [['calf', 4, 10, 15, -1, 60, 'normal', 1]],
  abs: [['abs', 3, 10, 15, -1, 60, 'normal', 1], ['core', 2, 10, 15, 0, 60]]
};
const PRESETS = [
  {
    key: 'minimalist', name: 'Minimalist', tag: 'Low volume, high intensity',
    level: 'Intermediate and up', days: [4, 5], minutes: 45, emphasis: false,
    desc: 'Few sets, taken hard. One or two working sets per exercise at 0 to 2 reps in reserve, about 45 minutes a session. Best if you are short on time and comfortable pushing close to failure. Six-week blocks with a deload.',
    build(gym, days) {
      const p = newProgram('Minimalist ' + days + '-day', { weeks: 6, deload: true, rirStart: 1, rirEnd: 0, addSets: false }, 'Low volume, high effort. Big compounds stay 1 to 2 reps shy of failure; isolation work goes to 0 to 1 reps in reserve.', 'minimalist');
      const U1 = [['hpush', 2, 6, 8, 1, 180], ['vpull', 2, 8, 10, 0, 150], ['vpush', 1, 8, 10, 0, 120], ['hpull', 2, 8, 10, 0, 150], ['latraise', 1, 12, 15, 0, 60, 'myo'], ['triext', 1, 10, 12, 0, 90], ['curl', 1, 10, 12, 0, 90]];
      const L1 = [['squat', 2, 6, 8, 1, 180], ['hinge', 2, 8, 10, 1, 150], ['kext', 1, 10, 12, 0, 90], ['kflex', 1, 10, 12, 0, 90], ['calf', 2, 10, 12, 0, 60], ['abs', 1, 10, 15, 0, 60]];
      const U2 = [['ipush', 2, 8, 10, 0, 150], ['hpull', 2, 8, 10, 0, 150, 'normal', 1], ['fly', 1, 12, 15, 0, 90], ['vpull', 1, 10, 12, 0, 120, 'normal', 1], ['reardelt', 1, 12, 15, 0, 60], ['curl', 1, 10, 12, 0, 90, 'normal', 1], ['triext', 1, 10, 12, 0, 90, 'normal', 1]];
      const L2 = [['hingeMain', 2, 5, 7, 1, 180], ['squat2', 2, 8, 10, 0, 150], ['lunge', 1, 10, 12, 0, 90], ['kflex', 1, 10, 12, 0, 90, 'normal', 1], ['calf', 1, 10, 12, 0, 60, 'normal', 1], ['core', 1, 10, 15, 0, 60]];
      const AD = [['latraise', 2, 12, 15, 0, 60, 'normal', 1], ['curl', 2, 8, 12, 0, 90, 'normal', 2], ['triext', 2, 8, 12, 0, 90, 'normal', 2], ['reardelt', 1, 12, 15, 0, 60, 'normal', 1], ['curl', 1, 10, 15, 0, 60, 'myo', 3], ['triext', 1, 10, 15, 0, 60, 'myo', 3]];
      p.days = [resolveDay('Upper 1', U1, gym), resolveDay('Lower 1', L1, gym), resolveDay('Upper 2', U2, gym), resolveDay('Lower 2', L2, gym)];
      if (days === 5) p.days.push(resolveDay('Arms and delts', AD, gym));
      return [p];
    }
  },
  {
    key: 'bodybuilding', name: 'Bodybuilding 5-day', tag: 'Push, pull, legs, arms, weak points',
    level: 'Intermediate and up', days: [5], minutes: 70, emphasis: true,
    desc: 'Hypertrophy only. Push, pull and legs days, a dedicated arms and delts day, and a fifth day built around the muscles you pick as weak points. Leans on machines and cables for stable, hard sets. Five-week blocks, reps in reserve 3 down to 1, then a deload.',
    build(gym, days, emphasis) {
      const p = newProgram('Bodybuilding 5-day', { weeks: 5, deload: true, rirStart: 3, rirEnd: 1, addSets: false }, 'Pure hypertrophy. Push each set hard, keep form strict, and let the load follow the reps.', 'bodybuilding');
      const PUSH = [['hpushM', 3, 6, 10, 0, 150], ['ipushM', 3, 8, 12, 0, 120], ['vpushM', 2, 8, 12, 0, 120], ['fly', 2, 10, 15, -1, 90], ['latraise', 3, 12, 20, -1, 60], ['triext', 3, 10, 15, -1, 75]];
      const PULL = [['vpullM', 3, 8, 12, 0, 120], ['hpullM', 3, 8, 12, 0, 120], ['hpull', 2, 10, 12, 0, 120, 'normal', 1], ['pullover', 2, 12, 15, -1, 75], ['reardelt', 2, 12, 20, -1, 60], ['curl', 3, 10, 15, -1, 75], ['shrug', 2, 10, 15, -1, 60]];
      const LEGS = [['squatM', 3, 6, 10, 0, 180], ['hinge', 3, 8, 12, 0, 150], ['kext', 3, 10, 15, -1, 90], ['kflex', 3, 10, 15, -1, 90], ['adduct', 2, 10, 15, -1, 75], ['calf', 3, 10, 15, -1, 60]];
      const ARMS = [['curl', 3, 8, 12, -1, 75, 'normal', 1], ['triext', 3, 8, 12, -1, 75, 'normal', 1], ['latraise', 3, 12, 20, -1, 60, 'normal', 1], ['curl', 2, 12, 15, -1, 60, 'myo', 2], ['triext', 2, 12, 15, -1, 60, 'myo', 2], ['reardelt', 2, 12, 20, -1, 60, 'normal', 1]];
      const picks = (emphasis || []).slice(0, 3);
      for (const d of ['shoulders', 'arms', 'back']) if (picks.length < 2 && !picks.includes(d)) picks.push(d);
      const WP = picks.flatMap(k => WEAK[k] || []);
      p.days = [resolveDay('Push', PUSH, gym), resolveDay('Pull', PULL, gym), resolveDay('Legs', LEGS, gym), resolveDay('Arms and delts', ARMS, gym), resolveDay('Weak points', WP, gym)];
      p.notes += ' Weak-point day: ' + picks.join(', ') + '.';
      return [p];
    }
  },
  {
    key: 'ppl', name: 'Push / Pull / Legs', tag: 'Classic split, 3 or 6 days',
    level: 'All levels', days: [3, 6], minutes: 60, emphasis: false,
    desc: 'Run it once a week (3 days) or twice with different exercise variations (6 days). One heavy compound to open each day, then moderate-rep work. Five-week blocks with a deload.',
    build(gym, days) {
      const p = newProgram('Push / Pull / Legs ' + days + '-day', { weeks: 5, deload: true, rirStart: 3, rirEnd: 1, addSets: days === 3 }, 'Open with the heavy compound while you are fresh. Accessories run about one rep closer to failure.', 'ppl');
      const spec = { main: [3, 5, 8, 0, 180], sec: [3, 8, 12, 0, 120], acc: [3, 10, 15, -1, 75] };
      p.days = [resolveDay(days === 6 ? 'Push A' : 'Push', fromRoles('PUSH', 0, spec), gym), resolveDay(days === 6 ? 'Pull A' : 'Pull', fromRoles('PULL', 0, spec), gym), resolveDay(days === 6 ? 'Legs A' : 'Legs', fromRoles('LEGS', 0, spec), gym)];
      if (days === 6) p.days.push(resolveDay('Push B', fromRoles('PUSH', 1, spec), gym), resolveDay('Pull B', fromRoles('PULL', 1, spec), gym), resolveDay('Legs B', fromRoles('LEGS', 1, spec), gym));
      return [p];
    }
  },
  {
    key: 'foundations', name: 'Foundations', tag: 'Full body for beginners',
    level: 'Beginner', days: [2, 3], minutes: 50, emphasis: false,
    desc: 'Simple full-body sessions that teach the main movement patterns and build a base of strength and muscle. Moderate reps, 2 to 3 reps in reserve, nothing fancy. Six-week blocks with a deload.',
    build(gym, days) {
      const p = newProgram('Foundations ' + days + '-day', { weeks: 6, deload: true, rirStart: 3, rirEnd: 2, addSets: false }, 'Learn the lifts, add a rep or a little weight each session, and stop each set with 2 to 3 good reps left.', 'foundations');
      const spec = { main: [3, 6, 10, 0, 150], sec: [2, 8, 12, 0, 120], acc: [2, 10, 15, 0, 75] };
      const tA = fromRoles('FB_A', 0, spec).slice(0, 7), tB = fromRoles('FB_B', 0, spec).slice(0, 7), tC = fromRoles('FB_C', 1, spec).slice(0, 7);
      p.days = [resolveDay('Full Body A', tA, gym), resolveDay('Full Body B', tB, gym)];
      if (days === 3) p.days.push(resolveDay('Full Body C', tC, gym));
      return [p];
    }
  },
  {
    key: 'transformation', name: 'Upper / Lower Transformation', tag: 'Strength block, then size block',
    level: 'Intermediate', days: [4], minutes: 65, emphasis: false,
    desc: 'Two phases on a 4-day upper/lower split. Phase 1 builds strength with heavier, lower-rep compounds. Phase 2 switches exercise variations and moves to higher reps and more volume for muscle growth. The app moves you to the next phase automatically, then loops.',
    build(gym) {
      const p1 = newProgram('Transformation · Phase 1 Strength', { weeks: 5, deload: true, rirStart: 2, rirEnd: 1, addSets: false }, 'Phase 1 of 2: heavier compounds for 3 to 6 reps. Rest fully between heavy sets.', 'transformation');
      const s1 = { main: [4, 3, 6, 0, 210], sec: [3, 6, 8, 0, 150], acc: [2, 10, 12, 0, 75] };
      p1.days = [resolveDay('Upper A', fromRoles('UP_A', 0, s1), gym), resolveDay('Lower A', fromRoles('LO_A', 0, s1), gym), resolveDay('Upper B', fromRoles('UP_B', 0, s1), gym), resolveDay('Lower B', fromRoles('LO_B', 0, s1), gym)];
      const p2 = newProgram('Transformation · Phase 2 Size', { weeks: 6, deload: true, rirStart: 3, rirEnd: 1, addSets: true }, 'Phase 2 of 2: new variations, 8 to 15 reps, and a set added halfway through the block.', 'transformation');
      const s2 = { main: [3, 8, 10, 0, 150], sec: [3, 10, 12, 0, 120], acc: [3, 12, 15, -1, 60] };
      p2.days = [resolveDay('Upper A', fromRoles('UP_A', 1, s2), gym), resolveDay('Lower A', fromRoles('LO_A', 1, s2), gym), resolveDay('Upper B', fromRoles('UP_B', 1, s2), gym), resolveDay('Lower B', fromRoles('LO_B', 1, s2), gym)];
      p1.nextProgramId = p2.id; p2.nextProgramId = p1.id;
      return [p1, p2];
    }
  }
];
