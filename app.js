/* StudySprint UI. Vanilla JS, hash router, Chart.js for charts. */
(function () {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = U.esc;
  const main = $('#main');

  const S = { sessions: Store.getSessions(), goal: Store.getGoal(), settings: Store.getSettings(), exams: Store.getExams() };
  let TODAY = U.today();

  /* ---------- icons ---------- */
  const IC = {
    dash: '<path d="M3 3h7v9H3zM14 3h7v5h-7zM14 12h7v9h-7zM3 16h7v5H3z"/>',
    add: '<circle cx="12" cy="12" r="9"/><path d="M12 8v8M8 12h8"/>',
    history: '<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5M12 7v5l3 2"/>',
    analytics: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
    goals: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
    insights: '<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-4 10.5c.7.7 1 1.4 1 2.5h6c0-1.1.3-1.8 1-2.5A6 6 0 0 0 12 3z"/>',
    timer: '<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2 2M9 2h6"/>',
    exams: '<rect x="3" y="4" width="18" height="17" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>',
    settings: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M2 12h3M19 12h3M4.9 19.1L7 17M17 7l2.1-2.1"/>',
    more: '<circle cx="5" cy="12" r="1.5"/><circle cx="12" cy="12" r="1.5"/><circle cx="19" cy="12" r="1.5"/>',
    moon: '<path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    book: '<path d="M4 4h10a4 4 0 0 1 4 4v12H8a4 4 0 0 1-4-4zM4 16a4 4 0 0 1 4-4h10"/>',
    star: '<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/>',
    flame: '<path d="M12 22c4 0 7-2.8 7-7 0-4-3-6-4-10-3 2-4 4-4 6-1-1-2-2-2-4-3 2-4 5-4 8 0 4 3 7 7 7z"/>',
    warn: '<path d="M12 3l10 18H2zM12 10v5M12 18v.5"/>',
    trophy: '<path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0zM7 6H4a3 3 0 0 0 3 4M17 6h3a3 3 0 0 1-3 4"/>',
    target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4"/>'
  };
  const ic = (n) => `<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${IC[n] || ''}</svg>`;

  const PAGES = [
    { id: 'dashboard', label: 'Dashboard', short: 'Home', icon: 'dash' },
    { id: 'add', label: 'Add Study Session', short: 'Add', icon: 'add' },
    { id: 'history', label: 'Study History', short: 'History', icon: 'history' },
    { id: 'analytics', label: 'Analytics', short: 'Stats', icon: 'analytics' },
    { id: 'goals', label: 'Goals', short: 'Goals', icon: 'goals' },
    { id: 'insights', label: 'Smart Insights', short: 'Insights', icon: 'insights' },
    { id: 'timer', label: 'Focus Timer', short: 'Timer', icon: 'timer' },
    { id: 'exams', label: 'Exam Countdown', short: 'Exams', icon: 'exams' },
    { id: 'settings', label: 'Settings', short: 'Settings', icon: 'settings' }
  ];
  const SUBJ_COLORS = { Mathematics: '#6366f1', Science: '#10b981', English: '#f59e0b', Hindi: '#ef4444', Sanskrit: '#8b5cf6', 'Social Science': '#0ea5e9', 'Computer Science': '#14b8a6', Other: '#94a3b8' };

  /* ---------- persistence ---------- */
  const saveSessions = () => { if (!Store.setSessions(S.sessions)) toast('Could not save to browser storage (storage full or blocked).', 'error'); };
  const saveExams = () => { if (!Store.setExams(S.exams)) toast('Could not save exams.', 'error'); };

  /* ---------- toast & modal ---------- */
  function toast(msg, type = 'success') {
    const t = document.createElement('div');
    t.className = 'toast ' + type; t.textContent = msg; t.setAttribute('role', type === 'error' ? 'alert' : 'status');
    $('#toasts').appendChild(t);
    setTimeout(() => t.remove(), type === 'error' ? 5500 : 3200);
  }
  let modalCancel = null;
  function openModal(html, onCancel) {
    closeModal();
    const root = $('#modal-root');
    root.innerHTML = `<div class="overlay"><div class="modal" role="dialog" aria-modal="true">${html}</div></div>`;
    modalCancel = onCancel || null;
    $('.overlay', root).addEventListener('mousedown', (e) => { if (e.target.classList.contains('overlay')) closeModal(true); });
    const f = $('input,select,button', root); if (f) f.focus();
    return $('.modal', root);
  }
  function closeModal(cancelled) {
    const cb = cancelled ? modalCancel : null;
    $('#modal-root').innerHTML = ''; modalCancel = null;
    if (cb) cb();
  }
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && $('#modal-root').firstChild) closeModal(true); });
  function confirmDialog(title, msg, okLabel = 'Confirm', danger = true) {
    return new Promise((res) => {
      const m = openModal(`<h2>${esc(title)}</h2><p>${esc(msg)}</p><div class="btn-row"><button class="btn" data-x="no">Cancel</button><button class="btn ${danger ? 'danger solid' : 'primary'}" data-x="yes">${esc(okLabel)}</button></div>`, () => res(false));
      $('[data-x=no]', m).onclick = () => closeModal(true);
      $('[data-x=yes]', m).onclick = () => { modalCancel = null; closeModal(); res(true); };
    });
  }

  /* ---------- charts ---------- */
  const charts = {};
  const destroyCharts = () => Object.keys(charts).forEach((k) => { charts[k].destroy(); delete charts[k]; });
  function mkChart(id, cfg) {
    const el = document.getElementById(id); if (!el) return;
    if (typeof Chart === 'undefined') { el.parentElement.innerHTML = '<p class="muted">Charts could not load (Chart.js CDN blocked or offline). All other features still work.</p>'; return; }
    const cs = getComputedStyle(document.documentElement);
    Chart.defaults.color = cs.getPropertyValue('--muted').trim();
    Chart.defaults.font.family = 'Inter, system-ui, sans-serif';
    cfg.options = Object.assign({ responsive: true, maintainAspectRatio: false }, cfg.options || {});
    charts[id] = new Chart(el, cfg);
  }
  const gridColor = () => getComputedStyle(document.documentElement).getPropertyValue('--grid').trim();
  const noData = (msg) => `<div class="empty muted"><p>${esc(msg)}</p></div>`;

  /* ---------- shared fragments ---------- */
  function statCard(label, value, sub, icon) {
    return `<div class="card stat"><div class="lbl">${ic(icon)}${esc(label)}</div><div class="val">${value}</div><div class="sub">${sub}</div></div>`;
  }
  function progressHTML(g) {
    return `<div class="kv"><div><b>${U.hoursText(g.goalHours).replace(' hours', ' h').replace(' hour', ' h')}</b><span>Weekly target</span></div><div><b>${(Math.round(g.completed * 100) / 100)} h</b><span>Completed</span></div><div><b>${(Math.round(g.remaining * 100) / 100)} h</b><span>Remaining</span></div></div>
    <div class="progress" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(g.barPct)}"><div data-w="${g.barPct}"></div></div>
    <p><b>${Math.round(g.pct)}%</b> completed${g.pct > 100 ? ' (goal exceeded!)' : ''}</p>`;
  }
  function animateBars() { requestAnimationFrame(() => requestAnimationFrame(() => $$('.progress>div[data-w]').forEach((b) => (b.style.width = b.dataset.w + '%')))); }
  function alertsHTML(list) {
    const icons = { warn: 'warn', success: 'trophy', info: 'target', tip: 'insights' };
    return `<ul class="alerts">${list.map((a) => `<li class="alert ${a.level}">${ic(icons[a.level])}<span>${esc(a.text)}</span></li>`).join('')}</ul>`;
  }
  const confDots = (n) => `<span class="conf" title="${Logic.CONF_LABELS[n]}">${[1, 2, 3, 4, 5].map((i) => `<i class="${i <= n ? 'f' : ''}"></i>`).join('')}<span class="small">&nbsp;${n}</span></span>`;
  function enabledSubjects(keep) {
    const list = Logic.SUBJECTS.filter((s) => S.settings.subjects.includes(s) || s === keep);
    return list;
  }

  /* ---------- session form ---------- */
  function sessionForm(p, s) {
    s = s || { date: TODAY, subject: '', topic: '', minutes: '', confidence: '' };
    return `<form id="${p}-form" novalidate autocomplete="off">
    <div class="form-grid">
      <div class="field"><label for="${p}-date">Date *</label><input type="date" id="${p}-date" name="date" max="${TODAY}" min="${Logic.MIN_DATE}" value="${esc(s.date)}"><span class="err" data-err="date"></span></div>
      <div class="field"><label for="${p}-subject">Subject *</label><select id="${p}-subject" name="subject"><option value="">Select a subject</option>${enabledSubjects(s.subject).map((x) => `<option ${x === s.subject ? 'selected' : ''}>${esc(x)}</option>`).join('')}</select><span class="err" data-err="subject"></span></div>
      <div class="field"><label for="${p}-topic">Topic (optional)</label><input id="${p}-topic" name="topic" maxlength="100" placeholder="e.g. Quadratic equations" value="${esc(s.topic)}"><span class="err" data-err="topic"></span></div>
      <div class="field"><label for="${p}-minutes">Minutes studied *</label><input id="${p}-minutes" name="minutes" type="number" inputmode="numeric" step="1" placeholder="e.g. 45" value="${esc(s.minutes)}"><span class="err" data-err="minutes"></span></div>
      <fieldset class="full"><legend>Confidence rating *</legend>
        <div class="rate-row">${[1, 2, 3, 4, 5].map((n) => `<input type="radio" name="confidence" id="${p}-c${n}" value="${n}" ${String(s.confidence) === String(n) ? 'checked' : ''}><label for="${p}-c${n}"><b>${n}</b><small>${Logic.CONF_LABELS[n]}</small></label>`).join('')}</div>
        <span class="err" data-err="confidence"></span></fieldset>
    </div></form>`;
  }
  function readForm(form) {
    const fd = new FormData(form);
    return { date: fd.get('date') || '', subject: fd.get('subject') || '', topic: fd.get('topic') || '', minutes: fd.get('minutes') ?? '', confidence: fd.get('confidence') || '' };
  }
  function showErrors(form, errors) {
    $$('[data-err]', form).forEach((e) => (e.textContent = ''));
    $$('.invalid', form).forEach((e) => { e.classList.remove('invalid'); e.removeAttribute('aria-invalid'); });
    let first = null;
    Object.keys(errors).forEach((k) => {
      const span = $(`[data-err=${k}]`, form); if (span) span.textContent = errors[k];
      const el = form.querySelector(`[name=${k}]`);
      if (el && el.tagName) { el.classList.add('invalid'); el.setAttribute('aria-invalid', 'true'); if (!first) first = el; }
    });
    if (first) first.focus();
  }

  /* ---------- pages ---------- */
  const pages = {};

  pages.dashboard = function () {
    const st = Logic.stats(S.sessions, S.goal, TODAY);
    const weak = st.weakest;
    const hasSample = S.sessions.some((s) => s.sample);
    main.innerHTML = `
    <header class="page-head"><div><h1>Dashboard</h1><p class="muted">Last 7 days: ${U.prettyShort(st.start)} – ${U.pretty(TODAY)}</p></div><a class="btn primary" href="#/add">${ic('add')} Add session</a></header>
    ${S.sessions.length === 0 ? `<div class="notice"><span><b>Welcome to StudySprint!</b> Add your first study session, or load clearly-labelled sample data to explore.</span><button class="btn sm" id="load-sample">Load sample data</button></div>` : ''}
    ${hasSample ? `<div class="notice"><span><span class="badge sample">SAMPLE</span> Fictional sample sessions are included.</span><button class="btn sm" id="rm-sample">Remove sample data</button></div>` : ''}
    <section class="cards" aria-label="Overview">
      ${statCard('Total Study Hours', (st.totalMin / 60).toFixed(1) + ' h', 'last 7 days', 'clock')}
      ${statCard('Study Sessions', st.count, 'last 7 days', 'book')}
      ${statCard('Average Confidence', st.avgConf == null ? '—' : st.avgConf.toFixed(1) + ' / 5', st.avgConf == null ? 'no sessions this week' : 'last 7 days', 'star')}
      ${statCard('Weekly Goal Progress', Math.round(st.goal.pct) + '%', `${(Math.round(st.goal.completed * 10) / 10)} of ${S.goal} h`, 'goals')}
      ${statCard('Weakest Subject', weak ? esc(weak.subject) : '—', weak ? 'avg confidence ' + weak.avgConf.toFixed(1) + ' / 5 (all records)' : 'no data yet', 'warn')}
      ${statCard('Most Studied Subject', st.most ? esc(st.most.subject) : '—', st.most ? U.minutesText(st.most.minutes) + ' this week' : 'no sessions this week', 'trophy')}
    </section>
    <section class="grid2">
      <div class="card"><h2>Study time by subject (last 7 days)</h2>${st.totalMin ? '<div class="chart-box"><canvas id="c-subj" aria-label="Bar chart of study minutes per subject"></canvas></div>' : noData('No study time recorded in the last 7 days.')}</div>
      <div class="card"><h2>Daily study activity</h2>${st.totalMin ? '<div class="chart-box"><canvas id="c-daily" aria-label="Daily study minutes"></canvas></div>' : noData('No study time recorded in the last 7 days.')}</div>
    </section>
    <section class="grid2">
      <div class="card"><h2>Weekly progress</h2>${progressHTML(st.goal)}<a href="#/goals" class="small">Change weekly goal →</a></div>
      <div class="card"><h2>Smart Insights</h2>${alertsHTML(Logic.alerts(S.sessions, S.goal, TODAY).slice(0, 6))}<p style="margin-top:.6rem"><a href="#/insights" class="small">See all insights →</a></p></div>
    </section>
    <section class="grid2">
      ${streakCard()}
      ${coachCard()}
    </section>`;
    drawSubjectChart('c-subj', st); drawDailyChart('c-daily', st.daily);
    animateBars();
    const ls = $('#load-sample'); if (ls) ls.onclick = loadSample;
    const rs = $('#rm-sample'); if (rs) rs.onclick = removeSample;
  };

  function streakCard() {
    const s = Logic.streak(S.sessions, TODAY);
    return `<div class="card"><h2>${ic('flame')} Study streak</h2><div class="val" style="font-size:2rem;font-weight:800">${s.days} day${s.days === 1 ? '' : 's'}</div><p class="muted">${s.days === 0 ? 'Log a session today to start a streak.' : s.studiedToday ? 'You studied today. Keep it going!' : 'Study today to keep your streak alive.'}</p></div>`;
  }
  function coachCard() {
    return `<div class="card"><h2>${ic('insights')} AI Study Coach <span class="badge">rule-based</span></h2><ul class="alerts">${Logic.coach(S.sessions, S.goal, TODAY).map((t) => `<li class="alert tip">${ic('insights')}<span>${esc(t)}</span></li>`).join('')}</ul></div>`;
  }

  function drawSubjectChart(id, st) {
    mkChart(id, { type: 'bar', data: { labels: Logic.SUBJECTS, datasets: [{ label: 'Minutes', data: Logic.SUBJECTS.map((s) => (st.subj[s] || { minutes: 0 }).minutes), backgroundColor: Logic.SUBJECTS.map((s) => SUBJ_COLORS[s]), borderRadius: 8 }] },
      options: { plugins: { legend: { display: false }, tooltip: { callbacks: { label: (c) => ' ' + U.minutesText(c.parsed.y) } } }, scales: { y: { beginAtZero: true, grid: { color: gridColor() }, title: { display: true, text: 'Minutes' } }, x: { grid: { display: false }, ticks: { maxRotation: 60, minRotation: 0, autoSkip: false, font: { size: 10 } } } } } });
  }
  function drawDailyChart(id, daily) {
    mkChart(id, { type: 'bar', data: { labels: daily.map((d) => U.weekday(d.date) + ' ' + U.prettyShort(d.date)), datasets: [{ label: 'Minutes', data: daily.map((d) => d.minutes), backgroundColor: '#6366f1aa', borderColor: '#6366f1', borderWidth: 1, borderRadius: 8 }] },
      options: { plugins: { legend: { display: false }, tooltip: { callbacks: { label: (c) => ' ' + U.minutesText(c.parsed.y) } } }, scales: { y: { beginAtZero: true, grid: { color: gridColor() }, title: { display: true, text: 'Minutes' } }, x: { grid: { display: false }, ticks: { font: { size: 10 } } } } } });
  }

  /* ---- Add ---- */
  pages.add = function () {
    main.innerHTML = `<header class="page-head"><div><h1>Add Study Session</h1><p class="muted">Log what you studied. Everything is saved in your browser.</p></div></header>
    <div class="grid2"><div class="card">${sessionForm('add')}<div class="btn-row"><button class="btn primary" id="add-save">Save session</button><button class="btn" id="add-reset" type="button">Reset</button></div></div>
    <div class="card"><h2>Recent sessions</h2><div id="recent"></div></div></div>`;
    const form = $('#add-form');
    const recent = () => {
      const r = Logic.sortNewest(S.sessions).slice(0, 5);
      $('#recent').innerHTML = r.length ? r.map((s) => `<div class="row"><div><b>${esc(s.subject)}</b><div class="small muted">${U.pretty(s.date)}${s.topic ? ' · ' + esc(s.topic) : ''}</div></div><div>${U.minutesText(s.minutes)}</div></div>`).join('') : '<p class="muted">Nothing logged yet.</p>';
    };
    recent();
    const submit = (e) => {
      e && e.preventDefault();
      const v = Logic.validate(readForm(form), TODAY);
      showErrors(form, v.errors);
      if (!v.ok) { toast('Please fix the highlighted fields.', 'error'); return; }
      S.sessions.push({ id: U.uid(), ...v.clean, createdAt: Date.now() });
      saveSessions();
      toast(`Saved ${U.minutesText(v.clean.minutes)} of ${v.clean.subject}.`);
      form.reset(); $('#add-date').value = TODAY; showErrors(form, {}); recent();
    };
    form.addEventListener('submit', submit);
    $('#add-save').onclick = submit;
    $('#add-reset').onclick = () => { form.reset(); $('#add-date').value = TODAY; showErrors(form, {}); };
  };

  /* ---- History ---- */
  const F = { subject: '', from: '', to: '', q: '' };
  let histLimit = 50;
  pages.history = function () {
    main.innerHTML = `<header class="page-head"><div><h1>Study History</h1><p class="muted" id="hist-count"></p></div><a class="btn primary" href="#/add">${ic('add')} Add session</a></header>
    <div class="card" style="margin-bottom:1rem"><div class="filters">
      <div class="field wide"><label for="f-q">Search topic or subject</label><input id="f-q" type="search" placeholder="Search…" value="${esc(F.q)}"></div>
      <div class="field"><label for="f-subject">Subject</label><select id="f-subject"><option value="">All subjects</option>${Logic.SUBJECTS.map((s) => `<option ${F.subject === s ? 'selected' : ''}>${s}</option>`).join('')}</select></div>
      <div class="field"><label for="f-from">Start date</label><input id="f-from" type="date" value="${F.from}"></div>
      <div class="field"><label for="f-to">End date</label><input id="f-to" type="date" value="${F.to}"></div>
      <button class="btn wide" id="f-clear">Clear filters</button></div>
      <p class="err" id="f-err" style="margin-top:.5rem"></p></div>
    <div class="card" id="hist-list"></div>`;
    const bind = (id, key, ev) => $(id).addEventListener(ev, (e) => { F[key] = e.target.value; histLimit = 50; drawHistory(); });
    bind('#f-q', 'q', 'input'); bind('#f-subject', 'subject', 'change'); bind('#f-from', 'from', 'change'); bind('#f-to', 'to', 'change');
    $('#f-clear').onclick = () => { Object.assign(F, { subject: '', from: '', to: '', q: '' }); histLimit = 50; pages.history(); };
    $('#hist-list').addEventListener('click', onHistClick);
    drawHistory();
  };
  function drawHistory() {
    const bad = F.from && F.to && F.from > F.to;
    $('#f-err').textContent = bad ? 'Start date is after end date.' : '';
    const all = Logic.sortNewest(S.sessions);
    const list = bad ? [] : Logic.filter(all, F);
    const filtered = F.subject || F.from || F.to || F.q.trim();
    $('#hist-count').textContent = filtered ? `${list.length} of ${all.length} record${all.length === 1 ? '' : 's'} match` : `${all.length} record${all.length === 1 ? '' : 's'}`;
    const box = $('#hist-list');
    if (!all.length) { box.innerHTML = `<div class="empty"><div class="big">📚</div><h2>No study sessions yet</h2><p class="muted">Add your first session to start tracking.</p><div class="btn-row center"><a class="btn primary" href="#/add">Add a session</a><button class="btn" id="load-sample">Load sample data</button></div></div>`; $('#load-sample').onclick = loadSample; return; }
    if (!list.length) { box.innerHTML = `<div class="empty"><div class="big">🔍</div><h2>No matching records</h2><p class="muted">Try changing or clearing your filters.</p></div>`; return; }
    const shown = list.slice(0, histLimit);
    box.innerHTML = `<table><thead><tr><th>Date</th><th>Subject</th><th>Topic</th><th>Duration</th><th>Confidence</th><th></th></tr></thead><tbody>${shown.map((s) => `<tr>
      <td data-label="Date">${U.pretty(s.date)}</td>
      <td data-label="Subject"><b>${esc(s.subject)}</b>${s.sample ? ' <span class="badge sample">SAMPLE</span>' : ''}</td>
      <td data-label="Topic">${s.topic ? esc(s.topic) : '<span class="muted">—</span>'}</td>
      <td data-label="Duration">${U.minutesText(s.minutes)}</td>
      <td data-label="Confidence">${confDots(s.confidence)}</td>
      <td class="act"><button class="btn sm" data-act="edit" data-id="${esc(s.id)}">Edit</button> <button class="btn sm danger" data-act="del" data-id="${esc(s.id)}">Delete</button></td></tr>`).join('')}</tbody></table>
      ${list.length > shown.length ? `<div class="btn-row center" style="margin-top:1rem"><button class="btn" data-act="more">Show more (${list.length - shown.length} left)</button></div>` : ''}`;
  }
  async function onHistClick(e) {
    const b = e.target.closest('[data-act]'); if (!b) return;
    if (b.dataset.act === 'more') { histLimit += 50; drawHistory(); return; }
    const s = S.sessions.find((x) => x.id === b.dataset.id); if (!s) return;
    if (b.dataset.act === 'edit') editSession(s);
    if (b.dataset.act === 'del') {
      const yes = await confirmDialog('Delete this session?', `${s.subject} · ${U.pretty(s.date)} · ${U.minutesText(s.minutes)}. This cannot be undone.`, 'Delete');
      if (yes) { S.sessions = S.sessions.filter((x) => x.id !== s.id); saveSessions(); toast('Session deleted.'); render(); }
    }
  }
  function editSession(s) {
    const m = openModal(`<h2>Edit study session</h2>${sessionForm('edit', s)}<div class="btn-row"><button class="btn" data-x="cancel">Cancel</button><button class="btn primary" data-x="save">Save changes</button></div>`);
    const form = $('#edit-form', m);
    const save = (e) => {
      e && e.preventDefault();
      const v = Logic.validate(readForm(form), TODAY);
      showErrors(form, v.errors);
      if (!v.ok) return;
      const i = S.sessions.findIndex((x) => x.id === s.id);
      if (i < 0) { closeModal(); return; }
      S.sessions[i] = { id: s.id, ...v.clean, createdAt: s.createdAt };
      saveSessions(); closeModal(); toast('Session updated.'); render();
    };
    form.addEventListener('submit', save);
    $('[data-x=save]', m).onclick = save; $('[data-x=cancel]', m).onclick = () => closeModal(true);
  }

  /* ---- Analytics ---- */
  pages.analytics = function () {
    const ss = S.sessions;
    const days = new Set(ss.map((s) => s.date)).size;
    const enough = ss.length >= 3 && days >= 2;
    const tot = Logic.subjectTotals(ss);
    const keys = Object.keys(tot);
    const total = ss.reduce((a, s) => a + s.minutes, 0);
    let most = null, least = null;
    keys.forEach((k) => { if (!most || tot[k].minutes > tot[most].minutes) most = k; if (!least || tot[k].minutes < tot[least].minutes) least = k; });
    const act30 = new Set(ss.filter((s) => s.date >= U.addDays(TODAY, -29)).map((s) => s.date)).size;
    const act7 = Logic.stats(ss, S.goal, TODAY).activeDays;
    main.innerHTML = `<header class="page-head"><div><h1>Analytics</h1><p class="muted">All-time statistics from your saved sessions.</p></div></header>
    ${!ss.length ? `<div class="card empty"><div class="big">📊</div><h2>No data to analyse yet</h2><p class="muted">Add study sessions to unlock analytics.</p><a class="btn primary" href="#/add">Add a session</a></div>` : `
    ${!enough ? `<div class="notice">Add at least 3 sessions across 2 different days to see trends and consistency.</div>` : ''}
    <section class="cards">
      ${statCard('Total Study Time', U.minutesText(total), ss.length + ' sessions', 'clock')}
      ${statCard('Most Studied', most && keys.length >= 1 ? esc(most) : '—', most ? U.minutesText(tot[most].minutes) : '', 'trophy')}
      ${statCard('Least Studied', keys.length >= 2 ? esc(least) : '—', keys.length >= 2 ? U.minutesText(tot[least].minutes) : 'needs 2+ subjects', 'warn')}
      ${statCard('Consistency (7 days)', enough ? act7 + ' / 7 days' : '—', enough ? Math.round((act7 / 7) * 100) + '% of days' : 'not enough data', 'flame')}
      ${statCard('Consistency (30 days)', enough ? act30 + ' / 30 days' : '—', enough ? Math.round((act30 / 30) * 100) + '% of days' : 'not enough data', 'flame')}
      ${statCard('Average Session', U.minutesText(total / ss.length), 'per session', 'book')}
    </section>
    <section class="grid2">
      <div class="card"><h2>Study time by subject</h2><div class="chart-box tall"><canvas id="a-subj"></canvas></div></div>
      <div class="card"><h2>Average confidence by subject</h2><div class="chart-box tall"><canvas id="a-conf"></canvas></div></div>
    </section>
    <section class="grid2">
      <div class="card"><h2>Daily study activity (last 14 days)</h2>${enough ? '<div class="chart-box"><canvas id="a-daily"></canvas></div>' : noData('Not enough data for a trend yet.')}</div>
      <div class="card"><h2>Weekly trend (last 6 weeks)</h2>${enough ? '<div class="chart-box"><canvas id="a-week"></canvas></div>' : noData('Not enough data for a trend yet.')}</div>
    </section>`}`;
    if (!ss.length) return;
    mkChart('a-subj', { type: 'doughnut', data: { labels: keys, datasets: [{ data: keys.map((k) => tot[k].minutes), backgroundColor: keys.map((k) => SUBJ_COLORS[k]), borderWidth: 2, borderColor: getComputedStyle(document.documentElement).getPropertyValue('--card').trim() }] }, options: { plugins: { legend: { position: 'bottom', labels: { boxWidth: 12 } }, tooltip: { callbacks: { label: (c) => ` ${c.label}: ${U.minutesText(c.parsed)}` } } } } });
    mkChart('a-conf', { type: 'bar', data: { labels: keys, datasets: [{ label: 'Avg confidence', data: keys.map((k) => +tot[k].avgConf.toFixed(2)), backgroundColor: keys.map((k) => SUBJ_COLORS[k]), borderRadius: 8 }] }, options: { plugins: { legend: { display: false } }, scales: { y: { min: 0, max: 5, ticks: { stepSize: 1 }, grid: { color: gridColor() }, title: { display: true, text: 'Confidence (1–5)' } }, x: { grid: { display: false }, ticks: { autoSkip: false, font: { size: 10 } } } } } });
    if (enough) {
      const d = Logic.dailyMinutes(ss, TODAY, 14);
      mkChart('a-daily', { type: 'line', data: { labels: d.map((x) => U.prettyShort(x.date)), datasets: [{ label: 'Minutes', data: d.map((x) => x.minutes), borderColor: '#6366f1', backgroundColor: '#6366f133', fill: true, tension: .3, pointRadius: 3 }] }, options: { plugins: { legend: { display: false } }, scales: { y: { beginAtZero: true, grid: { color: gridColor() }, title: { display: true, text: 'Minutes' } }, x: { grid: { display: false }, ticks: { maxTicksLimit: 7 } } } } });
      const w = [];
      for (let i = 5; i >= 0; i--) { const e = U.addDays(TODAY, -7 * i), s = U.addDays(e, -6); w.push({ label: U.prettyShort(s) + '–' + U.prettyShort(e), min: Logic.inRange(ss, s, e).reduce((a, x) => a + x.minutes, 0) }); }
      mkChart('a-week', { type: 'bar', data: { labels: w.map((x) => x.label), datasets: [{ label: 'Hours', data: w.map((x) => +(x.min / 60).toFixed(2)), backgroundColor: '#10b981', borderRadius: 8 }] }, options: { plugins: { legend: { display: false } }, scales: { y: { beginAtZero: true, grid: { color: gridColor() }, title: { display: true, text: 'Hours' } }, x: { grid: { display: false }, ticks: { font: { size: 10 } } } } } });
    }
  };

  /* ---- Goals ---- */
  function setGoal(v) {
    if (!Number.isFinite(v) || v <= 0) { toast('Goal must be greater than 0 hours.', 'error'); return false; }
    if (v > 168) { toast('A week only has 168 hours. Choose 168 or less.', 'error'); return false; }
    S.goal = Math.round(v * 10) / 10;
    if (!Store.setGoal(S.goal)) toast('Could not save goal.', 'error'); else toast(`Weekly goal set to ${S.goal} hours.`);
    return true;
  }
  pages.goals = function () {
    const st = Logic.stats(S.sessions, S.goal, TODAY);
    const presets = [5, 10, 15, 20];
    main.innerHTML = `<header class="page-head"><div><h1>Weekly Goal</h1><p class="muted">Week = today + previous 6 days (${U.pretty(st.start)} – ${U.pretty(TODAY)}).</p></div></header>
    <div class="grid2"><div class="card"><h2>Set your target</h2>
      <div class="chips" role="group" aria-label="Preset goals">${presets.map((p) => `<button class="chip ${S.goal === p ? 'on' : ''}" data-g="${p}">${p} hours</button>`).join('')}</div>
      <div class="field" style="margin-top:1rem"><label for="g-custom">Custom target (hours)</label><input id="g-custom" type="number" min="1" max="168" step="0.5" inputmode="decimal" placeholder="e.g. 12" value="${presets.includes(S.goal) ? '' : S.goal}"></div>
      <button class="btn primary" id="g-save">Save custom goal</button></div>
    <div class="card"><h2>This week</h2>${progressHTML(st.goal)}
      ${st.goal.achieved ? `<div class="alert success">${ic('trophy')}<span>Congratulations! You've achieved your weekly study goal!</span></div>` : ''}</div></div>`;
    $$('[data-g]').forEach((b) => (b.onclick = () => { if (setGoal(+b.dataset.g)) render(); }));
    $('#g-save').onclick = () => { const v = $('#g-custom').value.trim(); if (v === '') { toast('Enter a custom number of hours.', 'error'); return; } if (setGoal(Number(v))) render(); };
    animateBars();
  };

  /* ---- Insights ---- */
  pages.insights = function () {
    const al = Logic.alerts(S.sessions, S.goal, TODAY);
    main.innerHTML = `<header class="page-head"><div><h1>Smart Insights</h1><p class="muted">Calculated live from your saved sessions.</p></div></header>
    <div class="grid2"><div class="card"><h2>Reminders & alerts</h2>${alertsHTML(al.filter((a) => a.type !== 'insight'))}${al.some((a) => a.type === 'inactivity') ? '' : '<p class="muted small" style="margin-top:.6rem">No subject has been inactive for 3 or more days.</p>'}</div>
    <div class="card"><h2>Insights</h2>${S.sessions.length ? alertsHTML(al.filter((a) => a.type === 'insight')) : noData('Add study sessions to see insights.')}</div></div>
    <div class="grid2">${streakCard()}${coachCard()}</div>`;
  };

  /* ---- Timer ---- */
  const MODES = { focus: { label: 'Focus', sec: 1500 }, short: { label: 'Short break', sec: 300 }, long: { label: 'Long break', sec: 900 } };
  const T = { mode: 'focus', remaining: 1500, running: false, endAt: 0, iv: null };
  const fmtT = (s) => U.pad(Math.floor(s / 60)) + ':' + U.pad(s % 60);
  function tickT() {
    if (!T.running) return;
    T.remaining = Math.max(0, Math.ceil((T.endAt - Date.now()) / 1000));
    paintT();
    if (T.remaining <= 0) {
      T.running = false; clearInterval(T.iv); T.iv = null;
      const m = T.mode; T.remaining = MODES[m].sec; paintT();
      document.title = 'StudySprint — Smart Study Planner';
      if (m === 'focus') askLogFocus(); else toast(`${MODES[m].label} finished.`);
    }
  }
  function paintT() {
    const d = $('#t-face'); if (d) { d.textContent = fmtT(T.remaining); }
    const b = $('#t-toggle'); if (b) b.textContent = T.running ? 'Pause' : T.remaining < MODES[T.mode].sec ? 'Resume' : 'Start';
    document.title = T.running ? `${fmtT(T.remaining)} · StudySprint` : 'StudySprint — Smart Study Planner';
  }
  function askLogFocus() {
    const m = openModal(`<h2>Focus session complete 🎉</h2><p>Add this 25-minute session to your study history?</p>
      <div class="field"><label for="tl-subject">Subject *</label><select id="tl-subject"><option value="">Select a subject</option>${enabledSubjects().map((x) => `<option>${x}</option>`).join('')}</select></div>
      <div class="field"><label for="tl-topic">Topic (optional)</label><input id="tl-topic" maxlength="100"></div>
      <fieldset><legend>Confidence *</legend><div class="rate-row">${[1, 2, 3, 4, 5].map((n) => `<input type="radio" name="tlc" id="tl-c${n}" value="${n}"><label for="tl-c${n}"><b>${n}</b><small>${Logic.CONF_LABELS[n]}</small></label>`).join('')}</div></fieldset>
      <p class="err" id="tl-err"></p><div class="btn-row"><button class="btn" data-x="no">Don't add</button><button class="btn primary" data-x="yes">Add 25 min</button></div>`);
    $('[data-x=no]', m).onclick = () => closeModal(true);
    $('[data-x=yes]', m).onclick = () => {
      const c = $('input[name=tlc]:checked', m);
      const v = Logic.validate({ date: TODAY, subject: $('#tl-subject').value, topic: $('#tl-topic').value, minutes: 25, confidence: c ? c.value : '' }, TODAY);
      if (!v.ok) { $('#tl-err').textContent = Object.values(v.errors)[0]; return; }
      S.sessions.push({ id: U.uid(), ...v.clean, createdAt: Date.now() }); saveSessions(); closeModal(); toast('25-minute focus session added.'); render();
    };
  }
  pages.timer = function () {
    main.innerHTML = `<header class="page-head"><div><h1>Focus Timer</h1><p class="muted">Study time is only added after you confirm a finished focus session.</p></div></header>
    <div class="card" style="max-width:520px;margin:0 auto"><div class="chips center" role="group" aria-label="Timer mode">${Object.keys(MODES).map((k) => `<button class="chip ${T.mode === k ? 'on' : ''}" data-m="${k}">${MODES[k].label} · ${MODES[k].sec / 60} min</button>`).join('')}</div>
    <div class="timer-face" id="t-face" role="timer" aria-live="off">${fmtT(T.remaining)}</div>
    <div class="btn-row center"><button class="btn primary" id="t-toggle">Start</button><button class="btn" id="t-reset">Reset</button></div></div>`;
    paintT();
    $$('[data-m]').forEach((b) => (b.onclick = () => { T.mode = b.dataset.m; T.running = false; clearInterval(T.iv); T.iv = null; T.remaining = MODES[T.mode].sec; pages.timer(); }));
    $('#t-toggle').onclick = () => {
      if (T.running) { T.remaining = Math.max(0, Math.ceil((T.endAt - Date.now()) / 1000)); T.running = false; clearInterval(T.iv); T.iv = null; }
      else { if (T.remaining <= 0) T.remaining = MODES[T.mode].sec; T.endAt = Date.now() + T.remaining * 1000; T.running = true; T.iv = setInterval(tickT, 250); }
      paintT();
    };
    $('#t-reset').onclick = () => { T.running = false; clearInterval(T.iv); T.iv = null; T.remaining = MODES[T.mode].sec; paintT(); };
  };

  /* ---- Exams ---- */
  pages.exams = function () {
    const list = [...S.exams].sort((a, b) => (a.date < b.date ? -1 : 1));
    main.innerHTML = `<header class="page-head"><div><h1>Exam Countdown</h1><p class="muted">Track upcoming exams and days remaining.</p></div></header>
    <div class="grid2"><div class="card"><h2>Add an exam</h2><form id="ex-form" novalidate>
      <div class="field"><label for="ex-subject">Subject *</label><select id="ex-subject" name="subject"><option value="">Select a subject</option>${Logic.SUBJECTS.map((s) => `<option>${s}</option>`).join('')}</select><span class="err" data-err="subject"></span></div>
      <div class="field"><label for="ex-name">Exam name (optional)</label><input id="ex-name" name="name" maxlength="80" placeholder="e.g. Unit Test 2"></div>
      <div class="field"><label for="ex-date">Exam date *</label><input id="ex-date" name="date" type="date" min="${TODAY}"><span class="err" data-err="date"></span></div>
      <button class="btn primary" type="submit">Add exam</button></form></div>
    <div class="card"><h2>Upcoming exams</h2>${list.length ? list.map((e) => { const d = U.diffDays(TODAY, e.date); return `<div class="row"><div><b>${esc(e.subject)}</b>${e.name ? ' · ' + esc(e.name) : ''}<div class="small muted">${U.pretty(e.date)}</div></div><div style="text-align:right"><b>${d > 0 ? d + ' day' + (d === 1 ? '' : 's') + ' left' : d === 0 ? 'Today!' : 'Passed'}</b><div><button class="btn sm danger" data-del="${esc(e.id)}">Remove</button></div></div></div>`; }).join('') : '<p class="muted">No exams added yet.</p>'}</div></div>`;
    const form = $('#ex-form');
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const f = new FormData(form), err = {};
      const subject = f.get('subject'), date = f.get('date');
      if (!subject || !Logic.SUBJECTS.includes(subject)) err.subject = 'Please select a subject.';
      if (!date) err.date = 'Please choose the exam date.'; else if (!U.parse(date)) err.date = 'This date does not exist.'; else if (date < TODAY) err.date = 'Exam date cannot be in the past.';
      showErrors(form, err);
      if (Object.keys(err).length) return;
      S.exams.push({ id: U.uid(), subject, date, name: String(f.get('name') || '').trim() }); saveExams(); toast('Exam added.'); render();
    });
    $$('[data-del]').forEach((b) => (b.onclick = async () => { if (await confirmDialog('Remove this exam?', 'It will be removed from your countdown.', 'Remove')) { S.exams = S.exams.filter((x) => x.id !== b.dataset.del); saveExams(); render(); } }));
  };

  /* ---- Settings ---- */
  function loadSample() {
    const have = new Set(S.sessions.map((s) => s.id));
    const add = Logic.sampleSessions(TODAY).filter((s) => !have.has(s.id));
    if (!add.length) { toast('Sample data is already loaded.', 'error'); return; }
    S.sessions = S.sessions.concat(add); saveSessions(); toast(`Added ${add.length} sample sessions. Your own records were not touched.`); render();
  }
  async function removeSample() {
    if (!(await confirmDialog('Remove sample data?', 'Only the fictional sample sessions are removed. Your own sessions stay.', 'Remove'))) return;
    S.sessions = S.sessions.filter((s) => !s.sample); saveSessions(); toast('Sample data removed.'); render();
  }
  function download(name, text, type) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([text], { type })); a.download = name; document.body.appendChild(a); a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  }
  pages.settings = function () {
    const hasSample = S.sessions.some((s) => s.sample);
    main.innerHTML = `<header class="page-head"><div><h1>Settings</h1><p class="muted">${Store.persistent ? 'Data is stored only in this browser (localStorage).' : '⚠ Browser storage is blocked. Data will be lost when you close this tab.'}</p></div></header>
    <div class="grid2"><div class="card"><h2>Appearance</h2><div class="chips"><button class="chip ${S.settings.theme === 'light' ? 'on' : ''}" data-th="light">☀ Light</button><button class="chip ${S.settings.theme === 'dark' ? 'on' : ''}" data-th="dark">🌙 Dark</button></div></div>
    <div class="card"><h2>Weekly study goal</h2><div class="field"><label for="s-goal">Hours per week</label><input id="s-goal" type="number" min="1" max="168" step="0.5" value="${S.goal}"></div><button class="btn primary" id="s-goal-save">Save goal</button></div></div>
    <div class="card" style="margin-bottom:1rem"><h2>Subject preferences</h2><p class="muted small">Choose which subjects appear in the Add Session form. Existing records are never hidden.</p>
      <div class="check-grid">${Logic.SUBJECTS.map((s) => `<label><input type="checkbox" data-sub="${s}" ${S.settings.subjects.includes(s) ? 'checked' : ''} ${s === 'Other' ? 'disabled' : ''}>${s}</label>`).join('')}</div></div>
    <div class="grid2"><div class="card"><h2>Export / Import</h2><div class="btn-row"><button class="btn" id="s-export">Export CSV</button><label class="btn" for="s-import" style="margin:0">Import CSV</label><input id="s-import" type="file" accept=".csv,text/csv" hidden></div>
      <p class="muted small">Import validates every row. Invalid rows are skipped and reported; existing records are kept.</p></div>
    <div class="card"><h2>Data</h2><div class="btn-row"><button class="btn" id="s-sample">Load sample data</button>${hasSample ? '<button class="btn" id="s-rmsample">Remove sample data</button>' : ''}<button class="btn danger" id="s-clear">Clear all study data</button></div>
      <p class="muted small">Clear removes all sessions and exams. Theme, goal and subject choices are kept.</p></div></div>`;
    $$('[data-th]').forEach((b) => (b.onclick = () => { S.settings.theme = b.dataset.th; Store.setSettings(S.settings); applyTheme(); render(); }));
    $('#s-goal-save').onclick = () => { const v = $('#s-goal').value.trim(); if (v === '') return toast('Enter a goal in hours.', 'error'); setGoal(Number(v)); };
    $$('[data-sub]').forEach((c) => (c.onchange = () => {
      const set = new Set(S.settings.subjects); c.checked ? set.add(c.dataset.sub) : set.delete(c.dataset.sub); set.add('Other');
      S.settings.subjects = Logic.SUBJECTS.filter((s) => set.has(s)); Store.setSettings(S.settings);
    }));
    $('#s-export').onclick = () => { if (!S.sessions.length) return toast('Nothing to export yet.', 'error'); download(`studysprint-${TODAY}.csv`, Logic.toCSV(S.sessions), 'text/csv;charset=utf-8'); toast('CSV exported.'); };
    $('#s-import').onchange = (e) => {
      const file = e.target.files[0]; e.target.value = ''; if (!file) return;
      if (file.size > 2 * 1024 * 1024) return toast('File is too large (max 2 MB).', 'error');
      const r = new FileReader();
      r.onerror = () => toast('Could not read the file.', 'error');
      r.onload = () => {
        const res = Logic.importCSV(String(r.result), TODAY);
        const have = new Set(S.sessions.map((s) => s.id)); let added = 0, dup = 0;
        res.valid.forEach((v) => {
          if (v.id && have.has(v.id)) { dup++; return; }
          const id = v.id && !have.has(v.id) ? v.id : U.uid(); have.add(id);
          S.sessions.push({ id, date: v.date, subject: v.subject, topic: v.topic, minutes: v.minutes, confidence: v.confidence, createdAt: Date.now() }); added++;
        });
        if (added) saveSessions();
        openModal(`<h2>Import result</h2><p><b>${added}</b> imported, <b>${dup}</b> duplicate(s) skipped, <b>${res.errors.length}</b> invalid row(s) rejected.</p>${res.errors.length ? `<ul class="small">${res.errors.slice(0, 8).map((x) => `<li>${esc(x)}</li>`).join('')}${res.errors.length > 8 ? `<li>…and ${res.errors.length - 8} more</li>` : ''}</ul>` : ''}<div class="btn-row"><button class="btn primary" data-x="ok">OK</button></div>`);
        $('[data-x=ok]').onclick = () => { closeModal(); render(); };
      };
      r.readAsText(file);
    };
    $('#s-sample').onclick = loadSample;
    const rs = $('#s-rmsample'); if (rs) rs.onclick = removeSample;
    $('#s-clear').onclick = async () => {
      if (!(await confirmDialog('Clear ALL study data?', 'Every session and exam will be permanently deleted from this browser. Export a CSV first if you want a backup.', 'Delete everything'))) return;
      S.sessions = []; S.exams = []; saveSessions(); saveExams(); toast('All study data cleared.'); render();
    };
  };

  /* ---------- shell / router ---------- */
  function applyTheme() {
    document.documentElement.dataset.theme = S.settings.theme;
    $('#theme-btn').innerHTML = ic(S.settings.theme === 'dark' ? 'sun' : 'moon');
    const m = document.querySelector('meta[name=theme-color]'); if (m) m.content = S.settings.theme === 'dark' ? '#0e1118' : '#4f46e5';
  }
  function buildNav() {
    $('#sidebar').innerHTML = `<div class="brand"><span class="logo">S</span><span>StudySprint</span></div>${PAGES.map((p) => `<a class="nav-link" href="#/${p.id}" data-p="${p.id}">${ic(p.icon)}<span>${p.label}</span></a>`).join('')}<div class="side-foot"><button class="btn sm" id="side-theme" style="width:100%">Toggle theme</button></div>`;
    const bn = PAGES.slice(0, 4);
    $('#bottom-nav').innerHTML = bn.map((p) => `<a href="#/${p.id}" data-p="${p.id}">${ic(p.icon)}<span>${p.short}</span></a>`).join('') + `<button id="more-btn" aria-haspopup="dialog">${ic('more')}<span>More</span></button>`;
    $('#more-btn').onclick = () => {
      const m = openModal(`<h2>More</h2><div class="more-list">${PAGES.slice(4).map((p) => `<a class="nav-link" href="#/${p.id}">${ic(p.icon)}<span>${p.label}</span></a>`).join('')}</div>`);
      $$('a', m).forEach((a) => a.addEventListener('click', () => closeModal()));
    };
    const toggle = () => { S.settings.theme = S.settings.theme === 'dark' ? 'light' : 'dark'; Store.setSettings(S.settings); applyTheme(); render(); };
    $('#side-theme').onclick = toggle; $('#theme-btn').onclick = toggle;
  }
  const current = () => { const id = location.hash.replace(/^#\/?/, '') || 'dashboard'; return pages[id] ? id : 'dashboard'; };
  function render() {
    destroyCharts();
    const id = current();
    $$('[data-p]').forEach((a) => a.classList.toggle('active', a.dataset.p === id));
    try { pages[id](); } catch (e) { console.error(e); main.innerHTML = '<div class="card"><h2>Something went wrong</h2><p class="muted">Please refresh the page. Your saved data is safe.</p></div>'; }
  }
  window.addEventListener('hashchange', () => { render(); window.scrollTo(0, 0); });
  function checkDay() { const t = U.today(); if (t !== TODAY) { TODAY = t; render(); } }
  setInterval(checkDay, 60000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) checkDay(); });
  window.addEventListener('storage', (e) => { if (e.key === Store.K.sessions) { S.sessions = Store.getSessions(); render(); } });

  buildNav(); applyTheme(); render();
  Store.warnings.forEach((w) => toast(w, 'error'));
})();
