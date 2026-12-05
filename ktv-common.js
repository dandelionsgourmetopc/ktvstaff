/* Shared helpers for the Fajardos KTV pages. */
var KTV_API = 'https://script.google.com/macros/s/AKfycbymk5SVGx_7lthOnFsmhyfdXxzcSsZrX1Xc3vqf8aw-4Wx_P4ME5DC7ybSzCZs2YGko/exec';
var KTV_BASE = location.origin + location.pathname.replace(/[^/]*$/, '');
function ktvCall(fn) {
  var args = Array.prototype.slice.call(arguments, 1);
  var ctl = window.AbortController ? new AbortController() : null, t = setTimeout(function () { ctl && ctl.abort(); }, 45000);
  return fetch(KTV_API, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ fn: fn, args: args, pid: '', dev: window.CDEV ? CDEV.id() : '' }), signal: ctl ? ctl.signal : undefined })
    .then(function (r) { clearTimeout(t); return r.json(); })
    .then(function (j) { if (j && j.ok) return j.r; throw new Error((j && j.e) || 'Server error. Please try again.'); },
      function (e) { clearTimeout(t); throw new Error(e && e.name === 'AbortError' ? 'No reply from the server. Please check your internet and try again.' : (e && e.message && /^[A-Z]/.test(e.message) && !/fetch/i.test(e.message) ? e.message : 'No internet connection. Please try again.')); });
}
function $(s, r) { return (r || document).querySelector(s); }
function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
function msAt(k, hm) { return Date.parse(k + 'T' + hm + ':00+08:00'); }
function mnl(ms) { return new Date(+ms + 8 * 36e5); }
function fTime(ms) { var d = mnl(ms), h = d.getUTCHours(), m = d.getUTCMinutes(); return ((h + 11) % 12 + 1) + ':' + (m < 10 ? '0' : '') + m + ' ' + (h < 12 ? 'AM' : 'PM'); }
function fHM(hm) { return fTime(msAt('2026-01-01', hm)); }
var DOWS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'], MONS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
function fDay(k) { var d = new Date(k + 'T12:00:00Z'); return DOWS[d.getUTCDay()] + ', ' + MONS[d.getUTCMonth()] + ' ' + d.getUTCDate() + ', ' + d.getUTCFullYear(); }
function fDayS(k) { var d = new Date(k + 'T12:00:00Z'); return DOWS[d.getUTCDay()] + ', ' + MONS[d.getUTCMonth()] + ' ' + d.getUTCDate(); }
function todayK() { return mnl(Date.now()).toISOString().slice(0, 10); }
function addDays(k, n) { return new Date(Date.parse(k + 'T12:00:00Z') + n * 864e5).toISOString().slice(0, 10); }
function peso(n) { n = +n || 0; return '₱' + n.toLocaleString('en-US', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 }); }
function roomColorVar(r) { return { '1': 'var(--r1)', '2': 'var(--r3)', '3': 'var(--r3)', '4': 'var(--r4)', '5': 'var(--r5)' }[r.room] || r.color || 'var(--pink)'; }
var MIC_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="2" width="6" height="12" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v4M8 22h8"/></svg>';
/** Draws a QR code for text onto a canvas (black on white, quiet zone included). */
function drawQR(canvas, text, px) {
  var q = new window.QRCodeLib(-1, window.QRErrorCorrectLevel.M); q.addData(text); q.make();
  var n = q.getModuleCount(), quiet = 2, size = (n + quiet * 2) * px;
  canvas.width = size; canvas.height = size;
  var c = canvas.getContext('2d'); c.fillStyle = '#fff'; c.fillRect(0, 0, size, size); c.fillStyle = '#000';
  for (var r = 0; r < n; r++) for (var col = 0; col < n; col++) if (q.isDark(r, col)) c.fillRect((col + quiet) * px, (r + quiet) * px, px, px);
  return canvas;
}
function ticketUrl(resNo, token) { return 'https://dandelionsgourmetopc.github.io/ktvstaff/?r=' + encodeURIComponent(resNo) + '&t=' + encodeURIComponent(token); }
/** Phone location for office staff (the KTV app only opens for them inside the office). */
function ktvLoc() {
  return new Promise(function (ok, no) {
    if (!navigator.geolocation) return no(new Error('This phone cannot share its location. Office staff need Location to open the KTV app.'));
    navigator.geolocation.getCurrentPosition(function (p) { ok({ lat: p.coords.latitude, lng: p.coords.longitude, acc: p.coords.accuracy }); },
      function () { no(new Error('Please turn on Location and tap Allow for this app. Office staff can open the KTV app only inside the office.')); },
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 60000 });
  });
}
function ktvNeedsLoc(e) { return /only inside the office/i.test(e && e.message || ''); }
/** ktvMe, sending the phone location only when the server asks for it (office staff). */
function ktvMeLoc(token) {
  return ktvCall('ktvMe', token).catch(function (e) {
    if (!ktvNeedsLoc(e)) throw e;
    return ktvLoc().then(function (loc) { return ktvCall('ktvMe', token, loc); });
  });
}
