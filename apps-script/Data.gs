/**
 * Reading and writing the database Sheet.
 * Tab and column names match the "Trio Inventory System (database)" Sheet.
 * Columns are found by header name, so reordering columns in the Sheet is safe.
 */

var TAB = {
  library: 'Sealed_Library', log: 'Sealed_Log', graded: 'Graded_Cards', gradedLog: 'Graded_Log',
  singles: 'Singles_Counts', prices: 'Price_History', series: 'Ref_Series', tx: 'Ref_Transactions',
  channels: 'Ref_Channels', shows: 'Ref_Shows', locations: 'Ref_Locations', lists: 'Ref_Lists', people: 'People'
};

var LOG_HEADERS = ['Log ID', 'Date', 'Transaction', 'SKU', 'Location', 'Qty', 'Signed Qty', 'Unit Price', 'Channel',
  'Source', 'Show', 'Buyer or Seller', 'Entered By', 'Entered At', 'Notes', 'Counts In Qty', 'Legacy SKU',
  'Legacy Transaction', 'Legacy Channel', 'Legacy Update Type', 'Legacy Description'];

var LOCATIONS = ['Show', 'Shopify', 'TCGP', 'NA', 'Iced'];
var NEEDS_PRICE = ['Sale', 'Purchase', 'Trade-In', 'Trade-Out'];
var NEEDS_CHANNEL = ['Sale', 'Trade-Out'];
var NEEDS_SOURCE = ['Purchase', 'Trade-In'];

var db_ = {
  open: function () { return SpreadsheetApp.openById(settings_().sheetId); }
};

/** Reads a whole tab into { headers, index, rows } where rows are arrays (row 2 onward). */
function readTab_(ss, name) {
  var sh = ss.getSheetByName(name);
  if (!sh) throw new Error('Tab "' + name + '" is missing from the database Sheet.');
  var values = sh.getDataRange().getValues();
  var headers = values.shift().map(function (h) { return String(h).trim(); });
  var index = {};
  headers.forEach(function (h, i) { index[h] = i; });
  return { sheet: sh, headers: headers, index: index, rows: values.filter(function (r) { return r.join('') !== ''; }) };
}

function col_(tab, name) {
  if (!(name in tab.index)) throw new Error('Column "' + name + '" is missing from ' + tab.sheet.getName() + '.');
  return tab.index[name];
}

function iso_(d) {
  if (!(d instanceof Date) || isNaN(d)) return '';
  return Utilities.formatDate(d, 'America/New_York', 'yyyy-MM-dd');
}

function num_(v) { var n = Number(v); return isNaN(n) ? 0 : n; }

// ---------------------------------------------------------------- reference lists

function getRefs() {
  return guard_(function () { return refs_(db_.open()); });
}

function refs_(ss) {
  var series = readTab_(ss, TAB.series), tx = readTab_(ss, TAB.tx), ch = readTab_(ss, TAB.channels);
  var shows = readTab_(ss, TAB.shows), locs = readTab_(ss, TAB.locations), lists = readTab_(ss, TAB.lists);
  var people = readTab_(ss, TAB.people);
  var listCol = function (name) {
    return lists.rows.map(function (r) { return r[col_(lists, name)]; }).filter(function (v) { return v !== ''; }).map(String);
  };
  return {
    series: series.rows.map(function (r) {
      return { name: String(r[col_(series, 'Series')]), code: String(r[col_(series, 'Code')]), focus: String(r[col_(series, 'Focus')]) };
    }),
    transactions: tx.rows.map(function (r) {
      return { name: String(r[col_(tx, 'Transaction')]), direction: String(r[col_(tx, 'Direction')]),
        appliesTo: String(r[col_(tx, 'Applies To')]), pickable: String(r[col_(tx, 'Pickable')]) === 'Yes' };
    }),
    channels: ch.rows.map(function (r) {
      return { name: String(r[col_(ch, 'Name')]), kind: String(r[col_(ch, 'Kind')]), status: String(r[col_(ch, 'Status')]) };
    }),
    shows: shows.rows.map(function (r) { return String(r[col_(shows, 'Show')]); }),
    locations: locs.rows.map(function (r) { return String(r[col_(locs, 'Location')]); }),
    productTypes: listCol('Product Type'),
    eras: listCol('Era'),
    people: people.rows.map(function (r) { return String(r[col_(people, 'Name')]); })
  };
}

