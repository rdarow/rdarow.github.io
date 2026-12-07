/* RPN Tracker core: file reading, PFMEA parsing, ranking and comparison. No page code in here. */
var RPN = (function () {
  "use strict";
  var RATINGS = ["s", "o", "d", "sr", "or", "dr"];
  var TEXT = ["fn", "mode", "effect", "cls", "cause", "controls", "ctype", "action", "resp", "plan", "taken", "actual"];
  var LABEL = { fn: "Process Function", mode: "Failure Mode", effect: "Effect", s: "Si", cls: "Class", cause: "Cause", o: "Oi", controls: "Controls", ctype: "Control Type", d: "Di", rpni: "RPNi", action: "Recommended Action", resp: "Responsibility", plan: "Planned Completion Date", taken: "Actions Taken", actual: "Actual Completion Date", sr: "Sr", or: "Or", dr: "Dr", rpnr: "RPNr" };
  var ORDER = ["fn", "mode", "effect", "s", "cls", "cause", "o", "controls", "ctype", "d", "rpni", "action", "resp", "plan", "taken", "actual", "sr", "or", "dr", "rpnr"];

  var cut = { high: 100, crit: 200 };
  function setCut(c) { cut = goodCut(c) || { high: 100, crit: 200 }; }
  function goodCut(c) { return c && Number.isInteger(c.high) && Number.isInteger(c.crit) && c.high >= 1 && c.high < c.crit && c.crit <= 1000 ? { high: c.high, crit: c.crit } : null; }

  /* ---------- scoring ---------- */
  function rating(v) { if (v === "" || v == null) return null; var n = Number(v); return Number.isInteger(n) && n >= 1 && n <= 10 ? n : null; }
  function posNum(v) { if (v === "" || v == null) return null; var n = Number(v); return isFinite(n) && n > 0 && n <= 1000 ? n : null; }
  function initial(it) { return it.s && it.o && it.d ? it.s * it.o * it.d : it.rpni || null; }
  function revised(it) { return it.sr && it.or && it.dr ? it.sr * it.or * it.dr : it.rpnr || null; }
  function current(it) { var r = revised(it); return r == null ? initial(it) : r; }
  function now3(it) { return it.sr && it.or && it.dr ? [it.sr, it.or, it.dr] : revised(it) != null ? [null, null, null] : [it.s, it.o, it.d]; }
  function band(n) { return n == null ? "none" : n >= cut.crit ? "crit" : n >= cut.high ? "high" : "ok"; }
  function rank(items) {
    return items.map(function (it, i) { return [it, i]; }).sort(function (a, b) {
      return (current(b[0]) || 0) - (current(a[0]) || 0) || (b[0].s || 0) - (a[0].s || 0) || a[1] - b[1];
    }).map(function (x) { return x[0]; });
  }
  function stats(items) {
    var c = items.map(current).filter(function (n) { return n != null; }), i0 = 0, r0 = 0, nr = 0;
    items.forEach(function (it) { var a = initial(it), b = revised(it); if (a && b != null) { i0 += a; r0 += b; nr++; } });
    return { total: items.length, crit: c.filter(function (n) { return band(n) === "crit"; }).length, high: c.filter(function (n) { return band(n) === "high"; }).length,
      avg: c.length ? Math.round(c.reduce(function (a, b) { return a + b; }, 0) / c.length) : null, revised: nr, cut: i0 ? Math.round((1 - r0 / i0) * 100) : null };
  }

  /* ---------- headers ---------- */
  function norm(v) { return String(v == null ? "" : v).toLowerCase().replace(/[^a-z0-9]+/g, " ").trim(); }
  function field(v) {
    var t = norm(v).replace(/^\d+ (?=[a-z])/, ""); if (!t || t.length > 90) return null;
    var rev = /\b(new|revised|final|resulting|after)\b/.test(t), b = t.replace(/\b(new|revised|final|resulting|after|initial|current|rating|ranking|score)\b/g, "").replace(/\s+/g, " ").trim();
    if (/^rpn ?i$/.test(b)) return "rpni"; if (/^rpn ?r$/.test(b)) return "rpnr";
    if (/^(rpn|risk priority number)( rpn)?$/.test(b)) return rev ? "rpnr" : "rpni";
    if (/^(sr|s r|severity sr|sev r)$/.test(b)) return "sr"; if (/^(or|o r|occurrence or|occ r)$/.test(b)) return "or"; if (/^(dr|d r|detection dr|det r)$/.test(b)) return "dr";
    if (/^(s|si|s i|sev|severity)( s| si)?$/.test(b)) return rev ? "sr" : "s";
    if (/^(o|oi|o i|occ|occur|occurrence)( o| oi)?$/.test(b)) return rev ? "or" : "o";
    if (/^(d|di|d i|det|detect|detection)( d| di)?$/.test(b)) return rev ? "dr" : "d";
    var long = /\bcontrols?\b/.test(t) ? null : /^(severity|occurrence|detection)\b.*\b(of|[sod]|rating|ranking|score)\b/.exec(t);   // "Severity (S) of FE"
    if (long) return (rev ? { s: "sr", o: "or", d: "dr" } : { s: "s", o: "o", d: "d" })[long[1][0]];
    if (/^(class|classification)$/.test(b)) return "cls";
    if (/action.*taken/.test(t)) return "taken"; if (/recommended/.test(t)) return "action";
    if (/respons/.test(t)) return "resp";
    if (/(planned|target|due).*(date|completion)/.test(t)) return "plan"; if (/(actual|completion|completed).*date/.test(t)) return "actual";
    if (/control type|type of control/.test(t)) return "ctype"; if (/\bcontrols?\b/.test(t)) return "controls";
    if (/\bcauses?\b|\bmechanism/.test(t)) return "cause"; if (/\beffects?\b/.test(t)) return "effect"; if (/failure modes?/.test(t)) return "mode";
    if (/process (function|step|description)|^(process|operation|item|function|step)\b/.test(t)) return "fn";
    return null;
  }
  var TWIN = { s: "sr", o: "or", d: "dr", rpni: "rpnr" };
  var AFTER = /action results?|\b(revised|new|resulting|after)\b/;
  function spread(sheet) {                                 // header cells with merged titles copied across and down
    if (sheet.head) return sheet.head;
    var g = []; for (var r = 0; r < Math.min(sheet.rows.length, 60); r++) g.push(Array.from(sheet.rows[r] || [], txt));
    (sheet.merges || []).forEach(function (m) { if (m.r1 >= g.length || m.c2 > 300) return; var v = g[m.r1][m.c1]; if (v) for (var r = m.r1; r <= Math.min(m.r2, g.length - 1); r++) for (var c = m.c1; c <= m.c2; c++) g[r][c] = v; });
    return sheet.head = g;
  }
  function columns(sheet, row, depth) {                    // each column's titles, top to bottom
    var g = spread(sheet), w = 0, out = []; for (var r = row; r < row + depth; r++) w = Math.max(w, (g[r] || []).length);
    for (var c = 0; c < w; c++) { var t = []; for (r = row; r < row + depth; r++) { var v = (g[r] || [])[c]; if (v && t.indexOf(v) < 0) t.push(v); } out.push(t); }
    return out;
  }
  function guess(sheet, row, depth) {
    var map = {}, n = 0;
    columns(sheet, row, depth).forEach(function (t, c) {
      var fs = t.map(field), f = fs.filter(Boolean).pop(); if (!f) return;
      if (fs.indexOf("controls") >= 0 && /^(prevention|detection|prevent|detect)$/.test(norm(t[t.length - 1]))) f = "controls";
      if (TWIN[f] && (map[f] || t.slice(0, -1).some(function (x) { return AFTER.test(norm(x)); }))) f = TWIN[f];   // a second S / O / D / RPN, or one under "Action Results", is revised
      if (map[f]) { if (f === "controls") map[f].push(c); return; }
      map[f] = [c]; n++;
    });
    return { row: row, depth: depth, map: map, n: n };
  }
  function ready(m) { return !!(m.mode && ((m.s && m.o && m.d) || m.rpni)); }
  function subRow(sheet, r) {                              // a real second header row names ratings and holds no numbers
    var row = (sheet.rows[r] || []).map(txt).filter(Boolean);
    return row.length && !row.some(function (v) { return /^\d+(\.\d+)?$/.test(v); }) && row.filter(function (v) { return /^(s|o|d|sr|or|dr|rpni|rpnr)$/.test(field(v) || ""); }).length >= 2;
  }
  function findHeader(sheet) {
    var best = null, end = Math.min(sheet.rows.length, 40);
    for (var r = 0; r < end; r++) for (var d = 1; d <= 3; d++) {
      if (d > 1 && !subRow(sheet, r + d - 1) ) { if (d === 2 && subRow(sheet, r + 2) && !(sheet.rows[r + 1] || []).some(function (v) { return /^\d+(\.\d+)?$/.test(txt(v)); })) continue; break; }
      var g = guess(sheet, r, d), score = g.n + (ready(g.map) ? 100 : 0);
      if (!best || score > best.score || (score === best.score && d < best.depth)) { g.score = score; best = g; }
    }
    if (best && best.n < 2) {                              // nothing recognized: offer the first full-looking row
      var w = 0; for (r = 0; r < end; r++) { var k = (sheet.rows[r] || []).filter(function (v) { return txt(v); }).length; if (k > w) { w = k; best = guess(sheet, r, 1); } }
    }
    return best;
  }
  function signature(sheet, row, depth) { return columns(sheet, row, depth).map(function (t) { return norm(t.join(" ")); }).join("|").replace(/\|+$/, ""); }
  function remembered(sheet, layouts) {                    // a layout the user corrected before, wherever its header now sits
    for (var l of layouts || []) for (var r = 0; r < Math.min(sheet.rows.length, 40); r++) if (signature(sheet, r, l.depth) === l.sig) return { row: r, depth: l.depth, map: l.map, saved: true };
    return null;
  }

  /* ---------- rows to items ---------- */
  function txt(v) { return String(v == null ? "" : v).replace(/^'(?=[=+\-@])/, "").replace(/\r/g, "").replace(/[ \t]+/g, " ").trim(); }
  function day(v) {
    var t = txt(v); if (!/^\d{5}(\.\d+)?$/.test(t)) return t;
    var n = Math.floor(Number(t)); return n > 20000 && n < 80000 ? new Date((n - 25569) * 864e5).toISOString().slice(0, 10) : t;
  }
  function parse(sheet, hd) {
    var rows = sheet.rows; hd = hd || findHeader(sheet); if (!hd) return null;
    if (!ready(hd.map)) return { sheet: sheet.name, items: [], warn: {}, head: hd, ok: false };
    var last0 = hd.row + hd.depth - 1, title = columns(sheet, hd.row, hd.depth)[hd.map.mode[0]].map(norm);
    var map = hd.map, items = [], warn = { bad: 0, mismatch: 0, dup: 0, unrated: 0 }, seen = {}, last = null, carry = { fn: "", mode: "", effect: "", s: "", cls: "" };
    var merged = {};
    (sheet.merges || []).forEach(function (m) {            // only parent columns are filled from merged cells
      ["fn", "mode", "effect", "s", "cls"].forEach(function (f) {
        if (!map[f] || map[f][0] < m.c1 || map[f][0] > m.c2 || m.r1 <= last0) return;
        for (var r = m.r1; r <= Math.min(m.r2, rows.length - 1); r++) merged[r + ":" + f] = (rows[m.r1] || [])[m.c1];
      });
    });
    for (var r = last0 + 1; r < rows.length; r++) {
      var row = rows[r] || [];
      var get = function (f) { if (!map[f]) return ""; var m = merged[r + ":" + f]; return m !== undefined ? m : row[map[f][0]]; };
      if (norm(get("mode")) && title.indexOf(norm(get("mode"))) >= 0) continue;   // repeated header on a new page
      var fn = txt(get("fn"));
      if (fn && fn !== carry.fn) carry = { fn: fn, mode: "", effect: "", s: "", cls: "" };
      var md = txt(get("mode")), newMode = md && md !== carry.mode;
      if (newMode) { carry.mode = md; carry.cls = ""; }
      if (txt(get("effect"))) carry.effect = txt(get("effect"));
      if (txt(get("s"))) carry.s = get("s");
      if (txt(get("cls"))) carry.cls = txt(get("cls"));
      var cause = txt(get("cause")), ctl = (map.controls || []).map(function (c) { return txt(row[c]); }).filter(Boolean).join("; ");
      var own = cause || rating(txt(get("o"))) || rating(txt(get("d"))) || posNum(txt(get("rpni"))) || (newMode && !map.cause);
      if (!own) {                                          // helper row: an extra control for the item above
        if (ctl && last && last.mode === carry.mode && last.controls.indexOf(ctl) < 0) last.controls += (last.controls ? "; " : "") + ctl;
        continue;
      }
      if (!carry.mode) continue;
      var sameCause = !cause && last && last.mode === carry.mode && last.fn === carry.fn && !newMode;
      var it = { fn: carry.fn, mode: carry.mode, effect: carry.effect, cls: carry.cls, cause: cause || (sameCause ? last.cause : ""), controls: ctl,
        ctype: txt(get("ctype")), action: txt(get("action")), resp: txt(get("resp")), plan: day(get("plan")), taken: txt(get("taken")), actual: day(get("actual")) };
      RATINGS.forEach(function (f) {
        var raw = txt(f === "s" ? carry.s : get(f)); it[f] = rating(raw);
        if (raw && raw !== "0" && it[f] == null && /\d/.test(raw)) warn.bad++;
      });
      if (sameCause && !it.o) it.o = last.o;
      it.rpni = posNum(txt(get("rpni"))); it.rpnr = posNum(txt(get("rpnr")));
      if ((it.rpni && initial(it) !== it.rpni) || (it.rpnr && revised(it) !== it.rpnr)) warn.mismatch++;
      var k = JSON.stringify(it); if (seen[k]) { warn.dup++; continue; } seen[k] = 1;
      if (current(it) == null) warn.unrated++;
      items.push(it); last = it;
    }
    return { sheet: sheet.name, items: items, warn: warn, head: hd, ok: true };
  }

  /* ---------- compare with what is already on the board ---------- */
  function key(it) { return [it.fn, it.mode, it.cause].map(norm).join("|"); }
  function snap(it) { return { s: it.s, o: it.o, d: it.d, sr: it.sr, or: it.or, dr: it.dr, rpni: initial(it), rpnr: revised(it) }; }
  function differs(a, b) { return Object.keys(a).filter(function (k) { return (a[k] || null) !== (b[k] || null); }); }
  function compare(old, next) {
    var pool = {}, out = { items: [], changes: [], added: 0, changed: 0, removed: 0, kept: 0, overwritten: 0 }, match = new Map();
    old.forEach(function (o) { (pool[key(o)] = pool[key(o)] || []).push(o); });
    [true, false].forEach(function (strict) {              // repeated causes pair up by their control first, then by order
      next.forEach(function (n) {
        if (match.has(n)) return; var list = pool[key(n)] || [];
        var i = strict ? list.findIndex(function (o) { return norm(o.controls) === norm(n.controls); }) : list.length ? 0 : -1;
        if (i >= 0) match.set(n, list.splice(i, 1)[0]);
      });
    });
    next.forEach(function (n) {
      var o = match.get(n), it = Object.assign({}, n, { id: o ? o.id : uid() });
      out.items.push(it);
      if (!o) { out.added++; out.changes.push(change("new", it, null, snap(it))); return; }
      if (o.edited || o.src === "app") out.overwritten++;
      var a = snap(o), b = snap(it);
      if (differs(a, b).length) { out.changed++; out.changes.push(change("changed", it, a, b)); }
    });
    Object.keys(pool).forEach(function (k) {
      pool[k].forEach(function (o) {
        if (o.src === "app") { out.kept++; out.items.push(o); return; }
        out.removed++; out.changes.push(change("removed", o, snap(o), null));
      });
    });
    return out;
  }
  function change(type, it, a, b) { return { type: type, itemId: it.id, fn: it.fn, mode: it.mode, cause: it.cause, a: a, b: b }; }
  function uid() { return "i" + Date.now().toString(36) + Math.random().toString(36).slice(2, 8); }

  /* ---------- reading files ---------- */
  function csvRows(t) {
    t = t.replace(/^﻿/, ""); var head = t.slice(0, 4000), sep = [",", ";", "\t"].sort(function (a, b) { return head.split(b).length - head.split(a).length; })[0];
    var rows = [], row = [], cell = "", q = false;
    for (var i = 0; i < t.length; i++) {
      var c = t[i];
      if (q) { if (c === '"') { if (t[i + 1] === '"') { cell += '"'; i++; } else q = false; } else cell += c; }
      else if (c === '"' && cell === "") q = true;
      else if (c === sep) { row.push(cell); cell = ""; }
      else if (c === "\n") { row.push(cell); rows.push(row); row = []; cell = ""; }
      else if (c !== "\r") cell += c;
    }
    if (cell || row.length) { row.push(cell); rows.push(row); }
    return rows;
  }
  async function unzip(buf) {
    var v = new DataView(buf), u = new Uint8Array(buf), e = buf.byteLength - 22, dec = new TextDecoder(), files = {};
    while (e >= 0 && v.getUint32(e, true) !== 0x06054b50) e--;
    if (e < 0) throw new Error("This file is damaged or isn't a real .xlsx workbook.");
    var n = v.getUint16(e + 10, true), p = v.getUint32(e + 16, true);
    for (var i = 0; i < n; i++) {
      var nl = v.getUint16(p + 28, true);
      files[dec.decode(u.subarray(p + 46, p + 46 + nl)).replace(/\\/g, "/")] = { m: v.getUint16(p + 10, true), size: v.getUint32(p + 20, true), at: v.getUint32(p + 42, true) };
      p += 46 + nl + v.getUint16(p + 30, true) + v.getUint16(p + 32, true);
    }
    return async function (name) {
      var f = files[name]; if (!f) return null;
      var s = f.at + 30 + v.getUint16(f.at + 26, true) + v.getUint16(f.at + 28, true), d = u.slice(s, s + f.size);
      if (f.m === 8) d = await new Response(new Blob([d]).stream().pipeThrough(new DecompressionStream("deflate-raw"))).arrayBuffer();
      return new DOMParser().parseFromString(dec.decode(d), "application/xml");
    };
  }
  function els(n, t) { return n ? Array.from(n.getElementsByTagNameNS("*", t)) : []; }
  function rich(n) { return els(n, "t").filter(function (t) { return t.parentNode.localName !== "rPh"; }).map(function (t) { return t.textContent; }).join(""); }
  function ref(a) { var m = /^\$?([A-Z]+)\$?(\d+)$/.exec(a), c = 0; for (var i = 0; i < m[1].length; i++) c = c * 26 + m[1].charCodeAt(i) - 64; return { r: m[2] - 1, c: c - 1 }; }
  async function xlsxSheets(buf) {
    var open = await unzip(buf), wb = await open("xl/workbook.xml"), rel = await open("xl/_rels/workbook.xml.rels");
    if (!wb || !rel) throw new Error("This doesn't look like an Excel workbook.");
    var target = {}, out = []; els(rel, "Relationship").forEach(function (r) { target[r.getAttribute("Id")] = r.getAttribute("Target"); });
    var ss = els(await open("xl/sharedStrings.xml"), "si").map(rich);
    for (var sh of els(wb, "sheet")) {
      var id = sh.getAttribute("r:id") || sh.getAttributeNS("http://schemas.openxmlformats.org/officeDocument/2006/relationships", "id"), t = target[id]; if (!t) continue;
      var doc = await open(t[0] === "/" ? t.slice(1) : "xl/" + t); if (!doc) continue;
      var rows = [], r = -1;
      els(doc, "row").forEach(function (row) {
        r = row.getAttribute("r") ? row.getAttribute("r") - 1 : r + 1; var cells = rows[r] = [], c = -1;
        els(row, "c").forEach(function (el) {
          c = el.getAttribute("r") ? ref(el.getAttribute("r")).c : c + 1;
          var type = el.getAttribute("t"), val = els(el, "v")[0];
          cells[c] = type === "inlineStr" ? rich(el) : !val || type === "e" ? "" : type === "s" ? ss[+val.textContent] || "" : type === "b" ? "" : val.textContent;
        });
      });
      out.push({ name: sh.getAttribute("name"), rows: rows, merges: els(doc, "mergeCell").map(function (m) { var x = m.getAttribute("ref").split(":"), a = ref(x[0]), b = ref(x[1] || x[0]); return { r1: a.r, c1: a.c, r2: b.r, c2: b.c }; }) });
    }
    return out;
  }
  async function readFile(file, layouts) {
    var buf = await file.arrayBuffer(), u = new Uint8Array(buf), sheets;
    if (u[0] === 0xD0 && u[1] === 0xCF) throw new Error("This is an older .xls file or a password-protected workbook. Open it in Excel, save it as a regular .xlsx or .csv, then import that.");
    if (u[0] === 0x50 && u[1] === 0x4B) sheets = await xlsxSheets(buf);
    else if (/\.(csv|tsv|txt)$/i.test(file.name)) sheets = [{ name: file.name, rows: csvRows(new TextDecoder(u[0] === 0xFF && u[1] === 0xFE ? "utf-16le" : "utf-8").decode(buf)) }];
    else throw new Error("Choose an .xlsx, .xlsm or .csv file.");
    var found = sheets.filter(function (x) { return x.rows.some(function (row) { return row && row.some(function (v) { return txt(v); }); }); })
      .map(function (x) { var p = parse(x, remembered(x, layouts)); return { data: x, head: p.head, n: p.items.length }; }).sort(function (a, b) { return b.n - a.n; });
    if (!found.length) throw new Error("This file is empty.");
    return found;
  }
  function toCsv(items) {
    var q = function (v) { v = v == null ? "" : String(v); if (/^[=+\-@\t]/.test(v)) v = "'" + v; return /[",\n\r]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; };
    return "﻿" + [ORDER.map(function (f) { return LABEL[f]; }).join(",")].concat(rank(items).map(function (it) {
      return ORDER.map(function (f) { return q(f === "rpni" ? initial(it) : f === "rpnr" ? revised(it) : it[f]); }).join(",");
    })).join("\r\n");
  }
  return { setCut: setCut, goodCut: goodCut, cut: function () { return cut; }, columns: columns, guess: guess, ready: ready, signature: signature, ORDER: ORDER, RATINGS: RATINGS, TEXT: TEXT, LABEL: LABEL, rating: rating, posNum: posNum, initial: initial, revised: revised, current: current, now3: now3, band: band, rank: rank, stats: stats, parse: parse, compare: compare, snap: snap, differs: differs, change: change, uid: uid, csvRows: csvRows, readFile: readFile, toCsv: toCsv };
})();
