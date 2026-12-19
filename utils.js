/* Date + helper utilities. All dates are LOCAL calendar dates stored as "YYYY-MM-DD". */
globalThis.U = {
  pad: (n) => String(n).padStart(2, '0'),
  fmt(d) { return d.getFullYear() + '-' + U.pad(d.getMonth() + 1) + '-' + U.pad(d.getDate()); },
  today() { return U.fmt(new Date()); },
  /** Strictly parse YYYY-MM-DD; returns a local Date or null (rejects 2026-02-30 etc.). */
  parse(s) {
    if (typeof s !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return null;
    const [y, m, d] = s.split('-').map(Number);
    const dt = new Date(y, m - 1, d);
    if (dt.getFullYear() !== y || dt.getMonth() !== m - 1 || dt.getDate() !== d) return null;
    return dt;
  },
  addDays(s, n) { const d = U.parse(s); d.setDate(d.getDate() + n); return U.fmt(d); },
  /** Whole calendar days from a to b (b - a). Immune to DST because it uses UTC midnights. */
  diffDays(a, b) {
    const A = U.parse(a), B = U.parse(b);
    return Math.round((Date.UTC(B.getFullYear(), B.getMonth(), B.getDate()) - Date.UTC(A.getFullYear(), A.getMonth(), A.getDate())) / 864e5);
  },
  uid() {
    if (globalThis.crypto && crypto.randomUUID) return crypto.randomUUID();
    return 'id-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 10);
  },
  esc(s) {
    return String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  },
  pretty(s) {
    const d = U.parse(s); if (!d) return s;
    return d.toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
  },
  prettyShort(s) {
    const d = U.parse(s); if (!d) return s;
    return d.toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
  },
  weekday(s) {
    const d = U.parse(s); return d ? d.toLocaleDateString(undefined, { weekday: 'short' }) : s;
  },
  minutesText(m) {
    m = Math.round(m);
    if (m < 60) return m + ' min';
    const h = Math.floor(m / 60), r = m % 60;
    return r ? h + 'h ' + r + 'm' : h + 'h';
  },
  hoursText(h) {
    const v = Math.round(h * 10) / 10;
    return v + (v === 1 ? ' hour' : ' hours');
  }
};
