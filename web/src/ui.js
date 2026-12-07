/* UI helpers: escaping, formatting, icons, charts, sheets, toasts, sound. */
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const P = d => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + d + '</svg>';
const IC = {
  home: P('<path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z"/>'),
  lift: P('<path d="M6 7v10M3 9v6M18 7v10M21 9v6M6 12h12"/>'),
  prog: P('<rect x="4" y="4" width="16" height="16" rx="2"/><path d="M8 9h8M8 13h8M8 17h5"/>'),
  chart: P('<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>'),
  body: P('<circle cx="12" cy="5" r="2.5"/><path d="M5 9h14M12 9v6M9 22l3-7 3 7"/>'),
  gear: P('<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3h0a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8v0a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>'),
  plus: P('<path d="M12 5v14M5 12h14"/>'),
  check: P('<path d="M5 12.5l4.5 4.5L19 7.5"/>'),
  more: P('<circle cx="5" cy="12" r="1.3"/><circle cx="12" cy="12" r="1.3"/><circle cx="19" cy="12" r="1.3"/>'),
  x: P('<path d="M6 6l12 12M18 6L6 18"/>'),
  back: P('<path d="M15 5l-7 7 7 7"/>'),
  chev: P('<path d="M9 5l7 7-7 7"/>'),
  timer: P('<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2.5M9 2h6"/>'),
  search: P('<circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/>'),
  info: P('<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/>'),
  swap: P('<path d="M7 4L3 8l4 4M3 8h14M17 20l4-4-4-4M21 16H7"/>'),
  note: P('<path d="M5 3h10l4 4v14H5z"/><path d="M9 12h6M9 16h4"/>'),
  trash: P('<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>'),
  up: P('<path d="M12 19V5M6 11l6-6 6 6"/>'),
  down: P('<path d="M12 5v14M6 13l6 6 6-6"/>'),
  camera: P('<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>'),
  play: P('<path d="M7 4l13 8-13 8z"/>'),
  link: P('<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>'),
  plate: P('<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="2"/>'),
  fire: P('<path d="M12 3c1 4 5 5 5 10a5 5 0 0 1-10 0c0-3 2-4 2-7 1.5 1 2 2 2 3 0-2 0-4 1-6z"/>'),
  edit: P('<path d="M4 20h4L19 9l-4-4L4 16z"/>'),
  copy: P('<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V4H4v12h4"/>'),
  download: P('<path d="M12 4v11M7 10l5 5 5-5M5 20h14"/>'),
  upload: P('<path d="M12 20V9M7 14l5-5 5 5M5 4h14"/>'),
  pin: P('<path d="M9 3h6l-1 6 4 3v2H6v-2l4-3zM12 14v7"/>')
};
function fmtDur(sec) {
  sec = Math.max(0, Math.round(sec));
  const h = Math.floor(sec / 3600), m = Math.floor(sec % 3600 / 60), s = sec % 60;
  return h ? h + ':' + String(m).padStart(2, '0') + ':' + String(s).padStart(2, '0') : m + ':' + String(s).padStart(2, '0');
}
function fmtDurShort(sec) { const m = Math.round(sec / 60); return m >= 60 ? Math.floor(m / 60) + 'h ' + (m % 60) + 'm' : m + ' min'; }
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const DOW = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
function fmtDate(ts, withDow) { const d = new Date(ts); return (withDow ? DOW[d.getDay()] + ' ' : '') + MON[d.getMonth()] + ' ' + d.getDate() + (d.getFullYear() !== new Date().getFullYear() ? ', ' + d.getFullYear() : ''); }
function todayStr(d = new Date()) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
function dateTs(str) { return new Date(str + 'T12:00:00').getTime(); }
function weekStart(ts) { const d = new Date(ts); d.setHours(0, 0, 0, 0); const dow = (d.getDay() + 6) % 7; d.setDate(d.getDate() - dow); return d.getTime(); }
function fmtBig(x) { return x >= 10000 ? trimNum(x / 1000, 1) + 'k' : String(Math.round(x)); }

