const T = '2026-12-19';
const S = (daysAgo, subject, minutes, confidence = 3, extra = {}) => ({ id: U.uid(), date: U.addDays(T, -daysAgo), subject, topic: '', minutes, confidence, createdAt: 0, ...extra });
const base = { date: T, subject: 'Science', topic: 'Light', minutes: '30', confidence: '4' };

// ---- F1 validation
test('F1 valid session accepted', () => ok(Logic.validate(base, T).ok));
test('F1 blank fields rejected', () => { const v = Logic.validate({}, T); ok(v.errors.date && v.errors.subject && v.errors.minutes && v.errors.confidence); });
test('F1 zero minutes rejected', () => ok(Logic.validate({ ...base, minutes: '0' }, T).errors.minutes));
test('F1 negative minutes rejected', () => ok(Logic.validate({ ...base, minutes: '-5' }, T).errors.minutes));
test('F1 decimal / text minutes rejected', () => { ok(Logic.validate({ ...base, minutes: '2.5' }, T).errors.minutes); ok(Logic.validate({ ...base, minutes: 'abc' }, T).errors.minutes); });
test('F1 impossible date rejected', () => { ok(Logic.validate({ ...base, date: '2026-02-30' }, T).errors.date); ok(Logic.validate({ ...base, date: '2026-13-01' }, T).errors.date); });
test('F1 future date rejected, today accepted', () => { ok(Logic.validate({ ...base, date: '2026-12-20' }, T).errors.date); ok(Logic.validate({ ...base, date: T }, T).ok); });
test('F1 invalid subject rejected', () => ok(Logic.validate({ ...base, subject: 'Cooking' }, T).errors.subject));
test('F1 confidence out of range rejected', () => { ok(Logic.validate({ ...base, confidence: '0' }, T).errors.confidence); ok(Logic.validate({ ...base, confidence: '6' }, T).errors.confidence); });

// ---- Dates
test('date helpers handle month/year boundaries', () => { eq(U.addDays('2026-03-01', -1), '2026-02-28'); eq(U.addDays('2026-01-01', -1), '2025-12-31'); eq(U.diffDays('2026-12-16', T), 3); });
test('diffDays is DST-safe', () => eq(U.diffDays('2026-03-28', '2026-04-01'), 4));

// ---- F5 weekly window and calculations
test('F5 7-day window = today + previous 6 days', () => {
  const s = [S(0, 'Science', 60), S(6, 'Science', 60), S(7, 'Science', 600)];
  const st = Logic.stats(s, 10, T);
  eq(st.start, '2026-12-13'); eq(st.totalMin, 120); eq(st.count, 2);
});
test('F5 6 of 10 hours = 60%', () => { const g = Logic.goalProgress(360, 10); eq(g.completed, 6); eq(g.remaining, 4); eq(g.pct, 60); });
test('F5 exceeding goal caps bar but keeps hours', () => { const g = Logic.goalProgress(720, 10); eq(g.barPct, 100); eq(g.completed, 12); eq(g.remaining, 0); ok(g.achieved); eq(g.pct, 120); });

// ---- F6 alerts
test('F6 inactivity alert after 3 days, not before', () => {
  const a = Logic.alerts([S(3, 'Science', 30), S(2, 'Hindi', 30)], 10, T).filter((x) => x.type === 'inactivity');
  eq(a.length, 1); eq(a[0].text, "You haven't studied Science for 3 days. Time to revise it!");
});
test('F6 alert disappears after new session', () => {
  const s = [S(5, 'Science', 30)];
  eq(Logic.alerts(s, 10, T).filter((x) => x.type === 'inactivity').length, 1);
  s.push(S(0, 'Science', 20));
  eq(Logic.alerts(s, 10, T).filter((x) => x.type === 'inactivity').length, 0);
});
test('F6 no duplicate alert per subject', () => eq(Logic.alerts([S(5, 'Science', 30), S(6, 'Science', 30), S(8, 'Science', 30)], 10, T).filter((x) => x.type === 'inactivity').length, 1));
test('F6 remaining hours message', () => ok(Logic.alerts([S(0, 'Maths' && 'Science', 180)], 10, T).find((x) => x.type === 'goal').text === "You're 7 hours short of this week's target."));
test('F6 goal achieved message', () => eq(Logic.alerts([S(0, 'Science', 600)], 10, T).find((x) => x.type === 'goal').text, "Congratulations! You've achieved your weekly study goal!"));

