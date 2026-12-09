/* Portfolio site. All content comes from portfolio.json; edit that file, not this one. */
(function () {
"use strict";
var KINDS = { d: { label: "Design & Analysis", cls: "kd" }, m: { label: "Manufacturing & Quality", cls: "km" }, s: { label: "Software", cls: "ks" } };
var state = null;
var ui = { filter: "all", open: {}, present: false, slide: 0, active: "", dial: 0, view: "dial" };
try { if (localStorage.getItem("pf-view") === "list") ui.view = "list"; } catch (e) {}
var lastRoute = null, listScroll = 0;
var seen = {}, observers = [];
var reduceMotion = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
var root = document.getElementById("pf-root");

function h(tag, attrs) {
  var el = document.createElement(tag);
  if (attrs) for (var k in attrs) {
    var v = attrs[k]; if (v == null || v === false) continue;
    if (k === "class") el.className = v;
    else if (k.slice(0, 2) === "on") el.addEventListener(k.slice(2), v);
    else el.setAttribute(k, v === true ? "" : v);
  }
  for (var i = 2; i < arguments.length; i++) add(el, arguments[i]);
  return el;
}
function add(el, k) { if (k == null || k === false) return; if (Array.isArray(k)) { k.forEach(function (x) { add(el, x); }); return; } el.append(k.nodeType ? k : document.createTextNode(String(k))); }
function safeUrl(u) { return typeof u === "string" && /^https:\/\//i.test(u.trim()) ? u.trim() : null; }
function imgSrc(im) { var s = (im && im.src) || ""; return /^(https:\/\/|[\w.\-\/]+$)/i.test(s) && !/^javascript:/i.test(s) ? s : ""; }
function dwg(p) { var same = state.projects.filter(function (x) { return x.kind === p.kind; }); return "RA-" + p.kind.toUpperCase() + String(same.indexOf(p) + 1).padStart(2, "0"); }
function fmtDate(iso) { var d = new Date(iso + "T12:00:00"); return isNaN(d) ? iso : d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }); }
function initials(n) { return n.split(/\s+/).map(function (w, i, a) { return i < a.length - 1 ? w[0] + "." : w; }).join(" ").toUpperCase(); }
function tb(k, v, full) { return h("div", { class: full ? "full" : null }, h("span", { class: "k" }, k), h("span", { class: "v" }, v || "—")); }
function tags(list) { return h("ul", { class: "tags" }, (list || []).map(function (t) { return h("li", null, t); })); }
function visible() { return state.projects.filter(function (p) { return ui.filter === "all" || p.kind === ui.filter; }); }

/* Routes: "#/p/<id>" opens one project's page; anything else is the main page. */
function route() { var m = location.hash.match(/^#\/p\/([\w-]+)/); return m ? m[1] : null; }
function byId(id) { for (var i = 0; i < state.projects.length; i++) if (state.projects[i].id === id) return state.projects[i]; return null; }
function jump(y) { window.scrollTo({ top: y, left: 0, behavior: "instant" }); }
function legacyHash() { var m = location.hash.match(/^#(p-[\w-]+)$/); if (m && byId(m[1])) history.replaceState(null, "", "#/p/" + m[1]); }
function render() {
  var r = route(), p = r ? byId(r) : null, y = window.scrollY;
  if (r && !p) { history.replaceState(null, "", location.pathname); r = null; }
  var changed = r !== lastRoute;
  if (changed && r && !lastRoute) listScroll = y;
  if (p) root.replaceChildren(topbar(), projectPage(p), footer());
  else root.replaceChildren.apply(root, [topbar(), hero(), aboutSec(), projectsSec(), experienceSec(), certsSec(), skillsSec(), leadershipSec(), contactSec(), footer(), ui.present ? presentView() : null].filter(Boolean));
  lastRoute = r;
  if (!changed) jump(y);
  else if (p) { jump(0); document.title = p.title + " · " + state.profile.name; }
  else {
    document.title = state.profile.name + " · Engineering Portfolio";
    var t = location.hash && location.hash !== "#projects" ? document.getElementById(location.hash.slice(1)) : null;
    if (t) t.scrollIntoView({ behavior: "instant" }); else jump(listScroll);
  }
  afterRender();
}
window.addEventListener("hashchange", function () { if (!state) return; legacyHash(); if (route() !== lastRoute) render(); });
var SECTIONS = [["about", "My Story"], ["projects", "Projects"], ["experience", "Experience"], ["certifications", "Certs"], ["skills", "Skills"], ["leadership", "Leadership"], ["contact", "Contact"]];
function topbar() {
  return h("header", { class: "top" }, h("div", { class: "wrap" },
    h("a", { class: "mark", href: "#top" }, state.profile.name),
    h("nav", { class: "nav", "aria-label": "Sections" }, SECTIONS.map(function (n) { return h("a", { href: "#" + n[0], "data-sec": n[0], "aria-current": ui.active === n[0] ? "true" : null }, n[1]); })),
    h("div", { class: "actions" },
      h("button", { class: "btn icon", "aria-label": "Switch light or dark theme", title: "Light / dark", onclick: toggleTheme }, icon("theme")),
      h("button", { class: "btn", onclick: function () { openPresent(); } }, icon("play"), "Interview mode"),
      h("a", { class: "btn", href: "print.html?print=1" }, icon("print"), "Print / PDF"))),
    h("div", { class: "progress", "aria-hidden": "true" }));
}
var ICONS = {
  theme: '<circle cx="12" cy="12" r="8"/><path d="M12 4a8 8 0 0 1 0 16z" fill="currentColor" stroke="none"/>',
  play: '<path d="M8 5.5v13l10-6.5z" fill="currentColor"/>',
  print: '<path d="M7 9V4h10v5M7 17H5a1 1 0 0 1-1-1v-6a1 1 0 0 1 1-1h14a1 1 0 0 1 1 1v6a1 1 0 0 1-1 1h-2"/><path d="M7 14h10v6H7z"/>',
  ext: '<path d="M9 6h9v9M18 6 6 18"/>',
  left: '<path d="M19 12H5M11 6l-6 6 6 6"/>',
  right: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  check: '<path d="M5 12.5 10 17 19 7"/>',
  dial: '<path d="M4 17a8 8 0 0 1 16 0"/><path d="M12 17l3-6"/>',
  list: '<path d="M5 7h14M5 12h14M5 17h14"/>'
};
/* Small line icons drawn as SVG with one stroke weight; hidden from screen readers. */
function icon(name) {
  var s = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  s.setAttribute("viewBox", "0 0 24 24"); s.setAttribute("class", "ico"); s.setAttribute("aria-hidden", "true");
  s.innerHTML = ICONS[name]; return s;
}
function ext(url, label, cls) { return safeUrl(url) ? h("a", { class: cls || "btn", href: safeUrl(url), target: "_blank", rel: "noopener" }, label) : null; }
function resumeLink(p) { return p.resume && imgSrc({ src: p.resume }) ? h("a", { class: "btn", href: p.resume, target: "_blank", rel: "noopener" }, "Résumé") : null; }
var LOCAL = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);   // the "photo goes here" frame only shows in a local preview
function hero() {
  var p = state.profile, photo = imgSrc({ src: p.photo });
  return h("div", { class: "hero", id: "top" }, h("div", { class: "wrap" },
    ["tl", "tr", "bl", "br"].map(function (c) { return h("span", { class: "crop " + c, "aria-hidden": "true" }); }),
    h("div", null,
      h("h1", null, p.name),
      h("div", { class: "dim", "aria-hidden": "true" }, h("span", null, [[state.projects, "projects"], [state.experience, "industry roles"], [state.certs, "certifications"]].map(function (x) { return (String(x[0].length).padStart(2, "0") + " " + x[1]).replace(/ /g, "\u00a0"); }).join(" · "))),
      slogan(p.slogan),
      h("p", { class: "summary" }, p.summary),
      h("div", { class: "contact" }, h("a", { class: "btn primary", href: "#projects" }, "See my work"), h("a", { class: "btn", href: "#contact" }, "Get in touch"), resumeLink(p), ext(p.linkedin, ["LinkedIn", icon("ext")])),
      p.workAuth ? h("a", { class: "auth", href: "#about" }, icon("check"), p.workAuth) : null),
    h("div", { class: "idcard" },
      photo ? h("img", { class: "portrait", src: photo, alt: p.name }) : (LOCAL ? h("div", { class: "portrait empty" }, h("span", null, "Your photo goes here"), h("small", null, "Only visible in this preview")) : null),
      h("div", { class: "tblock", "aria-label": "Portfolio title block" },
        tb("Drawn by", initials(p.name)), tb("Graduating", p.grad), tb("Degree", p.degree, true), tb("School", p.school, true),
        tb("Location", p.location), tb("Updated", fmtDate(state.updated))))));
}
function contactSec() {
  var p = state.profile;
  return h("section", { class: "block wrap" }, sectionHead("contact", "Contact"),
    h("div", { class: "cta" },
      h("div", null, h("h3", null, "Let's talk."), h("p", null, p.contact || "")),
      h("div", { class: "cta-links" },
        p.email ? h("a", { class: "cta-mail", href: "mailto:" + p.email }, p.email) : null,
        h("div", { class: "contact" },
          p.email ? h("button", { class: "btn", onclick: function (e) { copy(p.email, e.currentTarget); } }, "Copy email") : null,
          ext(p.linkedin, ["LinkedIn", icon("ext")]), resumeLink(p), h("a", { class: "btn", href: "print.html" }, "Printable portfolio")))));
}
/* Slogan: each line's last word is the keyword, set in the accent color. */
function slogan(lines) {
  if (!lines || !lines.length) return null;
  return h("p", { class: "slogan" }, lines.map(function (l) {
    var m = String(l).match(/^(.*?)(\S+?)([.!]?)$/);
    return h("span", { class: "sl-line" }, m ? [m[1], h("strong", null, m[2]), m[3]] : l);
  }));
}
/* About: story in my words, quick facts, interests and the principles I work by. */
function aboutSec() {
  var a = state.about; if (!a) return null;
  var story = a.story || [];
  return h("section", { class: "block wrap" }, sectionHead("about", "My Story"),
    h("div", { class: "about rv", "data-rv": "about" },
      h("div", { class: "about-story" }, story.map(function (t, i) { return /^> /.test(t) ? h("blockquote", null, t.slice(2)) : h("p", { class: i ? null : "about-lead" }, t); }),
        (a.photos || []).filter(imgSrc).length ? h("div", { class: "about-photos" }, a.photos.filter(imgSrc).map(fig)) : null),
      h("aside", { class: "about-side" },
        (a.eligibility || []).length ? h("div", { class: "elig" },
          h("div", { class: "elig-head" }, h("span", null, "Work eligibility"), h("span", { class: "elig-ok" }, icon("check"), "No sponsorship needed")),
          a.eligibility.map(function (e) { return h("div", { class: "elig-row" }, h("span", { class: "k" }, e.k), h("span", { class: "v" }, e.v)); })) : null,
        (a.facts || []).length ? h("div", { class: "tblock" }, a.facts.map(function (f) { return tb(f.k, f.v, true); })) : null,
        (a.interests || []).length ? h("div", null, h("div", { class: "lbl" }, "Outside the shop"), tags(a.interests)) : null)),
    (a.principles || []).length ? h("div", { class: "notes rv", "data-rv": "notes" },
      h("div", { class: "notes-head" }, h("span", null, "General notes"), h("span", { class: "mono" }, "How I work")),
      h("ol", null, a.principles.map(function (x) { return h("li", null, x); }))) : null);
}
function sectionHead(id, title, note) {
  var i = SECTIONS.map(function (s) { return s[0]; }).indexOf(id);
  return h("div", { class: "shead rv", "data-rv": "h-" + id }, h("h2", { id: id }, i >= 0 ? h("span", { class: "secno", "aria-hidden": "true" }, String(i + 1).padStart(2, "0")) : null, title), note ? h("span", { class: "note" }, note) : null);
}
function projectsSec() {
  var counts = { all: state.projects.length };
  state.projects.forEach(function (p) { counts[p.kind] = (counts[p.kind] || 0) + 1; });
  var chips = [["all", "All"], ["d", KINDS.d.label], ["m", KINDS.m.label], ["s", KINDS.s.label]].filter(function (c) { return counts[c[0]]; }).map(function (c) {
    return h("button", { class: "chip " + (KINDS[c[0]] ? KINDS[c[0]].cls : ""), "aria-pressed": String(ui.filter === c[0]), onclick: function () { ui.filter = c[0]; ui.dial = 0; render(); } },
      KINDS[c[0]] ? h("span", { class: "dot" }) : null, c[1], h("span", { class: "n" }, counts[c[0]]));
  });
  var viewBtns = h("div", { class: "viewsw", role: "group", "aria-label": "Show projects as" },
    [["dial", "Dial"], ["list", "List"]].map(function (v) {
      return h("button", { class: "chip", "aria-pressed": String(ui.view === v[0]), onclick: function () { ui.view = v[0]; try { localStorage.setItem("pf-view", v[0]); } catch (e) {} render(); } }, icon(v[0]), v[1]);
    }));
  var list = visible();
  return h("section", { class: "block wrap" },
    sectionHead("projects", "Projects", String(state.projects.length).padStart(2, "0") + " sheets"),
    featured(),
    h("div", { class: "filterbar" }, h("div", { class: "filters", role: "group", "aria-label": "Filter projects" }, chips), viewBtns),
    ui.view === "list" ? h("div", { class: "sheets" }, list.map(sheet)) : dialView(list));
}
function openLink(p) { return "#/p/" + p.id; }

/* Featured: the project named by "featured" in portfolio.json (else the first one), shown large. */
function featured() {
  var p = byId(state.featured) || state.projects[0], k = KINDS[p.kind] || KINDS.d, im = (p.images || []).filter(imgSrc)[0];
  return h("article", { class: "feat rv " + k.cls, "data-rv": "feat" },
    h("div", { class: "feat-main" },
      h("div", { class: "feat-flag" }, h("span", { class: "kind" }, h("span", { class: "dot" }), k.label + " · " + dwg(p))),
      h("h3", null, h("a", { href: openLink(p) }, p.title)),
      h("p", { class: "feat-sum" }, p.summary),
      (p.metrics || []).length ? metrics(p) : (p.results || []).length ? h("div", null, h("div", { class: "lbl" }, "Key results"), h("ul", { class: "bul feat-res" }, p.results.slice(0, 3).map(function (x) { return h("li", null, x); }))) : null,
      tags(p.tools),
      h("div", { class: "feat-act" }, h("a", { class: "btn primary", href: openLink(p) }, "Open project"),
        h("span", { class: "mono feat-meta" }, [p.org, p.dates].filter(Boolean).join(" · ")))),
    p.demo === "pipe" ? h("div", { class: "feat-art has-demo" }, pipeDemo()) : h("a", { class: "feat-art", href: openLink(p), "aria-label": "Open " + p.title }, im ? h("img", { src: imgSrc(im), alt: im.caption || p.title }) : plate(p)),
    flow(p));
}
function metrics(p) { return (p.metrics || []).length ? h("div", { class: "metrics" }, p.metrics.map(function (m) { return h("div", null, h("strong", null, m.n), h("span", null, m.l)); })) : null; }
function flow(p) {
  return (p.flow || []).length ? h("div", { class: "flow" }, h("div", { class: "lbl" }, p.flowTitle || "How it works"),
    h("ol", null, p.flow.map(function (f) { return h("li", null, h("span", { class: "k" }, f.k), h("strong", null, f.t), h("span", { class: "d" }, f.d)); }))) : null;
}
/* Live version of the ME 410 calculator, Case A: water in a 10 mm pipe, wall held at 320 K, inlet 300 K.
   Same equations and 300 K water properties as the project's hand-calculated case (0.010 kg/s, 5 m gives 311.39 K, 476.2 W). */
function pipeCalc(m, L) {
  var D = 0.01, Ts = 320, Ti = 300, mu = 0.000855, k = 0.613, cp = 4179, Pr = 5.83;
  var Re = 4 * m / (Math.PI * D * mu), c = Math.PI * D * (3.66 * k / D) / (m * cp);
  function T(x) { return Ts - (Ts - Ti) * Math.exp(-c * x); }
  return { Re: Re, ok: Re < 2300, T: T, To: T(L), q: m * cp * (T(L) - Ti), xt: 0.05 * Re * Pr * D };
}
function pipeDemo() {
  var uid = "pg" + Math.random().toString(36).slice(2, 8), stops = [];
  for (var i = 0; i <= 8; i++) stops.push(svgEl("stop", { offset: i / 8 }));
  var curve = svgEl("path", { class: "pd-curve" }), pipe = svgEl("rect", { x: 34, y: 18, width: 312, height: 30, fill: "url(#" + uid + ")", class: "pd-pipe" });
  function txt(x, y, t, anchor) { var e = svgEl("text", { x: x, y: y, "text-anchor": anchor || "start" }); e.textContent = t; return e; }
  var svg = svgEl("svg", { viewBox: "0 0 360 170", class: "pd-svg", "aria-hidden": "true" }, [
    svgEl("defs", {}, [svgEl("linearGradient", { id: uid }, stops)]), pipe,
    svgEl("line", { x1: 34, x2: 346, y1: 70, y2: 70, class: "pd-wall" }), svgEl("path", { d: "M34 62V150H346", class: "pd-axis" }), curve,
    txt(30, 73, "320", "end"), txt(30, 153, "300", "end"), txt(346, 64, "wall 320 K", "end"), txt(34, 164, "inlet"), txt(346, 164, "outlet", "end")]);
  var out = h("div", { class: "pd-out" }), note = h("div", { class: "pd-note", role: "status" });
  function slider(label, min, max, step, val, fmt) {
    var v = h("output", null), el = h("input", { type: "range", min: min, max: max, step: step, value: val, "aria-label": label, oninput: function () { v.textContent = fmt(+el.value); draw(); } });
    v.textContent = fmt(val);
    return { el: el, row: h("label", { class: "pd-row" }, h("span", null, label), el, v) };
  }
  var m = slider("Flow rate", 0.002, 0.018, 0.0005, 0.01, function (x) { return (x * 1000).toFixed(1) + " g/s"; }), L = slider("Pipe length", 1, 15, 0.5, 5, function (x) { return x.toFixed(1) + " m"; });
  function draw() {
    var len = +L.el.value, r = pipeCalc(+m.el.value, len), d = "";
    stops.forEach(function (s, i) { var f = (r.T(len * i / 8) - 300) / 20; s.setAttribute("stop-color", r.ok ? "rgb(" + [28 + 204 * f, 86 + 6 * f, 201 - 160 * f].map(Math.round).join(",") + ")" : "#8e9aa5"); });
    for (var i = 0; i <= 40; i++) d += (i ? "L" : "M") + (34 + 312 * i / 40).toFixed(1) + " " + (150 - 4 * (r.T(len * i / 40) - 300)).toFixed(1);
    curve.setAttribute("d", r.ok ? d : "M0 0");
    out.replaceChildren.apply(out, [["Reynolds no.", Math.round(r.Re)], ["Outlet temp", r.ok ? r.To.toFixed(1) + " K" : "—"], ["Heat rate", r.ok ? Math.round(r.q) + " W" : "—"]].map(function (x) { return h("div", null, h("span", null, x[0]), h("strong", null, x[1])); }));
    note.className = "pd-note" + (!r.ok ? " stop" : len < r.xt ? " warn" : "");
    note.textContent = !r.ok ? "Stopped: Re ≥ 2300, so the flow isn't laminar and these equations don't apply." : len < r.xt ? "Warning: pipe is shorter than the " + r.xt.toFixed(1) + " m thermal entry length, so this is approximate." : "Laminar and fully developed within the pipe.";
  }
  draw();
  return h("div", { class: "pd" }, h("div", { class: "pd-head" }, h("span", null, "Try it"), h("span", null, "Water · 10 mm pipe")), svg, m.row, L.row, out, note);
}
/* Drawing-plate stand-in until the project has a photo or render. */
function plate(p) {
  var i = state.projects.indexOf(p) + 4, total = state.projects.length + 3;
  return h("div", { class: "plate", "aria-hidden": "true" },
    h("span", { class: "plate-x" }), h("span", { class: "plate-no" }, dwg(p)),
    h("span", { class: "plate-sub" }, (KINDS[p.kind] || KINDS.d).label),
    h("span", { class: "plate-foot" }, h("span", null, "Sheet " + i + " of " + total), h("span", null, p.status === "wip" ? "In progress" : "Complete")));
}

/* The dial: cards on an arc, with a rotary-encoder face underneath. One tick per project. */
var DSTEP = 12;   // degrees between projects on the dial face
function svgEl(tag, attrs, kids) {
  var el = document.createElementNS("http://www.w3.org/2000/svg", tag);
  for (var k in attrs || {}) { if (k.slice(0, 2) === "on") el.addEventListener(k.slice(2), attrs[k]); else el.setAttribute(k, attrs[k]); }
  (kids || []).forEach(function (c) { if (c) el.appendChild(c); });
  return el;
}
function polar(r, deg) { var a = deg * Math.PI / 180; return [180 + r * Math.sin(a), 236 - r * Math.cos(a)]; }
function dialFace(list) {
  var n = list.length, parts = [];
  for (var a = -60; a <= (n - 1) * DSTEP + 60; a += 3) {
    var p1 = polar(207, a), p2 = polar(216, a);
    parts.push(svgEl("line", { x1: p1[0], y1: p1[1], x2: p2[0], y2: p2[1], class: "minor" }));
  }
  list.forEach(function (p, i) {
    var a = i * DSTEP, p1 = polar(194, a), p2 = polar(216, a), t = polar(180, a), k = KINDS[p.kind] || KINDS.d;
    parts.push(svgEl("g", { class: "major " + k.cls, "data-i": i, onclick: function () { dialGo(i); } }, [
      svgEl("line", { x1: p1[0], y1: p1[1], x2: p2[0], y2: p2[1], class: "hit" }),
      svgEl("line", { x1: p1[0], y1: p1[1], x2: p2[0], y2: p2[1], class: "mk" }),
      (function () { var tx = svgEl("text", { x: t[0], y: t[1] + 3, "text-anchor": "middle", transform: "rotate(" + a + " " + t[0] + " " + t[1] + ")" }); tx.textContent = String(i + 1).padStart(2, "0"); return tx; })()
    ]));
  });
  return svgEl("svg", { class: "dial-face", viewBox: "0 0 360 100", "aria-hidden": "true" }, [
    svgEl("defs", {}, [svgEl("linearGradient", { id: "dialfade", x1: "0", x2: "1", y1: "0", y2: "0" }, [svgEl("stop", { offset: "0", "stop-color": "#fff", "stop-opacity": "0" }), svgEl("stop", { offset: ".22", "stop-color": "#fff", "stop-opacity": "1" }), svgEl("stop", { offset: ".78", "stop-color": "#fff", "stop-opacity": "1" }), svgEl("stop", { offset: "1", "stop-color": "#fff", "stop-opacity": "0" })]), svgEl("mask", { id: "dialmask" }, [svgEl("rect", { x: "0", y: "0", width: "360", height: "100", fill: "url(#dialfade)" })])]),
    svgEl("path", { d: "M " + polar(216, -50).join(" ") + " A 216 216 0 0 1 " + polar(216, 50).join(" "), class: "rim" }),
    svgEl("g", { mask: "url(#dialmask)" }, [svgEl("g", { class: "dial-rot" }, parts)]),
    svgEl("path", { d: "M172 2 L188 2 L180 14 Z", class: "pointer" })
  ]);
}
function dialView(list) {
  if (!list.length) return h("p", { class: "muted" }, "No projects in this group.");
  ui.dial = Math.max(0, Math.min(ui.dial, list.length - 1));
  var cards = list.map(function (p, i) {
    var k = KINDS[p.kind] || KINDS.d;
    return h("button", { class: "dcard " + k.cls, type: "button", tabindex: "-1", "data-i": i, onclick: function () { if (i === ui.dial) location.hash = openLink(p); else dialGo(i); } },
      h("span", { class: "dc-top" }, h("span", { class: "kind" }, h("span", { class: "dot" }), k.label), h("span", { class: "dc-no" }, dwg(p))),
      h("span", { class: "dc-title" }, p.title),
      h("span", { class: "dc-meta" }, [p.org, p.dates].filter(Boolean).join(" · ")),
      h("span", { class: "dc-sum" }, p.summary),
      h("span", { class: "dc-foot" }, h("span", { class: "status " + (p.status === "wip" ? "wip" : "done") }, p.status === "wip" ? "In progress" : "Complete"), h("span", { class: "dc-open" }, "Open project")));
  });
  return h("div", { class: "dial rv", "data-rv": "dial" },
    h("div", { class: "dial-track", tabindex: "0", role: "group", "aria-roledescription": "dial", "aria-label": "Projects. Arrow keys turn the dial, Enter opens the project in the center." }, cards),
    h("div", { class: "dial-ctrl" },
      h("button", { class: "btn small dial-btn", type: "button", "aria-label": "Previous project", onclick: function () { dialGo(ui.dial - 1); } }, icon("left")),
      dialFace(list),
      h("button", { class: "btn small dial-btn", type: "button", "aria-label": "Next project", onclick: function () { dialGo(ui.dial + 1); } }, icon("right"))),
    h("div", { class: "dial-read", "aria-live": "polite" }),
    h("div", { class: "dial-hint" }, window.matchMedia && matchMedia("(pointer: coarse)").matches ? "Swipe or tap a tick to turn · tap the center card to open" : "Scroll, drag or use the arrow keys to turn · click the center card to open"));
}
function dialTrack() { return root.querySelector(".dial-track"); }
function dialStep(track) { var c = track.children; return c.length > 1 ? c[1].offsetLeft - c[0].offsetLeft : 1; }
function dialGo(i) {
  var track = dialTrack(); if (!track) return;
  i = Math.max(0, Math.min(track.children.length - 1, i));
  track.scrollTo({ left: i * dialStep(track), behavior: reduceMotion ? "auto" : "smooth" });
}
var dialCleanup = null;
function setupDial() {
  if (dialCleanup) { dialCleanup(); dialCleanup = null; }
  var track = dialTrack(); if (!track) return;
  var cards = [].slice.call(track.children), list = visible(), rot = root.querySelector(".dial-rot"), read = root.querySelector(".dial-read"), majors = [].slice.call(root.querySelectorAll(".dial-face .major")), shown = -1, raf = 0;
  function update() {
    raf = 0;
    var sw = dialStep(track), f = track.scrollLeft / sw, mid = track.scrollLeft + track.clientWidth / 2;
    cards.forEach(function (c, i) {
      var d = (c.offsetLeft + c.offsetWidth / 2 - mid) / sw, a = Math.min(Math.abs(d), 3);
      c.style.transform = "translateY(" + (a * a * 9).toFixed(1) + "px) rotate(" + (Math.max(-3, Math.min(3, d)) * 3.5).toFixed(2) + "deg) scale(" + (1 - a * 0.06).toFixed(3) + ")";
      c.style.opacity = String(Math.max(0.25, 1 - a * 0.28));
      c.classList.toggle("on", Math.abs(d) < 0.5);
    });
    if (rot) rot.setAttribute("transform", "rotate(" + (-f * DSTEP).toFixed(2) + " 180 236)");
    var i = Math.max(0, Math.min(cards.length - 1, Math.round(f)));
    if (i !== shown) {
      shown = ui.dial = i;
      read.textContent = String(i + 1).padStart(2, "0") + " / " + String(cards.length).padStart(2, "0") + "  ·  " + dwg(list[i]) + "  ·  " + list[i].title;
      majors.forEach(function (m, j) { m.classList.toggle("on", j === i); });
    }
  }
  function queue() { if (!raf) raf = requestAnimationFrame(update); }
  track.scrollLeft = ui.dial * dialStep(track);
  update();
  track.addEventListener("scroll", queue, { passive: true });
  // Mouse wheel turns the dial one click at a time; at either end the page scrolls on as normal.
  var acc = 0, lock = 0;
  track.addEventListener("wheel", function (e) {
    var dy = Math.abs(e.deltaY) > Math.abs(e.deltaX) ? e.deltaY : 0; if (!dy) return;
    if ((dy < 0 && ui.dial === 0) || (dy > 0 && ui.dial === cards.length - 1)) return;
    e.preventDefault();
    if (Date.now() < lock) return;
    acc += dy;
    if (Math.abs(acc) > 30) { dialGo(ui.dial + (acc > 0 ? 1 : -1)); acc = 0; lock = Date.now() + 260; }
  }, { passive: false });
  // Drag with a mouse (touch already scrolls natively).
  var drag = null;
  track.addEventListener("pointerdown", function (e) { if (e.pointerType !== "mouse" || e.button) return; drag = { x: e.clientX, left: track.scrollLeft, moved: false }; });
  function onMove(e) {
    if (!drag) return; var dx = e.clientX - drag.x;
    if (Math.abs(dx) > 4) { drag.moved = true; track.classList.add("dragging"); }
    if (drag.moved) track.scrollLeft = drag.left - dx;
  }
  function onUp() {
    if (!drag) return; var moved = drag.moved; drag = null; track.classList.remove("dragging");
    if (moved) { dialGo(Math.round(track.scrollLeft / dialStep(track))); track.addEventListener("click", function stop(ev) { ev.stopPropagation(); ev.preventDefault(); }, { capture: true, once: true }); }
  }
  window.addEventListener("pointermove", onMove);
  window.addEventListener("pointerup", onUp);
  window.addEventListener("resize", queue);
  dialCleanup = function () { window.removeEventListener("pointermove", onMove); window.removeEventListener("pointerup", onUp); window.removeEventListener("resize", queue); if (raf) cancelAnimationFrame(raf); };
  track.addEventListener("keydown", function (e) {
    if (e.key === "ArrowRight" || e.key === "ArrowDown") { e.preventDefault(); dialGo(ui.dial + 1); }
    else if (e.key === "ArrowLeft" || e.key === "ArrowUp") { e.preventDefault(); dialGo(ui.dial - 1); }
    else if (e.key === "Home") { e.preventDefault(); dialGo(0); }
    else if (e.key === "End") { e.preventDefault(); dialGo(cards.length - 1); }
    else if (e.key === "Enter" || e.key === " ") { e.preventDefault(); location.hash = openLink(list[ui.dial]); }
  });
}

/* One project's own page. */
function projectPage(p) {
  var all = state.projects, i = all.indexOf(p), prev = all[i - 1], next = all[i + 1], k = KINDS[p.kind] || KINDS.d, imgs = (p.images || []).filter(imgSrc);
  function part(letter, title, body) { return h("section", { class: "pp-part rv", "data-rv": "pp-" + p.id + letter }, h("div", { class: "pp-zone" }, letter), h("div", null, h("h2", null, title), body)); }
  return h("main", { class: "ppage " + k.cls },
    h("div", { class: "pp-hero" }, h("div", { class: "wrap" },
      h("a", { class: "pp-back", href: "#projects" }, icon("left"), "All projects"),
      h("div", { class: "pp-grid" },
        h("div", null,
          h("div", { class: "kind" }, h("span", { class: "dot" }), k.label + " · " + dwg(p)),
          h("h1", null, p.title),
          h("p", { class: "pp-lead" }, p.summary),
          tags(p.tools), appBtn(p)),
        h("div", { class: "tblock" },
          tb("Dwg no", dwg(p)),
          h("div", null, h("span", { class: "k" }, "Status"), h("span", { class: "v" }, h("span", { class: "status " + (p.status === "wip" ? "wip" : "done") }, p.status === "wip" ? "In progress" : "Complete"))),
          tb("Organization", p.org, true), tb("Role", p.role, true), tb("Dates", p.dates, true))))),
    h("div", { class: "wrap pp-body" },
      h("div", { class: "pp-gallery" + (imgs.length === 1 ? " one" : "") }, imgs.length ? imgs.map(fig) : p.demo === "pipe" ? pipeDemo() : h("div", { class: "pp-plate" }, plate(p))),
      metrics(p), flow(p),
      part("A", "Problem", h("p", null, p.problem)),
      part("B", "What I did", bullets(p.approach)),
      part("C", "Results", bullets(p.results)),
      linksRow(p.links),
      h("nav", { class: "pp-nav", "aria-label": "Other projects" },
        prev ? h("a", { class: "pp-prev", href: openLink(prev) }, h("span", { class: "k" }, "Previous · " + dwg(prev)), h("span", { class: "t" }, prev.title)) : h("span"),
        next ? h("a", { class: "pp-next", href: openLink(next) }, h("span", { class: "k" }, "Next · " + dwg(next)), h("span", { class: "t" }, next.title)) : h("span"))));
}
function sheet(p) {
  var k = KINDS[p.kind] || KINDS.d, imgs = (p.images || []).filter(imgSrc);
  return h("article", { class: "sheet rv " + k.cls, id: p.id, "data-rv": p.id },
    h("div", { class: "main" },
      h("div", { class: "kind" }, h("span", { class: "dot" }), k.label),
      h("h3", null, h("a", { href: openLink(p) }, p.title)),
      h("p", { class: "sum" }, p.summary),
      tags(p.tools),
      h("details", { class: "more", open: ui.open[p.id] || null, ontoggle: function (e) { ui.open[p.id] = e.currentTarget.open; } },
        h("summary", null, "Problem, approach and results"),
        detailCols(p),
        imgs.length > 1 ? h("div", { class: "gallery" }, imgs.slice(1).map(fig)) : null,
        linksRow(p.links))),
    h("div", { class: "side" },
      imgs.length ? fig(imgs[0]) : null,
      h("div", { class: "tblock" },
        tb("Dwg no", dwg(p)),
        h("div", null, h("span", { class: "k" }, "Status"), h("span", { class: "v" }, h("span", { class: "status " + (p.status === "wip" ? "wip" : "done") }, p.status === "wip" ? "In progress" : "Complete"))),
        tb("Organization", p.org, true), tb("Role", p.role, true), tb("Dates", p.dates, true))));
}
function detailCols(p) {
  return h("div", { class: "cols3" },
    h("div", null, h("h4", null, "Problem"), h("p", null, p.problem)),
    h("div", null, h("h4", null, "What I did"), h("ul", null, (p.approach || []).map(function (a) { return h("li", null, a); }))),
    h("div", null, h("h4", null, "Results"), h("ul", null, (p.results || []).map(function (a) { return h("li", null, a); }))));
}
function fig(im) { return h("figure", { class: "fig" }, h("a", { href: imgSrc(im), target: "_blank", rel: "noopener", title: "Open full size" }, h("img", { src: imgSrc(im), alt: im.caption || "Project image", loading: "lazy" })), im.caption ? h("figcaption", null, im.caption) : null); }
/* "app": a folder in this site that holds a working program, such as "rpn/". */
function appBtn(p) { return /^[a-z0-9-]+\/$/.test(p.app || "") ? h("a", { class: "btn primary pp-app", href: p.app }, "Open the app") : null; }
function linksRow(links) { var ok = (links || []).filter(function (l) { return safeUrl(l.url); }); return ok.length ? h("div", { class: "links" }, ok.map(function (l) { return h("a", { href: safeUrl(l.url), target: "_blank", rel: "noopener" }, [l.label || "Link", icon("ext")]); })) : null; }
function bullets(b) { return h("ul", { class: "bul" }, (b || []).map(function (x) { return h("li", null, x); })); }
function experienceSec() {
  return h("section", { class: "block wrap" }, sectionHead("experience", "Experience"),
    h("div", { class: "xp" }, state.experience.map(function (x) {
      return h("div", { class: "xp-item" }, h("div", { class: "xp-when" }, x.dates, h("br"), x.location),
        h("div", null, h("h3", null, x.company), h("div", { class: "xp-role" }, x.role), bullets(x.bullets)),
        x.metric ? h("div", { class: "xp-metric" }, h("strong", null, x.metric.n), h("span", null, x.metric.l)) : null);
    })));
}
function certsSec() {
  return h("section", { class: "block wrap" }, sectionHead("certifications", "Certifications", String(state.certs.length).padStart(2, "0") + " earned"),
    h("div", { class: "certs" }, state.certs.map(function (c) {
      var meta = [c.issuer, c.date ? "Issued " + c.date : null, c.credentialId ? "ID " + c.credentialId : null].filter(Boolean);
      return h("div", { class: "cert rv", "data-rv": "c-" + c.name },
        h("div", { class: "seal", "aria-hidden": "true" }, c.code || "✓"),
        h("h3", null, c.name),
        h("div", { class: "meta" }, meta.map(function (m, j) { return [j ? h("br") : null, m]; })),
        safeUrl(c.url) ? h("a", { href: safeUrl(c.url), target: "_blank", rel: "noopener" }, "Verify credential", icon("ext")) : null);
    })));
}
function skillsSec() {
  var p = state.profile;
  return h("section", { class: "block wrap" }, sectionHead("skills", "Skills & Education"),
    h("div", { class: "skills" },
      h("div", { class: "edu" }, h("div", { class: "lbl" }, "Education"), h("div", null, h("strong", null, p.degree), ", " + p.school + " · " + p.grad,
        p.coursework && p.coursework.length ? h("ul", { class: "tags", style: "margin-top:8px" }, p.coursework.map(function (t) { return h("li", null, t); })) : null)),
      state.skills.map(function (s) { return h("div", { class: "skill-row" }, h("div", { class: "lbl" }, s.group), h("div", null, tags(s.items))); })));
}
function leadershipSec() {
  return h("section", { class: "block wrap" }, sectionHead("leadership", "Leadership"),
    h("div", { class: "xp" }, state.leadership.map(function (x) {
      return h("div", { class: "xp-item" }, h("div", { class: "xp-when" }, x.dates),
        h("div", null, h("h3", null, x.org), h("div", { class: "xp-role" }, x.role), bullets(x.bullets)));
    })));
}
function footer() { return h("footer", null, h("div", { class: "wrap" }, h("span", null, state.profile.name + " · Updated " + fmtDate(state.updated)), (state.profile.slogan || []).length ? h("span", { class: "foot-slogan" }, state.profile.slogan.join(" ")) : null, h("a", { href: "print.html" }, "Printable version"))); }
function copy(text, btn) {
  var done = function () { var t = btn.textContent; btn.textContent = "Copied"; setTimeout(function () { btn.textContent = t; }, 1400); };
  try { navigator.clipboard.writeText(text).then(done, function () {}); } catch (e) {}
}

/* Theme: follows the system until the visitor picks one; the choice is remembered. */
function toggleTheme() {
  var cur = document.documentElement.getAttribute("data-theme") || (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
  var next = cur === "dark" ? "light" : "dark";
  document.documentElement.setAttribute("data-theme", next);
  try { localStorage.setItem("pf-theme", next); } catch (e) {}
}

/* After each render: fade sheets in as they scroll into view (once), highlight the current section in the nav. */
function afterRender() {
  setupDial();
  observers.forEach(function (o) { o.disconnect(); }); observers = [];
  var items = [].slice.call(root.querySelectorAll(".rv"));
  if (reduceMotion || !("IntersectionObserver" in window)) items.forEach(function (el) { el.classList.add("in"); });
  else {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("in"); seen[e.target.getAttribute("data-rv")] = 1; io.unobserve(e.target); } });
    }, { rootMargin: "0px 0px -8% 0px" });
    items.forEach(function (el) { if (seen[el.getAttribute("data-rv")]) el.classList.add("in", "now"); else io.observe(el); });
    observers.push(io);
  }
  if ("IntersectionObserver" in window) {
    var spy = new IntersectionObserver(function (es) {
      es.forEach(function (e) { var t = e.target.querySelector("h2"); if (e.isIntersecting && t) setActive(t.id); });
    }, { rootMargin: "-45% 0px -50% 0px" });
    SECTIONS.forEach(function (s) { var el = document.getElementById(s[0]); if (el) spy.observe(el.closest("section") || el); });
    observers.push(spy);
  }
  onScroll();
}
function setActive(id) {
  ui.active = id;
  [].forEach.call(root.querySelectorAll(".nav a"), function (a) { if (a.getAttribute("data-sec") === id) a.setAttribute("aria-current", "true"); else a.removeAttribute("aria-current"); });
}
var ticking = false;
function onScroll() {
  if (ticking) return; ticking = true;
  requestAnimationFrame(function () {
    ticking = false;
    if (scrollY < 120 && ui.active) setActive("");
    var bar = root.querySelector(".progress"); if (!bar) return;
    var max = document.documentElement.scrollHeight - innerHeight;
    bar.style.transform = "scaleX(" + (max > 0 ? Math.min(1, scrollY / max) : 0) + ")";
  });
}
window.addEventListener("scroll", onScroll, { passive: true });

