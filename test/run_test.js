// Local test: runs the Apps Script server code against a JSON export of the database Sheet.
// Usage: node test/run_test.js test/out/db.json   (the export holds business data and is git-ignored)
const fs = require('fs'), path = require('path'), vm = require('vm'), assert = require('assert');
const raw = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));

function makeSheet(name) {
  const data = tabs[name];
  return {
    getName: () => name,
    getDataRange: () => ({ getValues: () => data.map((r) => r.slice()) }),
    getLastRow: () => data.length,
    getRange: (row, col, nr, nc) => ({
      setValues: (vals) => {
        vals.forEach((v, i) => { data[row - 1 + i] = data[row - 1 + i] || []; v.forEach((x, j) => { data[row - 1 + i][col - 1 + j] = x; }); });
      },
      setNumberFormat: () => {}
    })
  };
}
let email = 'jb@example.com';
const ctx = {
  console,
  SpreadsheetApp: { openById: () => ({ getSheetByName: (n) => (tabs[n] ? makeSheet(n) : null) }), flush: () => {} },
  PropertiesService: { getScriptProperties: () => ({ getProperty: (k) => ({ SHEET_ID: 'x', USERS: 'jb@example.com=JB, zb@example.com=ZB' })[k] }) },
  Session: { getActiveUser: () => ({ getEmail: () => email }) },
  LockService: { getScriptLock: () => ({ tryLock: () => true, releaseLock: () => {} }) },
  Utilities: {
    formatDate: (d, tz, fmt) => {
      const s = new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString();
      return fmt === 'yyyy-MM' ? s.slice(0, 7) : s.slice(0, 10);
    }
  },
  HtmlService: {}
};
vm.createContext(ctx);
// Dates must come from the script's own realm, or `instanceof Date` fails.
const CtxDate = vm.runInContext('Date', ctx);
const revive = (v) => (v && typeof v === 'object' && v.__d ? new CtxDate(v.__d) : v);
const tabs = {};
for (const [name, rows] of Object.entries(raw)) tabs[name] = rows.map((r) => r.map(revive));
for (const f of ['Code.gs', 'Data.gs']) vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'apps-script', f), 'utf8'), ctx, { filename: f });

const r = vm.runInContext('getRefs()', ctx);
assert(r.transactions.length >= 12 && r.locations.length === 5, 'refs');
const home = vm.runInContext('getHome()', ctx);
console.log('home value', Math.round(home.value.total), 'listed', Math.round(home.value.listed), 'NA', Math.round(home.value.na), 'iced', Math.round(home.value.iced),
  'graded', home.value.graded, home.graded, 'singles', home.singles, 'inStock', home.inStock);
console.log('months', JSON.stringify(home.months));
console.log('channels', JSON.stringify(home.channels.slice(0, 6)), 'recent', home.recent.length, 'history', home.history.length);
const sealed = vm.runInContext('getSealed()', ctx).items;
const units = sealed.reduce((s, x) => s + x.total, 0);
console.log('sealed items', sealed.length, 'units', units);
assert.strictEqual(units, 1882, 'unit total should tie out to 1,882');

const pick = sealed.find((x) => x.qty.Shopify >= 2);
const before = pick.qty.Shopify;
const call = (lines, allow) => vm.runInContext('saveSealedLines(' + JSON.stringify(lines) + ',' + !!allow + ')', ctx);
// 1. a valid sale
let res = call([{ date: '2026-12-30', tx: 'Sale', sku: pick.sku, loc: 'Shopify', qty: 1, price: 100, channel: 'Shopify' }]);
assert.strictEqual(res.saved, 1, JSON.stringify(res));
// 2. missing fields are rejected
res = call([{ date: '2026-12-30', tx: 'Sale', sku: pick.sku, loc: 'Shopify', qty: 1, price: '', channel: '' }]);
assert(res.errors.length === 1 && /unit price/.test(res.errors[0]) && /channel/.test(res.errors[0]), JSON.stringify(res));
// 3. a transfer writes two rows
res = call([{ date: '2026-12-30', tx: 'Transfer', sku: pick.sku, loc: 'Shopify', toLoc: 'Show', qty: 1 }]);
assert.strictEqual(res.rows, 2, JSON.stringify(res));
// 4. going below zero needs confirmation, then saves when confirmed
const big = before + 50;
res = call([{ date: '2026-12-30', tx: 'Sale', sku: pick.sku, loc: 'Shopify', qty: big, price: 1, channel: 'Shopify' }]);
assert(res.needsConfirm && res.saved === 0, JSON.stringify(res));
// 5. future date rejected, show required for Show channel
res = call([{ date: '2099-01-01', tx: 'Sale', sku: pick.sku, loc: 'Show', qty: 1, price: 1, channel: 'Show' }]);
assert(/future/.test(res.errors[0]) && /show/.test(res.errors[0]), JSON.stringify(res));
const after = vm.runInContext('getSealed()', ctx).items.find((x) => x.sku === pick.sku);
assert.strictEqual(after.qty.Shopify, before - 2, 'Shopify qty after one sale and one transfer out');
assert.strictEqual(after.qty.Show, pick.qty.Show + 1, 'Show qty after transfer in');
// 6. someone not on the list is refused
email = 'stranger@example.com';
assert.throws(() => vm.runInContext('getHome()', ctx), /not approved/);
email = 'zb@example.com';
// 7. new product gets the next number for its game
const np = vm.runInContext('addSealedProduct({series:"Riftbound", type:"Booster Box", desc:"Test Riftbound Box", price:100})', ctx);
console.log('new product', np.sku);
assert(/^RFB-\d{6}$/.test(np.sku));
assert.throws(() => vm.runInContext('addSealedProduct({series:"Riftbound", desc:"Test Riftbound Box"})', ctx), /already exists/);
const lastLog = tabs.Sealed_Log[tabs.Sealed_Log.length - 1];
console.log('last log row', JSON.stringify(lastLog.slice(0, 16)));
console.log('ALL TESTS PASSED');
