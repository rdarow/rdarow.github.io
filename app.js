/* Portfolio site. All content comes from portfolio.json; edit that file, not this one. */
(function () {
"use strict";
var KINDS = { d: { label: "Design & Analysis", cls: "kd" }, m: { label: "Manufacturing & Quality", cls: "km" }, s: { label: "Software", cls: "ks" } };
var state = null;
var ui = { filter: "all", open: {}, present: false, slide: 0, active: "" };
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

function render() {
  var y = window.scrollY;
  root.replaceChildren(topbar(), hero(), projectsSec(), experienceSec(), certsSec(), skillsSec(), leadershipSec(), footer(), ui.present ? presentView() : null);
  window.scrollTo(0, y);
  afterRender();
}
var SECTIONS = [["projects", "Projects"], ["experience", "Experience"], ["certifications", "Certifications"], ["skills", "Skills"], ["leadership", "Leadership"]];
function topbar() {
  return h("header", { class: "top" }, h("div", { class: "wrap" },
    h("a", { class: "mark", href: "#top" }, state.profile.name),
    h("nav", { class: "nav", "aria-label": "Sections" }, SECTIONS.map(function (n) { return h("a", { href: "#" + n[0], "data-sec": n[0], "aria-current": ui.active === n[0] ? "true" : null }, n[1]); })),
    h("div", { class: "actions" },
      h("button", { class: "btn icon", "aria-label": "Switch light or dark theme", title: "Light / dark", onclick: toggleTheme }, h("span", { "aria-hidden": "true" }, "◐")),
      h("button", { class: "btn", onclick: function () { openPresent(); } }, "▶ Interview mode"),
      h("a", { class: "btn", href: "print.html?print=1" }, "⎙ Print / PDF"))),
    h("div", { class: "progress", "aria-hidden": "true" }));
}
function hero() {
  var p = state.profile;
  return h("div", { class: "hero", id: "top" }, h("div", { class: "wrap" },
    h("span", { class: "crop tl", "aria-hidden": "true" }), h("span", { class: "crop tr", "aria-hidden": "true" }), h("span", { class: "crop bl", "aria-hidden": "true" }), h("span", { class: "crop br", "aria-hidden": "true" }),
    h("div", null,
      h("div", { class: "eyebrow" }, "Engineering Portfolio · " + p.degree + " · " + p.grad),
      h("h1", null, p.name),
      h("div", { class: "dim", "aria-hidden": "true" }, h("span", null, String(state.projects.length).padStart(2, "0") + " projects · " + String(state.certs.length).padStart(2, "0") + " certifications · " + String(state.experience.length).padStart(2, "0") + " industry roles")),
      h("div", { class: "headline" }, p.headline),
      h("p", { class: "summary" }, p.summary),
      h("div", { class: "contact" },
        p.email ? h("a", { class: "addr", href: "mailto:" + p.email }, p.email) : null,
        p.email ? h("button", { class: "btn small", onclick: function (e) { copy(p.email, e.currentTarget); } }, "Copy email") : null,
        safeUrl(p.linkedin) ? h("a", { class: "btn small", href: safeUrl(p.linkedin), target: "_blank", rel: "noopener" }, "LinkedIn ↗") : null,
        safeUrl(p.resume) ? h("a", { class: "btn small", href: safeUrl(p.resume), target: "_blank", rel: "noopener" }, "Résumé ↗") : (p.resume ? h("a", { class: "btn small", href: p.resume, target: "_blank" }, "Résumé (PDF)") : null))),
    h("div", { class: "tblock", "aria-label": "Portfolio title block" },
      tb("Drawn by", initials(p.name)), tb("Discipline", "Mechanical"),
      tb("School", p.school, true),
      tb("Projects", String(state.projects.length).padStart(2, "0")), tb("Grad", p.grad),
      tb("Location", p.location), tb("Updated", fmtDate(state.updated)))));
}
function sectionHead(id, title, note) {
  var i = SECTIONS.map(function (s) { return s[0]; }).indexOf(id);
  return h("div", { class: "shead rv", "data-rv": "h-" + id }, h("h2", { id: id }, i >= 0 ? h("span", { class: "secno", "aria-hidden": "true" }, String(i + 1).padStart(2, "0")) : null, title), h("span", { class: "note" }, note));
}
function projectsSec() {
  var counts = { all: state.projects.length };
  state.projects.forEach(function (p) { counts[p.kind] = (counts[p.kind] || 0) + 1; });
  var chips = [["all", "All"], ["d", KINDS.d.label], ["m", KINDS.m.label], ["s", KINDS.s.label]].filter(function (c) { return counts[c[0]]; }).map(function (c) {
    return h("button", { class: "chip " + (KINDS[c[0]] ? KINDS[c[0]].cls : ""), "aria-pressed": String(ui.filter === c[0]), onclick: function () { ui.filter = c[0]; render(); } },
      KINDS[c[0]] ? h("span", { class: "dot" }) : null, c[1], h("span", { class: "n" }, counts[c[0]]));
  });
  return h("section", { class: "block wrap" },
    sectionHead("projects", "Projects", String(state.projects.length).padStart(2, "0") + " sheets"),
    h("div", { class: "filters", role: "group", "aria-label": "Filter projects" }, chips),
    h("div", { class: "sheets" }, visible().map(sheet)));
}
function sheet(p) {
  var k = KINDS[p.kind] || KINDS.d, imgs = (p.images || []).filter(imgSrc);
  return h("article", { class: "sheet rv " + k.cls, id: p.id, "data-rv": p.id },
    h("div", { class: "main" },
      h("div", { class: "kind" }, h("span", { class: "dot" }), k.label),
      h("h3", null, p.title),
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
function fig(im) { return h("figure", { class: "fig" }, h("img", { src: imgSrc(im), alt: im.caption || "Project image", loading: "lazy" }), im.caption ? h("figcaption", null, im.caption) : null); }
function linksRow(links) { var ok = (links || []).filter(function (l) { return safeUrl(l.url); }); return ok.length ? h("div", { class: "links" }, ok.map(function (l) { return h("a", { href: safeUrl(l.url), target: "_blank", rel: "noopener" }, (l.label || "Link") + " ↗"); })) : null; }
function bullets(b) { return h("ul", { class: "bul" }, (b || []).map(function (x) { return h("li", null, x); })); }
function experienceSec() {
  return h("section", { class: "block wrap" }, sectionHead("experience", "Experience", "Industry"),
    h("div", { class: "xp" }, state.experience.map(function (x) {
      return h("div", { class: "xp-item" }, h("div", { class: "xp-when" }, x.dates, h("br"), x.location),
        h("div", null, h("h3", null, x.company), h("div", { class: "xp-role" }, x.role), bullets(x.bullets)));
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
        safeUrl(c.url) ? h("a", { href: safeUrl(c.url), target: "_blank", rel: "noopener" }, "Verify credential ↗") : null);
    })));
}
function skillsSec() {
  var p = state.profile;
  return h("section", { class: "block wrap" }, sectionHead("skills", "Skills & Education", "Tools I use"),
    h("div", { class: "skills" },
      h("div", { class: "edu" }, h("div", { class: "lbl" }, "Education"), h("div", null, h("strong", null, p.degree), ", " + p.school + " · " + p.grad,
        p.coursework && p.coursework.length ? h("ul", { class: "tags", style: "margin-top:8px" }, p.coursework.map(function (t) { return h("li", null, t); })) : null)),
      state.skills.map(function (s) { return h("div", { class: "skill-row" }, h("div", { class: "lbl" }, s.group), h("div", null, tags(s.items))); })));
}
function leadershipSec() {
  return h("section", { class: "block wrap" }, sectionHead("leadership", "Leadership", "Campus"),
    h("div", { class: "xp" }, state.leadership.map(function (x) {
      return h("div", { class: "xp-item" }, h("div", { class: "xp-when" }, x.dates),
        h("div", null, h("h3", null, x.org), h("div", { class: "xp-role" }, x.role), bullets(x.bullets)));
    })));
}
function footer() { return h("footer", null, h("div", { class: "wrap" }, h("span", null, state.profile.name + " · Updated " + fmtDate(state.updated)), h("a", { href: "print.html" }, "Printable version"))); }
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
      h("div", { class: "eyebrow" }, p.degree + " · " + p.school + " · " + p.grad), h("h2", null, p.name), h("p", { class: "lead" }, p.headline),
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
        h("button", { class: "btn small", onclick: function () { go(-1); }, disabled: ui.slide === 0 || null }, "← Prev"),
        h("button", { class: "btn small", onclick: function () { go(1); }, disabled: ui.slide === s.length - 1 || null }, "Next →"),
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
  render();
  if (location.hash === "#present") openPresent();
  else if (location.hash) { var t = document.getElementById(location.hash.slice(1)); if (t) t.scrollIntoView(); }
}).catch(function () {
  root.replaceChildren(h("div", { class: "wrap loading" }, "Couldn't load portfolio.json. If you opened this file directly, run a local server instead (see README)."));
});
})();
