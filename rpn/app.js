/* RPN Tracker interface. All data lives in this browser (localStorage); nothing is uploaded. */
(function () {
  "use strict";
  var KEY = "rpn-tracker", R = RPN, root = document.getElementById("app"), state, saveOk = true;
  var ui = { view: "dash", q: "", band: "", rev: "", cell: null, step: "" };
  var BAND = { crit: "Critical", high: "High", ok: "Lower", none: "Not rated" }, MARK = { crit: "▲", high: "◆", ok: "●", none: "○" };

  function h(tag, at) {
    var e = document.createElement(tag); at = at || {};
    Object.keys(at).forEach(function (k) {
      var v = at[k]; if (v == null || v === false) return;
      if (k.slice(0, 2) === "on") e.addEventListener(k.slice(2), v); else if (k === "css") Object.keys(v).forEach(function (p) { e.style.setProperty(p, v[p]); });
      else if (k === "value") e.value = v; else e.setAttribute(k, v === true ? "" : v);
    });
    (function add(list) { list.forEach(function (c) { if (Array.isArray(c)) add(c); else if (c != null && c !== false) e.append(c.nodeType ? c : String(c)); }); })([].slice.call(arguments, 2));
    return e;
  }
  function btn(label, fn, cls, at) { return h("button", Object.assign({ type: "button", class: "btn " + (cls || ""), onclick: fn }, at), label); }
  function when(t) { return new Date(t).toLocaleString([], { month: "short", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit" }); }
  function plural(n, w) { return n + " " + w + (n === 1 ? "" : "s"); }

  /* ---------- data ---------- */
  function newBoard(name) { return { id: R.uid(), name: name, items: [], imports: [], changes: [], reviews: [] }; }
  function seed() {
    var t = Date.now();
    return SAMPLE.map(function (s, n) {
      var b = newBoard(s.name); b.demo = true;
      var items = s.rows.map(function (r) { return { id: R.uid(), fn: r[0], mode: r[1], effect: r[2], s: r[3], cause: r[4], o: r[5], controls: r[6], d: r[7], action: r[8], resp: r[9], sr: r[10] || null, or: r[11] || null, dr: r[12] || null, cls: r[3] > 8 ? "CC" : "", ctype: "", plan: "", taken: r[10] ? r[8] : "", actual: "", rpni: null, rpnr: null }; });
      var before = items.slice(0, -1).map(function (it) { return Object.assign({}, it, { sr: null, or: null, dr: null }); });
      b.items = before; b.imports.push(Object.assign({ at: t - 21 * 864e5, by: "A. Sample", file: s.name + " rev 1.xlsx", added: before.length, changed: 0, removed: 0 }, R.stats(before)));
      var c = R.compare(before, items); b.items = items; c.changes.forEach(function (x) { if (x.type === "new") x.itemId = items[items.length - 1].id; });
      log(b, c, "B. Sample", s.name + " rev 2.xlsx", t - 2 * 864e5);
      R.rank(items).slice(n ? 1 : 2, n ? 3 : 6).forEach(function (it) { review(b, it, "B. Sample", t - 864e5); });
      return b;
    });
  }
  function log(b, c, by, file, at) {
    R.setCut(b.cut);
    c.changes.forEach(function (x) { x.at = at; x.by = by; x.via = "import"; });
    b.changes = c.changes.concat(b.changes).slice(0, 3000);
    b.imports.unshift(Object.assign({ at: at, by: by, file: file, added: c.added, changed: c.changed, removed: c.removed }, R.stats(b.items)));
  }
  function review(b, it, by, at) { b.reviews.unshift({ itemId: it.id, at: at || Date.now(), by: by, fn: it.fn, mode: it.mode, cause: it.cause, rpn: R.current(it) }); }
  function lastReview(b, it) { return b.reviews.find(function (r) { return r.itemId === it.id; }); }
  function revState(b, it) { var r = lastReview(b, it); return !r ? "no" : r.rpn === R.current(it) ? "yes" : "changed"; }
  function clean(d) {                                       // trust nothing in a backup file or in storage
    if (!d || !Array.isArray(d.boards)) return null;
    var T = function (v) { return typeof v === "string" ? v : typeof v === "number" ? String(v) : ""; }, N = function (v) { return typeof v === "number" && isFinite(v) ? v : null; }, L = function (v) { return (Array.isArray(v) ? v : []).filter(function (x) { return x && typeof x === "object"; }); };
    var D = function (v) { return Number.isFinite(v) && Math.abs(v) < 8e15 ? v : 0; };
    var S = function (v) { if (!v || typeof v !== "object") return null; var o = {}; ["s", "o", "d", "sr", "or", "dr", "rpni", "rpnr"].forEach(function (k) { o[k] = N(v[k]); }); return o; };
    var boards = L(d.boards).map(function (b) {
      return { id: T(b.id) || R.uid(), name: T(b.name) || "PFMEA", demo: !!b.demo, cut: R.goodCut(b.cut),
        items: L(b.items).map(function (x) { var it = { id: T(x.id) || R.uid(), edited: !!x.edited, src: x.src === "app" ? "app" : "", rpni: R.posNum(x.rpni), rpnr: R.posNum(x.rpnr) }; R.TEXT.forEach(function (f) { it[f] = T(x[f]); }); R.RATINGS.forEach(function (f) { it[f] = R.rating(x[f]); }); return it; }),
        imports: L(b.imports).map(function (x) { var o = { at: D(x.at), by: T(x.by), file: T(x.file) }; ["added", "changed", "removed", "total", "crit", "high", "avg"].forEach(function (k) { o[k] = N(x[k]); }); return o; }),
        changes: L(b.changes).map(function (x) { return { type: /^(new|changed|removed)$/.test(x.type) ? x.type : "changed", itemId: T(x.itemId), fn: T(x.fn), mode: T(x.mode), cause: T(x.cause), a: S(x.a), b: S(x.b), at: D(x.at), by: T(x.by), via: T(x.via) }; }),
        reviews: L(b.reviews).map(function (x) { return { itemId: T(x.itemId), at: D(x.at), by: T(x.by), fn: T(x.fn), mode: T(x.mode), cause: T(x.cause), rpn: N(x.rpn) }; }) };
    });
    var layouts = L(d.layouts).filter(function (l) { return typeof l.sig === "string" && l.sig && [1, 2, 3].includes(l.depth) && l.map && typeof l.map === "object"; }).map(function (l) {
      var m = {}; R.ORDER.forEach(function (f) { var c = l.map[f]; if (Array.isArray(c) && c.length && c.every(function (n) { return Number.isInteger(n) && n >= 0 && n < 17000; })) m[f] = c; }); return { sig: l.sig, depth: l.depth, map: m };
    }).filter(function (l) { return R.ready(l.map); });
    return boards.length ? { v: 1, layouts: layouts, user: T(d.user), active: T(d.active), boards: boards } : null;
  }
  function load() { var s = null; try { s = clean(JSON.parse(localStorage.getItem(KEY))); } catch (e) {} state = s || { v: 1, user: "", active: "", boards: seed() }; }
  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(state)); saveOk = true; } catch (e) { saveOk = false; }
    render();
  }
  function board() { return state.boards.find(function (b) { return b.id === state.active; }) || state.boards[0]; }
  function undoable(msg, fn) { var old = JSON.stringify(state); fn(); save(); toast(msg, function () { state = JSON.parse(old); save(); toast("Undone"); }); }
  var tt;
  function toast(msg, undo) { var t = document.getElementById("toast"); clearTimeout(tt); t.replaceChildren(h("span", null, msg), undo ? btn("Undo", undo, "small") : ""); t.className = "on"; tt = setTimeout(function () { t.className = ""; t.replaceChildren(); }, undo ? 12000 : 4000); }
  function needName(then) {
    if (state.user) return then();
    var i = h("input", { id: "nm", autocomplete: "off", placeholder: "J. Smith", maxlength: 60, required: true });
    dialog("Who is reviewing?", [h("label", { for: "nm" }, "First initial and last name"), i, h("p", { class: "hint" }, "Saved with each import and review on this device.")], "Continue", function () { if (!i.value.trim()) return false; state.user = i.value.trim(); then(); });
  }
  function download(name, text, type) { var a = h("a", { href: URL.createObjectURL(new Blob([text], { type: type })), download: name }); document.body.append(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 5000); }
  function fname(b) { return b.name.replace(/[^\w -]+/g, "").trim() || "PFMEA"; }

  /* ---------- dialogs ---------- */
  function dialog(title, body, ok, fn, cls) {
    var d = h("dialog", { class: cls || "", "aria-label": title });
    d.append(h("form", { method: "dialog", onsubmit: function (e) { e.preventDefault(); if (fn() !== false) d.close(); } }, h("h2", null, title), body, h("div", { class: "row end" }, btn("Cancel", function () { d.close(); }), h("button", { class: "btn primary" }, ok))));
    d.addEventListener("close", function () { d.remove(); }); document.body.append(d); d.showModal(); return d;
  }
  function pick(accept, fn) { var i = h("input", { type: "file", accept: accept, hidden: true, onchange: function () { if (i.files[0]) fn(i.files[0]); i.remove(); } }); document.body.append(i); i.click(); }
  function startImport() { pick(".xlsx,.xlsm,.csv,.tsv", importFile); }
  async function importFile(file) {
    var found; try { found = await R.readFile(file, state.layouts); } catch (e) { return notice("Couldn't import that file", e.message || "The file could not be read."); }
    var mine = state.boards.filter(function (b) { return !b.demo; }), cur = board();
    var who = h("input", { id: "who", value: state.user, placeholder: "J. Smith", maxlength: 60, required: true, autocomplete: "off" });
    var to = h("select", { id: "to", onchange: draw }, mine.map(function (b) { return h("option", { value: b.id }, "Update " + b.name); }), h("option", { value: "" }, "New PFMEA"));
    to.value = cur.demo ? "" : cur.id;
    var nm = h("input", { id: "bn", value: file.name.replace(/\.\w+$/, ""), maxlength: 60 }), nmRow = h("div", null, h("label", { for: "bn" }, "PFMEA name"), nm);
    var sh = h("select", { id: "sh", onchange: cols }, found.map(function (f, i) { return h("option", { value: i }, f.data.name + (f.n ? " (" + plural(f.n, "item") + ")" : "")); })), out = h("div", { class: "preview" }), colBox = h("div", { class: "cols" }), result;
    function target() { return state.boards.find(function (b) { return b.id === to.value; }); }
    function cols() {                                       // every matched column is shown and can be changed
      var f = found[+sh.value], hd = f.head, wasOpen = !!colBox.querySelector("details[open]"), names = R.columns(f.data, hd.row, hd.depth);
      (f.data.rows.slice(hd.row + hd.depth, hd.row + hd.depth + 30)).forEach(function (row) { while (row && names.length < Math.min(row.length, 300)) names.push([]); });
      function col(i) { var a = "", n = i + 1; while (n) { a = String.fromCharCode(65 + (n - 1) % 26) + a; n = Math.floor((n - 1) / 26); } var t = names[i].slice().reverse().join(" / ").replace(/\s+/g, " "); return a + (t ? ": " + (t.length > 46 ? t.slice(0, 46) + "…" : t) : " (no title)"); }
      function pickCol(label, k, at) {
        var cur = (hd.map[k] || [])[at || 0], id = "c-" + k + (at || 0);
        return h("div", null, h("label", { for: id }, label), h("select", { id: id, class: cur == null ? "unset" : "", onchange: function (e) {
          var m = Object.assign({}, hd.map), list = (m[k] || []).slice(); if (e.target.value === "") list.splice(at || 0, 1); else list[Math.min(at || 0, list.length)] = +e.target.value;
          if (list.length) m[k] = list; else delete m[k];
          f.head = { row: hd.row, depth: hd.depth, map: m, edited: true }; cols(); var el = document.getElementById(id); if (el) el.focus();
        } }, h("option", { value: "" }, "Not in this file"), names.map(function (n, i) { return h("option", { value: i, selected: i === cur }, col(i)); })));
      }
      function reHead(row, depth) { row = Math.max(0, Math.min(row || 0, 59, f.data.rows.length - 1)); f.head = Object.assign(R.guess(f.data, row, depth), { edited: true }); cols(); }
      colBox.replaceChildren(h("h3", null, "Check the columns"), h("p", { class: "hint" }, hd.saved ? "Using the columns you matched last time." : "Matched from the file's headers. Change any that are wrong."),
        h("div", { class: "cgrid" }, pickCol("Failure mode", "mode"), pickCol("Cause", "cause")),
        h("div", { class: "cgrid four" }, pickCol("Severity", "s"), pickCol("Occurrence", "o"), pickCol("Detection", "d"), pickCol("RPN", "rpni"), pickCol("Revised severity", "sr"), pickCol("Revised occurrence", "or"), pickCol("Revised detection", "dr"), pickCol("Revised RPN", "rpnr")),
        h("details", { open: wasOpen }, h("summary", null, "Other columns and header rows"),
          h("div", { class: "cgrid" }, h("div", null, h("label", { for: "hr" }, "Header starts on row"), h("input", { id: "hr", type: "number", min: 1, max: 60, value: hd.row + 1, onchange: function (e) { reHead(Math.round(e.target.value) - 1, hd.depth); } })), h("div", null, h("label", { for: "hd" }, "Header rows"), h("select", { id: "hd", onchange: function (e) { reHead(hd.row, +e.target.value); } }, [1, 2, 3].map(function (n) { return h("option", { value: n, selected: n === hd.depth }, n); }))),
            pickCol("Process step", "fn"), pickCol("Effect", "effect"), pickCol("Controls", "controls"), pickCol("More controls", "controls", 1), pickCol("Control type", "ctype"), pickCol("Class", "cls"), pickCol("Recommended action", "action"), pickCol("Responsible", "resp"), pickCol("Planned completion", "plan"), pickCol("Actions taken", "taken"), pickCol("Completed", "actual"))));
      draw();
    }
    function draw() {
      var f = found[+sh.value], m = f.head.map, b = target(), p = result = R.parse(f.data, f.head), w = p.warn, notes = [], used = {}, twice = false;
      nmRow.hidden = !!b;
      Object.keys(m).forEach(function (k) { m[k].forEach(function (c) { twice = twice || used[c]; used[c] = true; }); });
      p.stop = !p.ok ? "Choose the Failure mode column, plus Severity, Occurrence and Detection, or RPN." : twice ? "The same column is chosen twice. Change one of them." : !p.items.length ? "No items found with these columns. Check them, or the header row." : "";
      if (p.stop) return out.replaceChildren(h("p", { class: "stop" }, p.stop));
      var c = R.compare(b ? b.items : [], p.items), revSet = ["sr", "or", "dr"].filter(function (k) { return m[k]; }).length;
      if (revSet < 3 && !m.rpnr) notes.push(h("b", null, (revSet ? "Revised ratings are incomplete" : "No revised ratings found") + ", so items rank by initial RPN. If the file has them, choose those columns above."));
      if (R.columns(f.data, f.head.row, f.head.depth).some(function (t) { return t.some(function (x) { return /action priority|^\W*(pfmea )?ap\W*$/i.test(x); }); })) notes.push("This file uses Action Priority. The app ranks by RPN instead, so the order may differ.");
      if (!m.cause) notes.push("No cause column, so items are matched by process step and failure mode.");
      if (w.mismatch) notes.push(plural(w.mismatch, "item") + " where the file's RPN doesn't equal S × O × D. The app uses S × O × D.");
      if (w.bad) notes.push(plural(w.bad, "rating") + " outside 1 to 10, left blank.");
      if (w.unrated) notes.push(plural(w.unrated, "item") + " with no full rating, listed last.");
      if (w.dup) notes.push(plural(w.dup, "exact duplicate") + " skipped.");
      if (c.overwritten) notes.push(plural(c.overwritten, "item") + " you edited here will take the file's values.");
      if (c.kept) notes.push(plural(c.kept, "item") + " you added here will stay.");
      out.replaceChildren(h("div", { class: "nums" }, [[p.items.length, "in file"], [c.added, "new"], [c.changed, "changed"], [c.removed, "removed"]].map(function (x) { return h("div", null, h("b", null, x[0]), x[1]); })), notes.length ? h("ul", null, notes.map(function (n) { return h("li", null, n); })) : "");
    }
    cols();
    dialog("Import " + file.name, [h("div", { class: "cgrid" }, h("div", null, h("label", { for: "who" }, "Your first initial and last name"), who), mine.length ? h("div", null, h("label", { for: "to" }, "Import into"), to) : null, nmRow, found.length > 1 ? h("div", null, h("label", { for: "sh" }, "Sheet"), sh) : null), colBox, out], "Import", function () {
      if (!who.value.trim()) return false;
      if (result.stop) { out.scrollIntoView({ block: "center" }); return false; }
      undoable("Imported " + file.name, function () {
        var b = target(), f = found[+sh.value], hd = f.head; state.user = who.value.trim();
        if (hd.edited) { var sig = R.signature(f.data, hd.row, hd.depth); if (sig) state.layouts = [{ sig: sig, depth: hd.depth, map: hd.map }].concat((state.layouts || []).filter(function (l) { return l.sig !== sig; })).slice(0, 20); }
        if (!b) { b = newBoard(nm.value.trim() || "PFMEA"); state.boards.unshift(b); }
        var c = R.compare(b.items, result.items); b.items = c.items; log(b, c, state.user, file.name, Date.now());
        state.active = b.id; ui = { view: "dash", q: "", band: "", rev: "", cell: null, step: "" };
      });
    }, "imp");
  }
  function notice(t, m) { var d = h("dialog", { "aria-label": t }, h("h2", null, t), h("p", null, m), h("div", { class: "row end" }, btn("OK", function () { d.close(); }, "primary"))); d.addEventListener("close", function () { d.remove(); }); document.body.append(d); d.showModal(); }
  function nameDialog(title, val, ok, fn) { var i = h("input", { id: "pn", value: val, maxlength: 60, required: true, autocomplete: "off" }); dialog(title, [h("label", { for: "pn" }, "Name"), i], ok, function () { if (!i.value.trim()) return false; fn(i.value.trim()); }); }
  function cutoffs() {
    var b = board(), c = R.cut(), err = h("p", { class: "stop", role: "alert" }), hi = h("input", { id: "ch", type: "number", min: 1, max: 999, step: 1, value: c.high, required: true }), cr = h("input", { id: "cc", type: "number", min: 2, max: 1000, step: 1, value: c.crit, required: true });
    dialog("Risk cutoffs for " + b.name, [h("div", { class: "pair" }, h("div", null, h("label", { for: "ch" }, "High starts at RPN"), hi), h("div", null, h("label", { for: "cc" }, "Critical starts at RPN"), cr)), err], "Save cutoffs", function () {
      var n = R.goodCut({ high: Number(hi.value), crit: Number(cr.value) }); if (!n) { err.textContent = "Critical has to be higher than High."; return false; }
      undoable("Cutoffs saved", function () { b.cut = n; });
    });
  }
  function restore() {
    pick(".json", async function (f) {
      var d = null; try { d = clean(JSON.parse(await f.text())); } catch (e) {}
      if (!d) return notice("Couldn't open that backup", "Choose a .json file saved with Back up.");
      dialog("Restore this backup?", h("p", null, "It replaces everything in the app now with " + plural(d.boards.length, "PFMEA") + " from the backup."), "Restore", function () { undoable("Backup restored", function () { state = d; }); });
    });
  }
  function menu() {
    var b = board(), m = h("details", { class: "menu" }, h("summary", { class: "btn" }, "More"));
    function it(l, fn) { return h("button", { type: "button", onclick: function () { m.open = false; fn(); } }, l); }
    m.append(h("div", null,
      it("New blank PFMEA", function () { nameDialog("New PFMEA", "", "Create", function (n) { var x = newBoard(n); state.boards.unshift(x); state.active = x.id; ui.view = "dash"; save(); }); }),
      it("Rename this PFMEA", function () { nameDialog("Rename PFMEA", b.name, "Rename", function (n) { b.name = n; save(); }); }),
      it("Risk cutoffs", cutoffs),
      it("Delete this PFMEA", function () { dialog("Delete " + b.name + "?", h("p", null, "Its items, change log and reviews go with it."), "Delete", function () { undoable(b.name + " deleted", function () { state.boards = state.boards.filter(function (x) { return x !== b; }); if (!state.boards.length) state.boards = [newBoard("My PFMEA")]; state.active = state.boards[0].id; }); }); }),
      h("hr"), it("Export to CSV", function () { download(fname(b) + ".csv", R.toCsv(b.items), "text/csv"); }), it("Print this view", function () { print(); }),
      h("hr"), it("Back up everything", function () { download("rpn-tracker-backup-" + new Date().toISOString().slice(0, 10) + ".json", JSON.stringify(state), "application/json"); }), it("Restore a backup", restore), it("Switch light / dark", theme)));
    return m;
  }
  function theme() { var el = document.documentElement, dark = el.dataset.theme ? el.dataset.theme === "dark" : matchMedia("(prefers-color-scheme: dark)").matches; el.dataset.theme = dark ? "light" : "dark"; try { localStorage.setItem("pf-theme", el.dataset.theme); } catch (e) {} }

  /* ---------- small parts ---------- */
  function badge(n) { var b = R.band(n); return h("span", { class: "badge " + b }, h("i", { "aria-hidden": "true" }, MARK[b]), BAND[b]); }
  function gauge(label, v, was) {                           // ten-step column, the same scale the PFMEA uses
    var seg = []; for (var i = 10; i >= 1; i--) seg.push(h("i", { class: v && i <= v ? "on" : was && i <= was ? "was" : "" }));
    return h("div", { class: "gauge" }, h("div", { class: "segs", "aria-hidden": "true" }, seg), h("b", null, v || "–"), h("span", null, label));
  }
  function gauges(it) { var n = R.now3(it), w = R.revised(it) != null ? [it.s, it.o, it.d] : []; return h("div", { class: "gauges" }, gauge("Severity", n[0], w[0]), h("em", null, "×"), gauge("Occurrence", n[1], w[1]), h("em", null, "×"), gauge("Detection", n[2], w[2])); }
  function tick(b, it) {
    var s = revState(b, it), r = lastReview(b, it);
    return h("button", { type: "button", class: "tick " + s, "aria-pressed": s === "yes" ? "true" : "false", "aria-label": "Reviewed: " + it.mode, title: s === "no" ? "Mark reviewed" : s === "yes" ? "Reviewed by " + r.by + ", " + when(r.at) : "RPN was " + r.rpn + " when last reviewed", onclick: function (e) { e.stopPropagation(); toggle(b, it); } }, s === "yes" ? "✓ Reviewed" : s === "changed" ? "↻ Review again" : "Mark reviewed");
  }
  function toggle(b, it) { if (revState(b, it) === "yes") { b.reviews.splice(b.reviews.indexOf(lastReview(b, it)), 1); save(); } else needName(function () { review(b, it, state.user); save(); }); }
  function go(v, f) { Object.assign(ui, { q: "", band: "", rev: "", cell: null, step: "" }, f, { view: v }); render(); scrollTo(0, 0); }

  /* ---------- dashboard ---------- */
  function dash(b) {
    var items = R.rank(b.items), st = R.stats(b.items);
    if (!items.length) return h("section", { class: "panel empty" }, h("h2", null, "Add your first risks"), h("p", null, "Import a PFMEA from Excel or CSV, or type items in by hand."), h("div", { class: "row" }, btn("Import a file", startImport, "primary"), btn("Add an item", function () { edit(b, null); })));
    var open = items.filter(function (it) { return R.current(it) != null && revState(b, it) !== "yes"; }), next = open[0], done = items.length - items.filter(function (it) { return revState(b, it) !== "yes"; }).length, n = next && R.current(next);
    return [h("div", { class: "hero" },
      h("section", { class: "panel next " + (next ? R.band(n) : "ok") }, next ? [
        h("div", { class: "next-l" }, h("div", { class: "lbl" }, "Review next"), h("h1", null, next.mode), h("p", null, [next.fn, next.cause].filter(Boolean).join(" · ")), next.action ? h("p", { class: "act" }, h("b", null, "Recommended: "), next.action) : null, h("div", { class: "row" }, tick(b, next), btn("Open details", function () { details(b, next.id, open.map(function (x) { return x.id; })); }))),
        h("div", { class: "next-r" }, gauges(next), h("div", { class: "big" }, h("strong", null, n), badge(n)))] : h("div", null, h("div", { class: "lbl" }, "Review next"), h("h1", null, "Every rated item is reviewed"), h("p", null, "Import the next revision to see what changed."))),
      h("section", { class: "kpis" },
        kpi(st.crit, "Critical", "RPN " + R.cut().crit + " or more", "crit", function () { go("items", { band: "crit" }); }), kpi(st.high, "High", "RPN " + R.cut().high + " to " + (R.cut().crit - 1), "high", function () { go("items", { band: "high" }); }),
        kpi(st.avg == null ? "–" : st.avg, "Average RPN", plural(st.total, "item")), kpi(st.cut == null ? "–" : (st.cut < 0 ? "+" : "") + Math.abs(st.cut) + "%", st.cut < 0 ? "Risk added" : "Risk reduced", plural(st.revised, "revised item")),
        h("div", { class: "kpi wide" }, h("div", { class: "prog-t" }, h("b", null, done + " of " + items.length), " reviewed"), h("progress", { max: items.length, value: done, "aria-label": "Items reviewed" })))),
      h("div", { class: "two" }, ladder(b, items), h("div", { class: "stack" }, matrix(b), latest(b)))];
  }
  function kpi(n, t, d, c, fn) { return h(fn ? "button" : "div", { class: "kpi " + (c || ""), type: fn ? "button" : null, onclick: fn }, h("strong", null, n), h("span", { class: "t" }, c ? h("i", { "aria-hidden": "true" }, MARK[c]) : null, t), h("span", { class: "d" }, d)); }
  function ladder(b, items) {
    var top = items.filter(function (it) { return R.current(it) != null; }).slice(0, 12), ids = items.map(function (x) { return x.id; });
    var k = R.cut(), max = Math.max(k.crit, Math.ceil(Math.max.apply(0, top.map(function (it) { return Math.max(R.current(it), R.initial(it) || 0); }).concat(0)) / 100) * 100), p = function (n) { return n / max * 100 + "%"; };
    var ticks = [0, k.high, k.crit, max].filter(function (t, i, a) { return i === 0 || (i === 3 ? t - a[2] > max * .12 : t > max * .08 && (i === 2 || a[2] - t > max * .12)); });
    return h("section", { class: "panel ladder" }, h("div", { class: "ph" }, h("h2", null, "Highest risks now"), h("div", { class: "key" }, h("span", null, h("i", { class: "o" }), "Initial RPN"), h("span", null, h("i", { class: "c" }), "Current RPN"))),
      h("ol", null, top.map(function (it) {
        var c = R.current(it), i = R.initial(it) || c, rv = R.revised(it) != null;
        return h("li", null, h("button", { type: "button", class: "rung " + R.band(c), "aria-label": it.mode + ", RPN " + c + (rv ? ", was " + i : "") + ", " + BAND[R.band(c)], title: it.mode + "\n" + it.cause + "\n" + (rv ? "Initial " + i + ", now " + c : "RPN " + c + ", not revised yet"), onclick: function () { details(b, it.id, ids); } },
          h("span", { class: "nm" }, h("b", null, it.mode), h("small", null, it.cause || it.fn)),
          h("span", { class: "trk", css: { "--t1": p(k.high), "--t2": p(k.crit) } }, h("i", { class: "ln", css: { left: p(Math.min(c, i)), width: p(Math.abs(i - c)) } }), rv ? h("i", { class: "o", css: { left: p(i) } }) : null, h("i", { class: "c", css: { left: p(c) } })),
          h("span", { class: "v" }, h("b", null, c), h("i", { "aria-hidden": "true" }, MARK[R.band(c)]))));
      })), h("div", { class: "axis", "aria-hidden": "true" }, h("span"), h("span", { class: "ax" }, ticks.map(function (t) { return h("i", { css: { left: p(t) } }, t); })), h("span")),
      items.length > 12 ? btn("See all " + items.length + " items", function () { go("items"); }, "small") : null);
  }
  function matrix(b) {
    var m = {}, max = 1, cells = [];
    b.items.forEach(function (it) { var n = R.now3(it); if (n[0] && n[1]) { var k = n[0] + "-" + n[1]; m[k] = (m[k] || 0) + 1; max = Math.max(max, m[k]); } });
    for (var s = 10; s >= 1; s--) { cells.push(h("span", { class: "ax" }, s)); for (var o = 1; o <= 10; o++) (function (s, o) { var n = m[s + "-" + o]; cells.push(n ? h("button", { type: "button", class: "q" + Math.max(1, Math.ceil(n / max * 4)), "aria-label": "Severity " + s + ", occurrence " + o + ": " + plural(n, "item"), title: "Severity " + s + ", occurrence " + o + ": " + plural(n, "item"), onclick: function () { go("items", { cell: [s, o] }); } }, n) : h("span", { class: "z" })); })(s, o); }
    cells.push(h("span")); for (var i = 1; i <= 10; i++) cells.push(h("span", { class: "ax" }, i));
    return h("section", { class: "panel" }, h("div", { class: "ph" }, h("h2", null, "Severity and occurrence")), h("p", { class: "hint" }, "Number of items at each current rating. Select a square to see them."), h("div", { class: "mx" }, h("span", { class: "yl" }, "Severity"), h("div", { class: "grid" }, cells), h("span", { class: "xl" }, "Occurrence")));
  }

  function now(x) { return x ? (x.rpnr == null ? x.rpni : x.rpnr) || "–" : "–"; }
  function logged(b) { var first = b.imports.length ? b.imports[b.imports.length - 1].at : 0; return b.changes.filter(function (c) { return !(c.type === "new" && c.via === "import" && c.at === first); }); }   // the first import is all new, so it isn't listed
  function latest(b) {
    var l = logged(b).slice(0, 3); if (!l.length) return null;
    return h("section", { class: "panel" }, h("div", { class: "ph" }, h("h2", null, "Latest changes"), btn("See all", function () { go("changes"); }, "small")), h("ul", { class: "late" }, l.map(function (c) { return h("li", null, h("span", null, c.mode), h("b", null, c.type === "changed" ? now(c.a) + " → " + now(c.b) : c.type === "new" ? "New, " + now(c.b) : "Removed")); })));
  }

  /* ---------- list, logs ---------- */
  function shown(b) {
    var q = ui.q.toLowerCase();
    return R.rank(b.items).filter(function (it) {
      var n = R.now3(it), s = revState(b, it);
      return (!ui.band || R.band(R.current(it)) === ui.band) && (!ui.rev || (ui.rev === "yes" ? s === "yes" : s !== "yes")) && (!ui.step || it.fn === ui.step) && (!ui.cell || (n[0] === ui.cell[0] && n[1] === ui.cell[1])) && (!q || [it.fn, it.mode, it.effect, it.cause, it.controls, it.action, it.resp].join(" ").toLowerCase().includes(q));
    });
  }
  function table(heads, rows, none) { return rows.length ? h("div", { class: "scroll" }, h("table", null, h("thead", null, h("tr", null, heads.map(function (x) { return h("th", { scope: "col" }, x); }))), h("tbody", null, rows))) : h("p", { class: "none" }, none); }
  function itemsView(b) {
    var out = h("div");
    function sel(k, label, opts) { return h("select", { "aria-label": label, value: "", onchange: function (e) { ui[k] = e.target.value; draw(); } }, opts.map(function (o) { return h("option", { value: o[0], selected: ui[k] === o[0] }, o[1]); })); }
    function draw() {
      var list = shown(b), ids = list.map(function (x) { return x.id; });
      out.replaceChildren(h("p", { class: "hint" }, list.length + " of " + plural(b.items.length, "item") + ", highest current RPN first"), table(["#", "Failure mode", "Process step", "S × O × D", "Initial", "Current", "Level", "Review"], list.map(function (it, i) {
        var c = R.current(it), n = R.now3(it);
        return h("tr", { class: "click", onclick: function () { details(b, it.id, ids); } }, h("td", { class: "num" }, i + 1), h("td", { class: "main" }, h("button", { type: "button", class: "link", onclick: function (e) { e.stopPropagation(); details(b, it.id, ids); } }, it.mode), h("small", null, it.cause)), h("td", null, it.fn), h("td", { class: "num" }, n.map(function (x) { return x || "–"; }).join(" × ")), h("td", { class: "num" }, R.initial(it) || "–"), h("td", { class: "num cur" }, c || "–"), h("td", null, badge(c)), h("td", null, tick(b, it)));
      }), b.items.length ? "No items match. Clear the search or filters to see everything." : "No items yet. Import a file or add one."));
    }
    var steps = Array.from(new Set(b.items.map(function (x) { return x.fn; }).filter(Boolean)));
    draw();
    return h("section", { class: "panel" }, h("div", { class: "tools" }, h("input", { type: "search", placeholder: "Search failure modes, causes, owners", "aria-label": "Search items", value: ui.q, oninput: function (e) { ui.q = e.target.value; draw(); } }),
      sel("band", "Risk level", [["", "All levels"], ["crit", "Critical"], ["high", "High"], ["ok", "Lower"], ["none", "Not rated"]]), sel("rev", "Review status", [["", "Any review status"], ["no", "To review"], ["yes", "Reviewed"]]), sel("step", "Process step", [["", "All process steps"]].concat(steps.map(function (s) { return [s, s.length > 40 ? s.slice(0, 40) + "…" : s]; }))),
      ui.cell ? btn("Severity " + ui.cell[0] + ", occurrence " + ui.cell[1] + " ✕", function () { ui.cell = null; render(); }, "small") : null, btn("Add item", function () { edit(b, null); }, "primary")), out);
  }
  var NAMES = { s: "Severity", o: "Occurrence", d: "Detection", sr: "Revised severity", or: "Revised occurrence", dr: "Revised detection" };
  function changesView(b) {
    return [h("section", { class: "panel" }, h("div", { class: "ph" }, h("h2", null, "Change log")), table(["When", "By", "Change", "Item", "RPN", "What moved"], logged(b).slice(0, 500).map(function (c) {
      return h("tr", null, h("td", { class: "nw" }, when(c.at)), h("td", { class: "nw" }, c.by, c.via === "edit" ? h("small", null, "in the app") : null), h("td", null, h("span", { class: "chg " + c.type }, { "new": "+ New", changed: "~ Changed", removed: "− Removed" }[c.type])), h("td", { class: "main" }, h("b", null, c.mode), h("small", null, c.cause)), h("td", { class: "num nw" }, c.type === "changed" ? now(c.a) + " → " + now(c.b) : now(c.b || c.a)),
        h("td", null, c.type === "changed" ? R.differs(c.a, c.b).filter(function (k) { return NAMES[k]; }).map(function (k) { return NAMES[k] + " " + (c.a[k] || "–") + " → " + (c.b[k] || "–"); }).join(", ") || "RPN in file" : ""));
    }), "No changes yet. Import a newer revision and the differences show up here.")),
      h("section", { class: "panel" }, h("div", { class: "ph" }, h("h2", null, "Imports")), table(["When", "By", "File", "Items", "New", "Changed", "Removed", "Critical", "High", "Average RPN"], b.imports.map(function (m) { return h("tr", null, h("td", { class: "nw" }, when(m.at)), h("td", { class: "nw" }, m.by), h("td", null, m.file), ["total", "added", "changed", "removed", "crit", "high", "avg"].map(function (k) { return h("td", { class: "num" }, m[k] == null ? "–" : m[k]); })); }), "No imports yet."))];
  }
  function reviewsView(b) { return h("section", { class: "panel" }, h("div", { class: "ph" }, h("h2", null, "Review log")), table(["When", "Reviewed by", "Item", "Process step", "RPN at review"], b.reviews.map(function (r) { return h("tr", null, h("td", { class: "nw" }, when(r.at)), h("td", { class: "nw" }, r.by), h("td", { class: "main" }, h("b", null, r.mode), h("small", null, r.cause)), h("td", null, r.fn), h("td", { class: "num" }, r.rpn || "–")); }), "Nothing reviewed yet. Mark an item reviewed and it is logged here.")); }

  /* ---------- item details and editing ---------- */
  function details(b, id, ids) {
    var d = h("dialog", { class: "side", "aria-label": "Item details" });
    function move(n) { var i = ids.indexOf(id) + n; if (ids[i]) { id = ids[i]; draw(); var f = d.querySelectorAll(".between .btn"); (f[n > 0 ? 1 : 0].disabled ? f[2] : f[n > 0 ? 1 : 0]).focus({ preventScroll: true }); d.scrollTop = 0; } }
    function draw() {
      var it = b.items.find(function (x) { return x.id === id; }); if (!it) return d.close();
      var c = R.current(it), i = R.initial(it), rv = R.revised(it) != null, at = ids.indexOf(id), tk = tick(b, it), r = lastReview(b, it);
      tk.addEventListener("click", function () { if (state.user) draw(); else d.close(); });
      d.replaceChildren(h("div", { class: "row between" }, h("div", { class: "row" }, btn("← Previous", function () { move(-1); }, "small", { disabled: at <= 0 }), btn("Next →", function () { move(1); }, "small", { disabled: at < 0 || at >= ids.length - 1 }), h("span", { class: "hint" }, at >= 0 ? at + 1 + " of " + ids.length : "")), btn("Close", function () { d.close(); }, "small")),
        h("div", { class: "lbl" }, it.fn), h("h2", null, it.mode), h("div", { class: "dt " + R.band(c) }, gauges(it), h("div", { class: "big" }, h("strong", null, c || "–"), badge(c), rv && i ? h("small", null, "was " + i) : null)),
        h("div", { class: "row" }, tk, btn("Edit", function () { d.close(); edit(b, it); })), r ? h("p", { class: "hint" }, "Last reviewed by " + r.by + ", " + when(r.at) + " at RPN " + (r.rpn || "–")) : "",
        h("dl", null, [["Cause", it.cause], ["Effect", it.effect], ["Class", it.cls], ["Current controls", [it.controls, it.ctype].filter(Boolean).join(" · ")], ["Recommended action", it.action], ["Responsible", it.resp], ["Planned completion", it.plan], ["Actions taken", it.taken], ["Completed", it.actual]].filter(function (x) { return x[1]; }).map(function (x) { return [h("dt", null, x[0]), h("dd", null, x[1])]; })));
    }
    function keys(e) { if (e.key === "ArrowRight") move(1); if (e.key === "ArrowLeft") move(-1); }
    document.addEventListener("keydown", keys); d.addEventListener("close", function () { document.removeEventListener("keydown", keys); });
    d.addEventListener("click", function (e) { if (e.target === d) { var q = d.getBoundingClientRect(); if (e.clientX < q.left) d.close(); } });
    d.addEventListener("close", function () { d.remove(); }); draw(); document.body.append(d); d.showModal();
  }
  function edit(b, it) {
    var f = {}, prev = h("output", { class: "calc" });
    function t(k, label, big) { f[k] = h(big ? "textarea" : "input", { id: "e-" + k, value: it ? it[k] : "", rows: big ? 2 : null, required: k === "mode" }); return h("div", null, h("label", { for: "e-" + k }, label), f[k]); }
    function n(k, label) { f[k] = h("input", { id: "e-" + k, type: "number", min: 1, max: 10, step: 1, inputmode: "numeric", value: it && it[k] ? it[k] : "", oninput: calc }); return h("div", null, h("label", { for: "e-" + k }, label), f[k]); }
    function calc() { var v = {}; R.RATINGS.forEach(function (k) { v[k] = R.rating(f[k].value); }); var a = R.initial(v), z = R.revised(v); prev.replaceChildren("Initial RPN ", h("b", null, a || "–"), "  Revised RPN ", h("b", null, z || "–")); }
    var body = [t("fn", "Process step"), t("mode", "Failure mode"), t("cause", "Cause"), t("effect", "Effect"), h("fieldset", null, h("legend", null, "Initial ratings, 1 to 10"), n("s", "Severity"), n("o", "Occurrence"), n("d", "Detection")), h("fieldset", null, h("legend", null, "Revised ratings, after the action"), n("sr", "Severity"), n("or", "Occurrence"), n("dr", "Detection")), prev, t("controls", "Current controls", 1), t("action", "Recommended action", 1), h("div", { class: "pair" }, t("resp", "Responsible"), t("plan", "Planned completion")), t("taken", "Actions taken", 1), h("div", { class: "pair" }, t("actual", "Completed"), t("cls", "Class"))];
    calc();
    var d = dialog(it ? "Edit item" : "Add item", body, "Save item", function () {
      if (!f.mode.value.trim()) return false;
      var part = ["sr", "or", "dr"].filter(function (k) { return f[k].value; }).length; if (part && part < 3) { prev.replaceChildren(h("b", { class: "err" }, "Fill in all three revised ratings, or leave all three blank.")); return false; }
      needName(function () {
        undoable(it ? "Item saved" : "Item added", function () {
          var x = it ? b.items.find(function (y) { return y.id === it.id; }) : { id: R.uid(), src: "app", ctype: "", rpni: null, rpnr: null }, a = it ? R.snap(x) : null;
          Object.keys(f).forEach(function (k) { x[k] = R.RATINGS.includes(k) ? R.rating(f[k].value) : f[k].value.trim(); });
          if (a && R.RATINGS.some(function (k) { return a[k] !== x[k]; })) { if (["s", "o", "d"].some(function (k) { return a[k] !== x[k]; })) x.rpni = null; if (["sr", "or", "dr"].some(function (k) { return a[k] !== x[k]; })) x.rpnr = null; }
          if (it) x.edited = true; else b.items.push(x);
          if (!a || R.differs(a, R.snap(x)).length) b.changes.unshift(Object.assign(R.change(a ? "changed" : "new", x, a, R.snap(x)), { at: Date.now(), by: state.user, via: "edit" }));
        });
      });
    }, "wide");
    if (it) d.querySelector(".end").prepend(btn("Delete item", function () { d.close(); needName(function () { undoable("Item deleted", function () { b.items = b.items.filter(function (x) { return x.id !== it.id; }); b.changes.unshift(Object.assign(R.change("removed", it, R.snap(it), null), { at: Date.now(), by: state.user, via: "edit" })); }); }); }, "danger"));
  }

  /* ---------- page ---------- */
  function render() {
    var b = board(); R.setCut(b.cut); var V = { dash: ["Dashboard", dash], items: ["All items", itemsView], changes: ["Changes", changesView], reviews: ["Reviews", reviewsView] };
    root.replaceChildren(h("header", null, h("div", { class: "wrap bar" }, h("a", { class: "mark", href: "./" }, h("img", { src: "icon.svg", alt: "", width: 26, height: 26 }), "RPN Tracker"),
      h("select", { class: "bsel", "aria-label": "PFMEA", onchange: function (e) { state.active = e.target.value; ui.step = ""; ui.cell = null; save(); } }, state.boards.map(function (x) { return h("option", { value: x.id, selected: x === b }, x.name + (x.demo ? " (sample)" : "")); })),
      h("nav", { "aria-label": "Views" }, Object.keys(V).map(function (k) { return h("button", { type: "button", "aria-current": ui.view === k ? "page" : null, onclick: function () { go(k); } }, V[k][0]); })), btn("Import file", startImport, "primary"), menu())),
      h("main", { class: "wrap" }, b.demo ? h("p", { class: "note" }, "You're looking at sample data. Import your own PFMEA to start; it stays in this browser and is never uploaded.") : null, saveOk ? null : h("p", { class: "note bad" }, "This browser couldn't save your data. Use More, then Back up everything, before closing the page."), V[ui.view][1](b)),
      h("footer", { class: "wrap" }, h("a", { href: "../#/p/p-rpn" }, "About this project"), h("span", null, "Saved in this browser only. Clearing browser data erases it, so keep a backup.")));
  }
  document.addEventListener("click", function (e) { document.querySelectorAll(".menu[open]").forEach(function (m) { if (!m.contains(e.target)) m.open = false; }); });
  document.addEventListener("dragover", function (e) { e.preventDefault(); });
  document.addEventListener("drop", function (e) { e.preventDefault(); var f = e.dataTransfer.files[0]; if (f && !document.querySelector("dialog[open]")) importFile(f); });
  addEventListener("storage", function (e) { if (e.key === KEY) { load(); render(); } });   // keep two open tabs in step
  load(); if (!state.active) state.active = state.boards[0].id; render();
  if ("serviceWorker" in navigator && location.protocol === "https:") navigator.serviceWorker.register("sw.js").catch(function () {});
})();