/* Line chart as SVG at a fixed viewBox that scales to width. points: [{x,y}] */
function lineChart(points, opt = {}) {
  const W = opt.w || 340, H = opt.h || 170, pl = 40, pr = 10, pt = 12, pb = 24;
  if (!points.length) return '<div class="empty small">No data yet</div>';
  const xs = points.map(p => p.x), ys = points.map(p => p.y).concat(opt.extra || []);
  let x0 = Math.min(...xs), x1 = Math.max(...xs); if (x1 === x0) { x0 -= DAY_MS; x1 += DAY_MS; }
  let y0 = Math.min(...ys), y1 = Math.max(...ys);
  const pad = (y1 - y0) * 0.12 || Math.max(1, Math.abs(y1) * 0.05);
  const allPos = ys.every(v => v >= 0);
  y0 -= pad; y1 += pad;
  if (allPos) y0 = Math.max(0, y0);
  const X = x => pl + (x - x0) / (x1 - x0) * (W - pl - pr);
  const Y = y => pt + (1 - (y - y0) / (y1 - y0)) * (H - pt - pb);
  let g = '';
  for (let i = 0; i <= 3; i++) {
    const v = y0 + (y1 - y0) * i / 3, yy = Y(v);
    g += '<line class="gl" x1="' + pl + '" x2="' + (W - pr) + '" y1="' + yy.toFixed(1) + '" y2="' + yy.toFixed(1) + '"/><text x="' + (pl - 6) + '" y="' + (yy + 4).toFixed(1) + '" text-anchor="end">' + esc((opt.yFmt || (v => trimNum(v, 0)))(v)) + '</text>';
  }
  const ticks = Math.min(4, points.length);
  for (let i = 0; i < ticks; i++) {
    const xv = x0 + (x1 - x0) * (ticks === 1 ? 0.5 : i / (ticks - 1));
    const d = new Date(xv);
    g += '<text x="' + X(xv).toFixed(1) + '" y="' + (H - 6) + '" text-anchor="' + (i === 0 ? 'start' : i === ticks - 1 ? 'end' : 'middle') + '">' + MON[d.getMonth()] + ' ' + d.getDate() + '</text>';
  }
  const path = pts => pts.map((p, i) => (i ? 'L' : 'M') + X(p.x).toFixed(1) + ' ' + Y(p.y).toFixed(1)).join(' ');
  let body = '';
  if (opt.area && points.length > 1) body += '<path class="ar" d="' + path(points) + ' L' + X(points[points.length - 1].x).toFixed(1) + ' ' + (H - pb) + ' L' + X(points[0].x).toFixed(1) + ' ' + (H - pb) + 'Z"/>';
  if (opt.second && opt.second.length > 1) body += '<path class="ln2" d="' + path(opt.second) + '"/>';
  if (!opt.dotsOnly) body += '<path class="ln" d="' + path(points) + '"/>';
  if (points.length <= 40 || opt.dotsOnly) body += points.map(p => '<circle class="pt" cx="' + X(p.x).toFixed(1) + '" cy="' + Y(p.y).toFixed(1) + '" r="' + (opt.dotsOnly ? 2.5 : 3) + '"/>').join('');
  return '<svg class="chart" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + esc(opt.label || 'chart') + '">' + g + body + '</svg>';
}
function sparkline(vals, w = 120, h = 36) {
  if (vals.length < 2) return '';
  const mn = Math.min(...vals), mx = Math.max(...vals), r = mx - mn || 1;
  const d = vals.map((v, i) => (i ? 'L' : 'M') + (i / (vals.length - 1) * (w - 4) + 2).toFixed(1) + ' ' + (h - 3 - (v - mn) / r * (h - 6)).toFixed(1)).join(' ');
  return '<svg viewBox="0 0 ' + w + ' ' + h + '" style="width:' + w + 'px;height:' + h + 'px"><path d="' + d + '" fill="none" stroke="var(--red)" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
}