function directionMap_(ss) {
  var map = {};
  refs_(ss).transactions.forEach(function (t) { map[t.name] = t.direction; });
  return map;
}

// ---------------------------------------------------------------- sealed quantities

/** Quantity per "SKU|Location", from log rows where Counts In Qty = Y. Always read fresh. */
function sealedQty_(log) {
  var q = {};
  var cS = col_(log, 'SKU'), cL = col_(log, 'Location'), cQ = col_(log, 'Signed Qty'), cC = col_(log, 'Counts In Qty');
  log.rows.forEach(function (r) {
    if (String(r[cC]) !== 'Y') return;
    var k = r[cS] + '|' + r[cL];
    q[k] = (q[k] || 0) + num_(r[cQ]);
  });
  return q;
}

function latestPrices_(ss, itemType) {
  var ph = readTab_(ss, TAB.prices);
  var cD = col_(ph, 'Date'), cT = col_(ph, 'Item Type'), cK = col_(ph, 'Key (SKU / Cert / Total)'),
    cP = col_(ph, 'Price'), cC = col_(ph, 'Confidence'), cS = col_(ph, 'Source');
  var out = {};
  ph.rows.forEach(function (r) {
    if (String(r[cT]) !== itemType) return;
    if (/^Listing price|^Show list/.test(String(r[cS]))) return; // market prices only
    var k = String(r[cK]), d = r[cD];
    if (!out[k] || d > out[k].dateObj) out[k] = { dateObj: d, date: iso_(d), price: num_(r[cP]), confidence: String(r[cC]) };
  });
  Object.keys(out).forEach(function (k) { delete out[k].dateObj; });
  return out;
}

/** Sealed library with live quantities per location. */
function sealedItems_(ss) {
  var lib = readTab_(ss, TAB.library), log = readTab_(ss, TAB.log);
  var q = sealedQty_(log), market = latestPrices_(ss, 'Sealed');
  return lib.rows.map(function (r) {
    var sku = String(r[col_(lib, 'SKU')]);
    var item = {
      sku: sku, legacy: String(r[col_(lib, 'Legacy SKU')]), series: String(r[col_(lib, 'Series')]),
      type: String(r[col_(lib, 'Product Type')]), desc: String(r[col_(lib, 'Description')]), era: String(r[col_(lib, 'Era')]),
      upc: String(r[col_(lib, 'UPC')]), price: num_(r[col_(lib, 'Listing Price')]), cost: r[col_(lib, 'Avg Cost')] === '' ? null : num_(r[col_(lib, 'Avg Cost')]),
      link: String(r[col_(lib, 'TCGplayer Link')]), qty: {}, total: 0
    };
    LOCATIONS.forEach(function (l) { item.qty[l] = q[sku + '|' + l] || 0; item.total += item.qty[l]; });
    var active = item.total - item.qty.Iced;
    item.status = item.total === 0 ? 'Sold Out' : active === 0 ? 'Iced Only' : item.qty.NA === active ? 'Not Assigned' : 'In-Stock';
    item.market = market[sku] || null;
    item.value = item.total * (item.market ? item.market.price : item.price);
    return item;
  });
}

function getSealed() {
  return guard_(function () {
    var ss = db_.open();
    return { items: sealedItems_(ss), refs: refs_(ss) };
  });
}

// ---------------------------------------------------------------- home

