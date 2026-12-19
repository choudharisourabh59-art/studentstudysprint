globalThis.__tests = [];
globalThis.test = (name, fn) => __tests.push({ name, fn });
globalThis.eq = (a, b, msg) => { if (JSON.stringify(a) !== JSON.stringify(b)) throw new Error((msg || 'eq') + ': expected ' + JSON.stringify(b) + ' got ' + JSON.stringify(a)); };
globalThis.ok = (c, msg) => { if (!c) throw new Error(msg || 'assertion failed'); };
globalThis.runAll = () => __tests.map((t) => { try { t.fn(); return { name: t.name, pass: true }; } catch (e) { return { name: t.name, pass: false, err: e.message }; } });