/* Sheets and toasts */
let sheetEl = null, sheetOnClose = null;
function openSheet(title, html, opts = {}) {
  closeSheet(true);
  const bd = document.createElement('div');
  bd.className = 'backdrop';
  bd.innerHTML = '<div class="sheet" role="dialog" aria-modal="true" aria-label="' + esc(title) + '"><div class="grab"></div><div class="sh-top"><h3>' + esc(title) + '</h3><button class="icon-btn" data-act="closeSheet" aria-label="Close">' + IC.x + '</button></div><div class="sh-body">' + html + '</div></div>';
  bd.addEventListener('click', e => { if (e.target === bd) closeSheet(); });
  document.body.appendChild(bd);
  sheetEl = bd; sheetOnClose = opts.onClose || null;
  const f = bd.querySelector('[autofocus]'); if (f) setTimeout(() => f.focus(), 60);
  return bd;
}
function setSheetBody(html) { if (sheetEl) sheetEl.querySelector('.sh-body').innerHTML = html; }
function closeSheet(silent) {
  if (!sheetEl) return false;
  sheetEl.remove(); sheetEl = null;
  const cb = sheetOnClose; sheetOnClose = null;
  if (cb && !silent) cb();
  return true;
}
function confirmSheet(title, msg, okLabel, onOk, danger) {
  openSheet(title, '<p>' + esc(msg) + '</p><div class="row"><button class="btn ghost grow" data-act="closeSheet">Cancel</button><button class="btn grow ' + (danger ? 'danger' : '') + '" id="cfm-ok">' + esc(okLabel) + '</button></div>');
  sheetEl.querySelector('#cfm-ok').onclick = () => { closeSheet(true); onOk(); };
}
let toastT = null;
function toast(msg, ms = 2400) {
  document.querySelectorAll('.toast').forEach(t => t.remove());
  const t = document.createElement('div'); t.className = 'toast'; t.textContent = msg; t.setAttribute('role', 'status');
  document.body.appendChild(t);
  clearTimeout(toastT); toastT = setTimeout(() => t.remove(), ms);
}
let actx = null;
function unlockAudio() { try { if (!actx) actx = new (window.AudioContext || window.webkitAudioContext)(); if (actx.state === 'suspended') actx.resume(); } catch (e) {} }
function beep() {
  try {
    if (!actx) return;
    const t0 = actx.currentTime;
    [0, 0.22, 0.44].forEach((d, i) => {
      const o = actx.createOscillator(), g = actx.createGain();
      o.type = 'sine'; o.frequency.value = i === 2 ? 1320 : 880;
      g.gain.setValueAtTime(0.0001, t0 + d); g.gain.exponentialRampToValueAtTime(0.35, t0 + d + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t0 + d + 0.18);
      o.connect(g); g.connect(actx.destination); o.start(t0 + d); o.stop(t0 + d + 0.2);
    });
  } catch (e) {}
}
function buzz(pattern) {
  const b = Store.bridge();
  if (b && b.vibrate) { try { b.vibrate(Array.isArray(pattern) ? pattern.reduce((a, c) => a + c, 0) : pattern); } catch (e) {} return; }
  try { if (navigator.vibrate) navigator.vibrate(pattern); } catch (e) {}
}
function readFile(file, asText = true) {
  return new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = rej; asText ? r.readAsText(file) : r.readAsDataURL(file); });
}
function resizeImage(file, max = 1280, q = 0.82) {
  return new Promise((res, rej) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      const s = Math.min(1, max / Math.max(img.width, img.height));
      const c = document.createElement('canvas'); c.width = Math.round(img.width * s); c.height = Math.round(img.height * s);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url);
      c.toBlob(b => b ? res(b) : rej(new Error('encode')), 'image/jpeg', q);
    };
    img.onerror = () => { URL.revokeObjectURL(url); rej(new Error('load')); };
    img.src = url;
  });
}