function getHome() {
  return guard_(function () {
    var ss = db_.open();
    var items = sealedItems_(ss);
    var val = { listed: 0, na: 0, iced: 0 };
    items.forEach(function (it) {
      var p = it.market ? it.market.price : it.price;
      val.listed += (it.qty.Show + it.qty.Shopify + it.qty.TCGP) * p;
      val.na += it.qty.NA * p;
      val.iced += it.qty.Iced * p;
    });
    var g = readTab_(ss, TAB.graded);
    var graded = { value: 0, count: 0, noPrice: 0 };
    g.rows.forEach(function (r) {
      if (String(r[col_(g, 'Status')]) !== 'In Stock') return;
      graded.count++;
      var p = num_(r[col_(g, 'Price')]);
      graded.value += p;
      if (!p) graded.noPrice++;
    });
    var s = readTab_(ss, TAB.singles), cD = col_(s, 'Count Date');
    var latest = s.rows.reduce(function (m, r) { return r[cD] > m ? r[cD] : m; }, new Date(0));
    var singles = { value: 0, cards: 0, sections: 0, under10: 0, date: iso_(latest) };
    var bySection = {};
    s.rows.forEach(function (r) {
      if (r[cD].getTime && r[cD].getTime() === latest.getTime()) {
        singles.value += num_(r[col_(s, 'Total Value')]);
        singles.cards += num_(r[col_(s, 'Cards')]);
        var key = r[col_(s, 'Series')] + '|' + r[col_(s, 'Section')];
        if (!bySection[key]) bySection[key] = { era: String(r[col_(s, 'Era')]), cards: 0 };
        bySection[key].cards += num_(r[col_(s, 'Cards')]);
      }
    });
    Object.keys(bySection).forEach(function (k) {
      singles.sections++;
      if (bySection[k].era !== 'Modern' && bySection[k].cards < 10) singles.under10++;
    });

    var log = readTab_(ss, TAB.log);
    var cT = col_(log, 'Transaction'), cDt = col_(log, 'Date'), cQ = col_(log, 'Signed Qty'), cCh = col_(log, 'Channel');
    var now = new Date(), months = [], byMonth = {}, byChannel = {};
    for (var i = 11; i >= 0; i--) {
      var m = new Date(now.getFullYear(), now.getMonth() - i, 1);
      var key = Utilities.formatDate(m, 'America/New_York', 'yyyy-MM');
      months.push(key); byMonth[key] = 0;
    }
    log.rows.forEach(function (r) {
      if (String(r[cT]) !== 'Sale' || !(r[cDt] instanceof Date)) return;
      var k = Utilities.formatDate(r[cDt], 'America/New_York', 'yyyy-MM'), u = Math.abs(num_(r[cQ]));
      if (k in byMonth) byMonth[k] += u;
      var ch = String(r[cCh]) || 'Other';
      byChannel[ch] = (byChannel[ch] || 0) + u;
    });
    var recent = log.rows.filter(function (r) { return r[cDt] instanceof Date && String(r[cT]) !== 'Opening Balance'; })
      .sort(function (a, b) { return b[cDt] - a[cDt] || num_(b[0]) - num_(a[0]); }).slice(0, 6)
      .map(function (r) {
        return { date: iso_(r[cDt]), tx: String(r[cT]), channel: String(r[cCh] || r[col_(log, 'Source')] || ''),
          sku: String(r[col_(log, 'SKU')]), desc: String(r[col_(log, 'Legacy Description')] || ''), qty: num_(r[cQ]) };
      });
    var names = {};
    items.forEach(function (it) { names[it.sku] = it.desc; });
    recent.forEach(function (x) { if (names[x.sku]) x.desc = names[x.sku]; });

    var ph = readTab_(ss, TAB.prices), history = [];
    ph.rows.forEach(function (r) {
      if (String(r[col_(ph, 'Item Type')]) === 'Total' && String(r[col_(ph, 'Key (SKU / Cert / Total)')]) === 'Total') {
        history.push({ date: iso_(r[col_(ph, 'Date')]), value: num_(r[col_(ph, 'Price')]) });
      }
    });
    history.sort(function (a, b) { return a.date < b.date ? -1 : 1; });
    var total = val.listed + val.na + val.iced + graded.value + singles.value;

    var lastPrice = ph.rows.reduce(function (m, r) {
      var d = r[col_(ph, 'Date')], src = String(r[col_(ph, 'Source')]);
      return d instanceof Date && !/snapshot|migration|Show list/i.test(src) && d > m ? d : m;
    }, new Date(0));

    return {
      value: { total: total, listed: val.listed, na: val.na, iced: val.iced, graded: graded.value, singles: singles.value },
      graded: graded, singles: singles, inStock: items.filter(function (it) { return it.total > 0; }).length,
      months: months.map(function (k) { return { month: k, units: byMonth[k] }; }),
      channels: Object.keys(byChannel).map(function (k) { return { channel: k, units: byChannel[k] }; })
        .sort(function (a, b) { return b.units - a.units; }),
      recent: recent, history: history, lastPriceDate: lastPrice.getTime() > 0 ? iso_(lastPrice) : ''
    };
  });
}

