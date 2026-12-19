/* Pure business logic (no DOM). Everything takes `today` so it is fully testable. */
(function () {
  const SUBJECTS = ['Mathematics', 'Science', 'English', 'Hindi', 'Sanskrit', 'Social Science', 'Computer Science', 'Other'];
  const CONF_LABELS = { 1: 'Very Low', 2: 'Low', 3: 'Average', 4: 'Good', 5: 'Excellent' };
  const L = { SUBJECTS, CONF_LABELS, MAX_MIN: 1440, MIN_DATE: '2000-01-01', INACTIVE_DAYS: 3 };

  /** Validate a raw session. Returns { ok, errors:{field:msg}, clean }. */
  L.validate = function (d, today) {
    today = today || U.today();
    const errors = {};
    const date = String(d.date ?? '').trim();
    if (!date) errors.date = 'Please choose the study date.';
    else if (!U.parse(date)) errors.date = 'This date does not exist. Use a real calendar date.';
    else if (date > today) errors.date = 'Future dates are not allowed. Pick today or an earlier date.';
    else if (date < L.MIN_DATE) errors.date = 'Date is too old (earliest allowed is 2000-01-01).';

    const subject = String(d.subject ?? '').trim();
    if (!subject) errors.subject = 'Please select a subject.';
    else if (!SUBJECTS.includes(subject)) errors.subject = 'Invalid subject. Choose one from the list.';

    const topic = String(d.topic ?? '').trim();
    if (topic.length > 100) errors.topic = 'Topic must be 100 characters or fewer.';

    const rawMin = String(d.minutes ?? '').trim();
    const minutes = Number(rawMin);
    if (rawMin === '') errors.minutes = 'Please enter the minutes studied.';
    else if (!Number.isFinite(minutes)) errors.minutes = 'Minutes must be a number.';
    else if (minutes < 0) errors.minutes = 'Minutes cannot be negative.';
    else if (minutes === 0) errors.minutes = 'Minutes must be greater than zero.';
    else if (!Number.isInteger(minutes)) errors.minutes = 'Enter whole minutes (for example 45).';
    else if (minutes > L.MAX_MIN) errors.minutes = 'A single session cannot exceed 1440 minutes (24 hours).';

    const rawConf = String(d.confidence ?? '').trim();
    const confidence = Number(rawConf);
    if (rawConf === '') errors.confidence = 'Please pick a confidence rating from 1 to 5.';
    else if (!Number.isInteger(confidence) || confidence < 1 || confidence > 5) errors.confidence = 'Confidence must be a whole number from 1 to 5.';

    const ok = Object.keys(errors).length === 0;
    return { ok, errors, clean: ok ? { date, subject, topic, minutes, confidence } : null };
  };

  L.sortNewest = (arr) => [...arr].sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : (b.createdAt || 0) - (a.createdAt || 0)));

  L.filter = function (sessions, f) {
    const q = (f.q || '').trim().toLowerCase();
    return sessions.filter((s) => {
      if (f.subject && s.subject !== f.subject) return false;
      if (f.from && s.date < f.from) return false;
      if (f.to && s.date > f.to) return false;
      if (q && !(s.topic || '').toLowerCase().includes(q) && !s.subject.toLowerCase().includes(q)) return false;
      return true;
    });
  };

  /** Official IAIB week: today + previous 6 calendar days. */
  L.weekRange = (today) => ({ start: U.addDays(today, -6), end: today });
  L.inRange = (sessions, a, b) => sessions.filter((s) => s.date >= a && s.date <= b);

  L.subjectTotals = function (sessions) {
    const t = {};
    sessions.forEach((s) => {
      const o = t[s.subject] || (t[s.subject] = { minutes: 0, count: 0, confSum: 0 });
      o.minutes += s.minutes; o.count++; o.confSum += s.confidence;
    });
    Object.values(t).forEach((o) => (o.avgConf = o.confSum / o.count));
    return t;
  };

  L.goalProgress = function (totalMinutes, goalHours) {
    const completed = totalMinutes / 60;
    const remaining = Math.max(goalHours - completed, 0);
    const pct = goalHours > 0 ? (completed / goalHours) * 100 : 0;
    return { goalHours, completed, remaining, pct, barPct: Math.min(pct, 100), achieved: goalHours > 0 && completed >= goalHours };
  };

  L.weakestSubject = function (sessions) {
    const t = L.subjectTotals(sessions);
    let best = null;
    Object.keys(t).forEach((s) => {
      if (!best || t[s].avgConf < best.avgConf || (t[s].avgConf === best.avgConf && t[s].minutes < best.minutes)) best = { subject: s, avgConf: t[s].avgConf, minutes: t[s].minutes };
    });
    return best;
  };

  L.dailyMinutes = function (sessions, today, days) {
    const out = [];
    for (let i = days - 1; i >= 0; i--) {
      const d = U.addDays(today, -i);
      out.push({ date: d, minutes: sessions.filter((s) => s.date === d).reduce((a, s) => a + s.minutes, 0) });
    }
    return out;
  };

  L.stats = function (sessions, goalHours, today) {
    const { start, end } = L.weekRange(today);
    const week = L.inRange(sessions, start, end);
    const totalMin = week.reduce((a, s) => a + s.minutes, 0);
    const subj = L.subjectTotals(week);
    let most = null;
    Object.keys(subj).forEach((s) => { if (!most || subj[s].minutes > most.minutes) most = { subject: s, minutes: subj[s].minutes }; });
    const prev = L.inRange(sessions, U.addDays(today, -13), U.addDays(today, -7));
    return {
      start, end, week, totalMin, count: week.length,
      avgConf: week.length ? week.reduce((a, s) => a + s.confidence, 0) / week.length : null,
      subj, most, weakest: L.weakestSubject(sessions),
      goal: L.goalProgress(totalMin, goalHours),
      daily: L.dailyMinutes(sessions, today, 7),
      activeDays: new Set(week.map((s) => s.date)).size,
      prevMin: prev.reduce((a, s) => a + s.minutes, 0)
    };
  };

  L.lastStudied = function (sessions) {
    const last = {};
    sessions.forEach((s) => { if (!last[s.subject] || s.date > last[s.subject]) last[s.subject] = s.date; });
    return last;
  };

  L.streak = function (sessions, today) {
    const days = new Set(sessions.map((s) => s.date));
    let cur = days.has(today) ? today : days.has(U.addDays(today, -1)) ? U.addDays(today, -1) : null;
    let n = 0;
    while (cur && days.has(cur)) { n++; cur = U.addDays(cur, -1); }
    return { days: n, studiedToday: days.has(today) };
  };

  /** Smart alerts. Each subject appears at most once per alert type. */
  L.alerts = function (sessions, goalHours, today) {
    const out = [];
    const st = L.stats(sessions, goalHours, today);
    const last = L.lastStudied(sessions);
    Object.keys(last)
      .map((sub) => ({ sub, days: U.diffDays(last[sub], today) }))
      .filter((x) => x.days >= L.INACTIVE_DAYS)
      .sort((a, b) => b.days - a.days || a.sub.localeCompare(b.sub))
      .forEach((x) => out.push({ type: 'inactivity', level: 'warn', subject: x.sub, days: x.days, text: `You haven't studied ${x.sub} for ${x.days} days. Time to revise it!` }));

    if (st.goal.achieved) out.push({ type: 'goal', level: 'success', text: "Congratulations! You've achieved your weekly study goal!" });
    else out.push({ type: 'goal', level: 'info', text: `You're ${U.hoursText(st.goal.remaining)} short of this week's target.` });

    L.extras(sessions, st, last, today).forEach((t) => out.push({ type: 'insight', level: 'tip', text: t }));
    return out;
  };

  L.extras = function (sessions, st, last, today) {
    const t = [];
    if (!sessions.length) return t;
    const all = L.subjectTotals(sessions);
    const studied = Object.keys(all);
    if (studied.length >= 2 && st.week.length) {
      let least = null;
      studied.forEach((s) => { const m = (st.subj[s] || { minutes: 0 }).minutes; if (!least || m < least.m) least = { s, m }; });
      t.push(`${least.s} received the least study time this week (${U.minutesText(least.m)}).`);
    }
    const low = studied.filter((s) => all[s].avgConf <= 2.5).sort((a, b) => all[a].avgConf - all[b].avgConf)[0];
    if (low) t.push(`${low} needs revision: your average confidence is ${all[low].avgConf.toFixed(1)}/5.`);
    const d = st.activeDays;
    t.push(d >= 5 ? `Great consistency: you studied on ${d} of the last 7 days.` : d >= 3 ? `Good effort: you studied on ${d} of the last 7 days. Aim for 5 or more.` : d >= 1 ? `You studied on only ${d} of the last 7 days. Try short daily sessions to build a habit.` : 'You have not studied in the last 7 days. Start with a short 20-minute session today.');
    if (st.prevMin > 0) {
      const ch = Math.round(((st.totalMin - st.prevMin) / st.prevMin) * 100);
      t.push(ch > 0 ? `Weekly improvement: you studied ${ch}% more than in the previous 7 days.` : ch < 0 ? `You studied ${Math.abs(ch)}% less than in the previous 7 days.` : 'Your study time is the same as the previous 7 days.');
    }
    const target = low || Object.keys(last).sort((a, b) => last[a] < last[b] ? -1 : 1)[0];
    if (target) t.push(`Today's suggestion: spend 30 minutes on ${target}.`);
    return t;
  };

  L.coach = function (sessions, goalHours, today) {
    if (!sessions.length) return ['Add your first study session and your coach will start giving recommendations based on your real data.'];
    const st = L.stats(sessions, goalHours, today);
    const all = L.subjectTotals(sessions);
    const studied = Object.keys(all);
    const r = [];
    if (st.week.length && studied.length >= 2) {
      let least = null;
      studied.forEach((s) => { const m = (st.subj[s] || { minutes: 0 }).minutes; if (!least || m < least.m) least = { s, m }; });
      r.push(`${least.s} received the least study time this week. Schedule it soon.`);
    }
    studied.filter((s) => all[s].avgConf <= 3 && all[s].count >= 2).sort((a, b) => all[a].avgConf - all[b].avgConf).slice(0, 2)
      .forEach((s) => r.push(`Your ${s} confidence is relatively low (${all[s].avgConf.toFixed(1)}/5). Consider revising it.`));
    const g = st.goal;
    if (g.achieved) r.push('Weekly target achieved. Keep the momentum or raise your goal.');
    else if (g.pct >= 70) r.push(`You are close to achieving your weekly target. Only ${U.hoursText(g.remaining)} to go!`);
    else if (g.pct < 30 && sessions.length) r.push(`You have completed ${Math.round(g.pct)}% of your weekly target. A focused session today will help.`);
    if (st.most && st.totalMin > 0) {
      const share = Math.round((st.most.minutes / st.totalMin) * 100);
      if (share >= 50 && studied.length > 1) r.push(`${st.most.subject} takes ${share}% of your study time. Balance it with other subjects.`);
    }
    const s = L.streak(sessions, today);
    if (s.days >= 2) r.push(`You are on a ${s.days}-day streak. ${s.studiedToday ? 'Nice work today!' : 'Study today to keep it alive.'}`);
    if (!r.length) r.push('Your study pattern looks balanced. Keep logging sessions for sharper advice.');
    return r.slice(0, 5);
  };

  /* ---------- CSV ---------- */
  const HEAD = ['id', 'date', 'subject', 'topic', 'minutes', 'confidence'];
  const q = (v) => { v = String(v ?? ''); if (/^[=+\-@]/.test(v)) v = "'" + v; return /[",\n\r]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; };
  L.toCSV = (sessions) => [HEAD.join(',')].concat(L.sortNewest(sessions).map((s) => [s.id, s.date, s.subject, s.topic, s.minutes, s.confidence].map(q).join(','))).join('\r\n');

  L.parseCSVText = function (text) {
    const rows = []; let row = [], f = '', inQ = false;
    text = text.replace(/^\uFEFF/, '');
    for (let i = 0; i < text.length; i++) {
      const c = text[i];
      if (inQ) { if (c === '"') { if (text[i + 1] === '"') { f += '"'; i++; } else inQ = false; } else f += c; }
      else if (c === '"') inQ = true;
      else if (c === ',') { row.push(f); f = ''; }
      else if (c === '\n' || c === '\r') { if (c === '\r' && text[i + 1] === '\n') i++; row.push(f); rows.push(row); row = []; f = ''; }
      else f += c;
    }
    if (f !== '' || row.length) { row.push(f); rows.push(row); }
    return rows.filter((r) => r.some((x) => x.trim() !== ''));
  };

  L.importCSV = function (text, today) {
    const res = { valid: [], errors: [], total: 0 };
    const rows = L.parseCSVText(text);
    if (!rows.length) { res.errors.push('The file is empty.'); return res; }
    const head = rows[0].map((h) => h.trim().toLowerCase());
    const idx = {}; HEAD.forEach((h) => (idx[h] = head.indexOf(h)));
    const need = ['date', 'subject', 'minutes', 'confidence'].filter((h) => idx[h] < 0);
    if (need.length) { res.errors.push('Missing required column(s): ' + need.join(', ') + '.'); return res; }
    rows.slice(1).forEach((r, i) => {
      res.total++;
      const get = (h) => (idx[h] >= 0 && r[idx[h]] !== undefined ? r[idx[h]].trim() : '');
      let topic = get('topic'); if (/^'[=+\-@]/.test(topic)) topic = topic.slice(1);
      const v = L.validate({ date: get('date'), subject: get('subject'), topic, minutes: get('minutes'), confidence: get('confidence') }, today);
      if (!v.ok) res.errors.push(`Row ${i + 2}: ` + Object.values(v.errors)[0]);
      else res.valid.push({ id: get('id') || null, ...v.clean });
    });
    return res;
  };

  /* ---------- Sample data (fictional) ---------- */
  L.sampleSessions = function (today) {
    const rows = [
      [0, 'Mathematics', 'Quadratic equations', 60, 4], [0, 'English', 'Essay writing', 30, 3],
      [1, 'Computer Science', 'Arrays and loops', 45, 4], [1, 'Mathematics', 'Trigonometry basics', 50, 3],
      [2, 'Social Science', 'Indian Constitution', 40, 3], [2, 'Mathematics', 'Algebra revision', 35, 4],
      [3, 'English', 'Grammar: tenses', 25, 4], [4, 'Science', 'Chemical reactions', 55, 2],
      [5, 'Hindi', 'Vyakaran', 30, 3], [5, 'Sanskrit', 'Shabd roop', 20, 2],
      [6, 'Science', 'Light: reflection', 45, 2], [8, 'Mathematics', 'Geometry', 40, 4],
      [9, 'Social Science', 'Resources and development', 35, 3], [10, 'Sanskrit', 'Dhatu roop', 25, 2]
    ];
    return rows.map((r, i) => ({ id: 'sample-' + (i + 1), date: U.addDays(today, -r[0]), subject: r[1], topic: r[2], minutes: r[3], confidence: r[4], createdAt: i, sample: true }));
  };

  globalThis.Logic = L;
})();