// ---- Dashboard values
test('weakest and most studied subjects', () => {
  const s = [S(0, 'Science', 20, 2), S(1, 'Hindi', 90, 4), S(10, 'Hindi', 500, 5)];
  const st = Logic.stats(s, 10, T);
  eq(st.weakest.subject, 'Science'); eq(st.most.subject, 'Hindi'); eq(st.most.minutes, 90);
});
test('empty data does not break stats', () => { const st = Logic.stats([], 10, T); eq(st.totalMin, 0); eq(st.avgConf, null); eq(st.weakest, null); eq(st.most, null); });

// ---- Streak
test('streak counts consecutive days', () => { eq(Logic.streak([S(0, 'Science', 5), S(1, 'Hindi', 5), S(2, 'Hindi', 5), S(4, 'Hindi', 5)], T).days, 3); eq(Logic.streak([S(1, 'Hindi', 5)], T).days, 1); eq(Logic.streak([S(3, 'Hindi', 5)], T).days, 0); });

// ---- F4 filters
test('F4 filters combine', () => {
  const s = [S(0, 'Science', 30, 3, { topic: 'Light' }), S(1, 'Hindi', 30, 3, { topic: 'Poem' }), S(10, 'Science', 30, 3, { topic: 'Light waves' })];
  eq(Logic.filter(s, { subject: 'Science' }).length, 2);
  eq(Logic.filter(s, { from: U.addDays(T, -2), to: T }).length, 2);
  eq(Logic.filter(s, { q: 'light', subject: 'Science', from: U.addDays(T, -2) }).length, 1);
  eq(Logic.filter(s, { q: 'hindi' }).length, 1);
});
test('F2 newest first', () => eq(Logic.sortNewest([S(5, 'Science', 5), S(0, 'Hindi', 5), S(2, 'Hindi', 5)]).map((x) => x.date), [T, U.addDays(T, -2), U.addDays(T, -5)]));

// ---- CSV
test('CSV round trip with commas and quotes', () => {
  const s = [{ id: 'a1', date: T, subject: 'Science', topic: 'He said "hi", ok', minutes: 30, confidence: 4, createdAt: 0 }];
  const r = Logic.importCSV(Logic.toCSV(s), T);
  eq(r.errors.length, 0); eq(r.valid[0].topic, 'He said "hi", ok'); eq(r.valid[0].id, 'a1');
});
test('CSV import rejects invalid rows and bad headers', () => {
  const r = Logic.importCSV('date,subject,topic,minutes,confidence\n2026-12-19,Science,a,30,4\n2099-01-01,Science,b,30,4\n2026-12-19,Science,c,-3,4', T);
  eq(r.valid.length, 1); eq(r.errors.length, 2);
  ok(Logic.importCSV('foo,bar\n1,2', T).errors[0].startsWith('Missing'));
});
test('CSV formula injection is neutralised on export and restored on import', () => {
  const s = [{ id: 'x', date: T, subject: 'Science', topic: '=SUM(1)', minutes: 5, confidence: 3 }];
  const csv = Logic.toCSV(s); ok(csv.includes("'=SUM(1)"));
  eq(Logic.importCSV(csv, T).valid[0].topic, '=SUM(1)');
});

// ---- Samples
test('sample data is valid, labelled and triggers inactivity', () => {
  const s = Logic.sampleSessions(T);
  ok(s.every((x) => x.sample && Logic.validate(x, T).ok));
  ok(Logic.alerts(s, 10, T).some((x) => x.type === 'inactivity'));
});