// ---------------------------------------------------------------- saving sealed updates

/**
 * Saves update lines to Sealed_Log.
 * Saves take turns (script lock), quantities are re-read inside the lock before every save,
 * and a save that would take a location below zero is held back until the user confirms.
 * line: { date, tx, sku, loc, toLoc, qty, price, channel, source, show, who, notes }
 */
function saveSealedLines(lines, allowNegative) {
  return guard_(function (user) {
    var lock = LockService.getScriptLock();
    if (!lock.tryLock(30000)) throw new Error('Another save is in progress. Try again in a few seconds.');
    try {
      var ss = db_.open();
      var dir = directionMap_(ss);
      var lib = readTab_(ss, TAB.library), skus = {};
      lib.rows.forEach(function (r) { skus[String(r[col_(lib, 'SKU')])] = String(r[col_(lib, 'Description')]); });
      var log = readTab_(ss, TAB.log);
      var qty = sealedQty_(log);                     // fresh read, inside the lock
      var nextId = log.rows.reduce(function (m, r) { return Math.max(m, num_(r[0])); }, 0) + 1;
      var errors = [], warnings = [], out = [], now = new Date();
      var today = iso_(now);

      (lines || []).forEach(function (ln, i) {
        var n = i + 1, problems = validateLine_(ln, dir, skus, today);
        if (problems.length) { errors.push('Line ' + n + ': ' + problems.join(', ')); return; }
        var q = Math.abs(num_(ln.qty));
        var moves = [];
        if (ln.tx === 'Transfer') {
          moves.push({ loc: ln.loc, signed: -q, note: 'Transfer to ' + ln.toLoc });
          moves.push({ loc: ln.toLoc, signed: q, note: 'Transfer from ' + ln.loc });
        } else if (ln.tx === 'Correction') {
          moves.push({ loc: ln.loc, signed: num_(ln.qty), note: '' });
        } else {
          moves.push({ loc: ln.loc, signed: num_(dir[ln.tx]) * q, note: '' });
        }
        moves.forEach(function (mv) {
          var key = ln.sku + '|' + mv.loc, after = (qty[key] || 0) + mv.signed;
          if (after < 0) warnings.push('Line ' + n + ': ' + ln.sku + ' at ' + mv.loc + ' would go to ' + after + ' (has ' + (qty[key] || 0) + ').');
          qty[key] = after;
          var row = {};
          row['Log ID'] = nextId++; row['Date'] = new Date(ln.date + 'T12:00:00'); row['Transaction'] = ln.tx;
          row['SKU'] = ln.sku; row['Location'] = mv.loc; row['Qty'] = ln.tx === 'Correction' ? num_(ln.qty) : q;
          row['Signed Qty'] = mv.signed; row['Unit Price'] = ln.price === '' || ln.price == null ? '' : num_(ln.price);
          row['Channel'] = ln.channel || ''; row['Source'] = ln.source || ''; row['Show'] = ln.show || '';
          row['Buyer or Seller'] = ln.who || ''; row['Entered By'] = user.initials; row['Entered At'] = now;
          row['Notes'] = [mv.note, ln.notes || ''].filter(String).join('; '); row['Counts In Qty'] = 'Y';
          out.push(log.headers.map(function (h) { return h in row ? row[h] : ''; }));
        });
      });

      if (errors.length) return { saved: 0, errors: errors, warnings: [] };
      if (warnings.length && !allowNegative) return { saved: 0, errors: [], warnings: warnings, needsConfirm: true };
      if (out.length) {
        log.sheet.getRange(log.sheet.getLastRow() + 1, 1, out.length, log.headers.length).setValues(out);
        SpreadsheetApp.flush();
      }
      return { saved: (lines || []).length, rows: out.length, errors: [], warnings: warnings };
    } finally {
      lock.releaseLock();
    }
  });
}

