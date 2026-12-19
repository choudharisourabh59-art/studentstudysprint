require('../js/utils.js'); require('../js/logic.js'); require('./harness.js'); require('./tests.js');
const r = runAll(); let bad = 0;
r.forEach((x) => { console.log((x.pass ? 'PASS ' : 'FAIL ') + x.name + (x.err ? ' -> ' + x.err : '')); if (!x.pass) bad++; });
console.log(`\n${r.length - bad}/${r.length} passed`); process.exit(bad ? 1 : 0);