/* Interview mode: one project per screen, arrow keys to move. */
function slides() {
  var p = state.profile, out = [];
  out.push(function () {
    return h("div", { class: "slide" },
      h("div", { class: "eyebrow" }, p.degree + " · " + p.school + " · " + p.grad), h("h2", null, p.name), slogan(p.slogan), h("p", { class: "lead" }, p.headline),
      h("p", { class: "lead", style: "color:var(--muted)" }, p.summary),
      h("div", { class: "tblock", style: "max-width:520px" }, tb("Projects", String(state.projects.length)), tb("Certifications", String(state.certs.length)), tb("Experience", state.experience.map(function (x) { return x.company; }).join(" · "), true)));
  });
  visible().forEach(function (pr) {
    var k = KINDS[pr.kind] || KINDS.d;
    out.push(function () {
      var im = (pr.images || []).filter(imgSrc)[0];
      return h("div", { class: "slide " + k.cls },
        h("div", { class: "slide-grid" },
          h("div", { style: "display:grid;gap:14px;min-width:0" }, h("div", { class: "kind" }, h("span", { class: "dot" }), k.label + " · " + dwg(pr)), h("h2", null, pr.title), h("p", { class: "lead" }, pr.summary), tags(pr.tools)),
          h("div", { style: "display:grid;gap:12px;min-width:0" }, im ? fig(im) : null, h("div", { class: "tblock" }, tb("Organization", pr.org, true), tb("Role", pr.role), tb("Dates", pr.dates)))),
        detailCols(pr));
    });
  });
  out.push(function () {
    return h("div", { class: "slide" }, h("h2", null, "Experience & certifications"),
      h("div", { class: "cols3", style: "grid-template-columns:repeat(auto-fit,minmax(240px,1fr))" },
        state.experience.map(function (x) { return h("div", null, h("h4", null, x.dates), h("p", null, h("strong", null, x.company), " · " + x.role)); }),
        state.certs.map(function (c) { return h("div", null, h("h4", null, "Certification"), h("p", null, h("strong", null, c.name), h("br"), c.issuer)); })));
  });
  return out;
}
function presentView() {
  var s = slides(); ui.slide = Math.max(0, Math.min(ui.slide, s.length - 1));
  return h("div", { class: "present", role: "dialog", "aria-label": "Interview mode" },
    h("div", { class: "p-bar" }, h("span", null, state.profile.name.toUpperCase() + " · SHEET " + (ui.slide + 1) + " OF " + s.length),
      h("div", { class: "actions" },
        h("button", { class: "btn small", onclick: function () { go(-1); }, disabled: ui.slide === 0 || null }, icon("left"), "Prev"),
        h("button", { class: "btn small", onclick: function () { go(1); }, disabled: ui.slide === s.length - 1 || null }, "Next", icon("right")),
        h("button", { class: "btn small", onclick: fullscreen }, "Full screen"),
        h("button", { class: "btn small primary", onclick: closePresent }, "Exit"))),
    h("div", { class: "p-stage" }, s[ui.slide]()));
}
function openPresent() { ui.present = true; ui.slide = 0; if (location.hash !== "#present") history.replaceState(null, "", "#present"); render(); }
function closePresent() { ui.present = false; try { if (document.fullscreenElement) document.exitFullscreen(); } catch (e) {} history.replaceState(null, "", location.pathname); render(); }
function go(d) { ui.slide += d; render(); }
function fullscreen() { try { var r = document.documentElement.requestFullscreen(); if (r && r.catch) r.catch(function () {}); } catch (e) {} }
document.addEventListener("keydown", function (e) {
  if (!ui.present) return;
  var n = slides().length;
  if (e.key === "ArrowRight" || e.key === "PageDown" || e.key === " ") { e.preventDefault(); if (ui.slide < n - 1) go(1); }
  else if (e.key === "ArrowLeft" || e.key === "PageUp") { e.preventDefault(); if (ui.slide > 0) go(-1); }
  else if (e.key === "Escape") closePresent();
});

fetch("portfolio.json", { cache: "no-cache" }).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }).then(function (d) {
  state = d;
  document.documentElement.classList.add("intro");
  setTimeout(function () { document.documentElement.classList.remove("intro"); }, 1400);
  if (d.profile && d.profile.name) document.title = d.profile.name + " · Engineering Portfolio";
  legacyHash();
  render();
  if (location.hash === "#present") openPresent();
  else if (location.hash && !route()) { var t = document.getElementById(location.hash.slice(1)); if (t) t.scrollIntoView(); }
}).catch(function () {
  root.replaceChildren(h("div", { class: "wrap loading" }, "Couldn't load portfolio.json. If you opened this file directly, run a local server instead (see README)."));
});
})();