function validateLine_(ln, dir, skus, today) {
  var p = [];
  if (!ln.date) p.push('date'); else if (ln.date > today) p.push('date is in the future');
  if (!ln.tx || !(ln.tx in dir)) p.push('transaction');
  if (ln.tx === 'Opening Balance') p.push('Opening Balance is set by the system');
  if (!ln.sku || !skus[ln.sku]) p.push('item (SKU not found)');
  if (LOCATIONS.indexOf(ln.loc) < 0) p.push('location');
  if (ln.tx === 'Transfer' && (LOCATIONS.indexOf(ln.toLoc) < 0 || ln.toLoc === ln.loc)) p.push('transfer-to location');
  var q = num_(ln.qty);
  if (ln.tx === 'Correction' ? q === 0 : !(q > 0)) p.push('quantity');
  if (NEEDS_PRICE.indexOf(ln.tx) >= 0 && (ln.price === '' || ln.price == null || isNaN(Number(ln.price)))) p.push('unit price');
  if (NEEDS_CHANNEL.indexOf(ln.tx) >= 0 && !ln.channel) p.push('channel');
  if (NEEDS_SOURCE.indexOf(ln.tx) >= 0 && !ln.source) p.push('source');
  if (ln.channel === 'Show' && !ln.show) p.push('show');
  return p;
}

// ---------------------------------------------------------------- new sealed product

/** Adds a product to Sealed_Library with the next SKU for its game. p: { series, type, desc, era, upc, price, link } */
function addSealedProduct(p) {
  return guard_(function () {
    var lock = LockService.getScriptLock();
    if (!lock.tryLock(30000)) throw new Error('Another save is in progress. Try again in a few seconds.');
    try {
      var ss = db_.open();
      var refs = refs_(ss);
      var s = refs.series.filter(function (x) { return x.name === p.series; })[0];
      if (!s) throw new Error('Pick a series.');
      if (!String(p.desc || '').trim()) throw new Error('Enter a description.');
      var lib = readTab_(ss, TAB.library), cD = col_(lib, 'Description'), cS = col_(lib, 'SKU');
      var dupe = lib.rows.some(function (r) {
        return String(r[cD]).trim().toLowerCase() === String(p.desc).trim().toLowerCase() && String(r[col_(lib, 'Series')]) === p.series;
      });
      if (dupe) throw new Error('A product with this description already exists in ' + p.series + '.');
      var max = lib.rows.reduce(function (m, r) {
        var x = String(r[cS]).match(/-(\d{6})$/); return x ? Math.max(m, Number(x[1])) : m;
      }, 0);
      var sku = s.code + '-' + ('000000' + (max + 1)).slice(-6);
      var row = lib.sheet.getLastRow() + 1;
      var q = function (loc) {
        return '=SUMIFS(Sealed_Log!$G:$G,Sealed_Log!$D:$D,$A' + row + ',Sealed_Log!$E:$E,"' + loc + '",Sealed_Log!$P:$P,"Y")';
      };
      var v = {};
      v['SKU'] = sku; v['Legacy SKU'] = ''; v['Series'] = p.series; v['Product Type'] = p.type || ''; v['Description'] = String(p.desc).trim();
      v['Era'] = p.era || ''; v['UPC'] = String(p.upc || ''); v['Listing Price'] = p.price === '' || p.price == null ? '' : num_(p.price);
      v['Avg Cost'] = ''; v['TCGplayer Link'] = p.link || '';
      v['Show'] = q('Show'); v['Shopify'] = q('Shopify'); v['TCGP'] = q('TCGP'); v['NA'] = q('NA'); v['Iced'] = q('Iced');
      v['Total'] = '=SUM(K' + row + ':O' + row + ')';
      v['Status'] = '=IF(P' + row + '=0,"Sold Out",IF(P' + row + '-O' + row + '=0,"Iced Only",IF(N' + row + '=P' + row + '-O' + row + ',"Not Assigned","In-Stock")))';
      v['Notes'] = 'Added in the app';
      lib.sheet.getRange(row, col_(lib, 'UPC') + 1).setNumberFormat('@');
      lib.sheet.getRange(row, 1, 1, lib.headers.length).setValues([lib.headers.map(function (h) { return h in v ? v[h] : ''; })]);
      SpreadsheetApp.flush();
      return { sku: sku };
    } finally {
      lock.releaseLock();
    }
  });
}
