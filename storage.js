/* Safe localStorage wrapper. Handles missing, corrupted or unavailable storage. */
(function () {
  const K = { sessions: 'studysprint.sessions.v1', goal: 'studysprint.goal.v1', settings: 'studysprint.settings.v1', exams: 'studysprint.exams.v1' };
  let ls = null;
  try { ls = window.localStorage; ls.setItem('__t', '1'); ls.removeItem('__t'); } catch (e) { ls = null; }
  const mem = {};
  const Store = { K, persistent: !!ls, warnings: [] };

  function read(key, fallback) {
    let raw = null;
    try { raw = ls ? ls.getItem(key) : mem[key] ?? null; } catch (e) { return fallback; }
    if (raw == null) return fallback;
    try { return JSON.parse(raw); } catch (e) {
      try { if (ls) ls.setItem(key + '.corrupt', raw); } catch (_) {}
      Store.warnings.push('Some saved data was unreadable and has been reset.');
      return fallback;
    }
  }
  function write(key, val) {
    const s = JSON.stringify(val);
    try { if (ls) ls.setItem(key, s); else mem[key] = s; return true; } catch (e) { return false; }
  }

  Store.getSessions = function () {
    const raw = read(K.sessions, []);
    if (!Array.isArray(raw)) { Store.warnings.push('Saved sessions were invalid and have been reset.'); return []; }
    const seen = new Set(), out = [];
    const today = U.today();
    raw.forEach((r, i) => {
      if (!r || typeof r !== 'object') return;
      const v = Logic.validate(r, today);
      if (!v.ok) return;
      let id = typeof r.id === 'string' && r.id ? r.id : U.uid();
      if (seen.has(id)) id = U.uid();
      seen.add(id);
      const rec = { id, ...v.clean, createdAt: Number(r.createdAt) || i };
      if (r.sample === true) rec.sample = true;
      out.push(rec);
    });
    if (out.length < raw.length) Store.warnings.push(`${raw.length - out.length} invalid saved record(s) were ignored.`);
    return out;
  };
  Store.setSessions = (v) => write(K.sessions, v);

  Store.getGoal = function () {
    const g = Number(read(K.goal, 10));
    return Number.isFinite(g) && g > 0 && g <= 168 ? g : 10;
  };
  Store.setGoal = (g) => write(K.goal, g);

  Store.getSettings = function () {
    const s = read(K.settings, {});
    const subjects = Array.isArray(s.subjects) ? s.subjects.filter((x) => Logic.SUBJECTS.includes(x)) : [];
    return { theme: s.theme === 'dark' ? 'dark' : 'light', subjects: subjects.length ? subjects : [...Logic.SUBJECTS] };
  };
  Store.setSettings = (v) => write(K.settings, v);

  Store.getExams = function () {
    const raw = read(K.exams, []);
    if (!Array.isArray(raw)) return [];
    return raw.filter((e) => e && typeof e.id === 'string' && Logic.SUBJECTS.includes(e.subject) && U.parse(e.date))
      .map((e) => ({ id: e.id, subject: e.subject, date: e.date, name: String(e.name || '').slice(0, 80) }));
  };
  Store.setExams = (v) => write(K.exams, v);

  globalThis.Store = Store;
})();
