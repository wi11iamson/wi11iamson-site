/* wi11iamson release log: filters a server-rendered list of releases.
   Copy of the wi11iamson monorepo's tools/monorepo/release-log/release-log.js; change both together.
   Markup it expects (any page can render it):
     <form data-rl-controls> with
       buttons [data-rl-product="id"] (and one with data-rl-product="all"),
       <select data-rl-version>, checkboxes [data-rl-kind="New"], <input data-rl-search>
     <ol data-rl-list> of <li data-rl-entry data-product="id" data-version="1.2.0" data-kinds="New|Fixed">
       each holding <section data-rl-section="New"> blocks
     [data-rl-count] for the "Showing N releases" line, [data-rl-empty] for the empty state.
   No timers, no animation; state lives in the address hash so a filtered view can be shared. */
(function () {
  "use strict";
  var root = document.querySelector("[data-rl-controls]");
  var list = document.querySelector("[data-rl-list]");
  if (!root || !list) return;
  var entries = Array.prototype.slice.call(list.querySelectorAll("[data-rl-entry]"));
  var productBtns = Array.prototype.slice.call(root.querySelectorAll("[data-rl-product]"));
  var versionSel = root.querySelector("[data-rl-version]");
  var kindBoxes = Array.prototype.slice.call(root.querySelectorAll("[data-rl-kind]"));
  var search = root.querySelector("[data-rl-search]");
  var countEl = document.querySelector("[data-rl-count]");
  var emptyEl = document.querySelector("[data-rl-empty]");
  var state = { product: "all", version: "all", kinds: [], q: "" };

  var kindNames = kindBoxes.map(function (c) { return c.getAttribute("data-rl-kind"); });
  // A hash with no "=" is a release's own anchor (its version link): keep the filters, show it.
  function isAnchor() { return location.hash.length > 1 && location.hash.indexOf("=") === -1; }
  function readHash() {
    if (isAnchor()) return false;
    var h = new URLSearchParams(location.hash.replace(/^#/, ""));
    state.product = h.get("product") || "all";
    state.version = h.get("version") || "all";
    state.kinds = (h.get("kinds") || "").split(",").filter(function (k) { return kindNames.indexOf(k) !== -1; });
    state.q = h.get("q") || "";
    if (!productBtns.some(function (b) { return b.getAttribute("data-rl-product") === state.product; })) state.product = "all";
    return true;
  }
  function showAnchor() {
    var el = isAnchor() && document.getElementById(decodeURIComponent(location.hash.slice(1)));
    if (!el || !el.hasAttribute("data-rl-entry")) return;
    if (el.hidden) { state = { product: "all", version: "all", kinds: [], q: "" }; fillVersions(); apply(); }
    if (el.scrollIntoView) el.scrollIntoView();
  }
  function writeHash() {
    var h = new URLSearchParams();
    if (state.product !== "all") h.set("product", state.product);
    if (state.version !== "all") h.set("version", state.version);
    if (state.kinds.length) h.set("kinds", state.kinds.join(","));
    if (state.q) h.set("q", state.q);
    var s = h.toString();
    history.replaceState(null, "", s ? "#" + s : location.pathname + location.search);
  }
  function fillVersions() {
    if (!versionSel) return;
    var keep = state.version;
    while (versionSel.options.length > 1) versionSel.remove(1);
    var seen = {};
    entries.forEach(function (e) {
      if (state.product !== "all" && e.dataset.product !== state.product) return;
      var v = state.product === "all" ? e.dataset.product + "@" + e.dataset.version : e.dataset.version;
      if (seen[v]) return;
      seen[v] = 1;
      var label = state.product === "all" ? e.dataset.productName + " " + e.dataset.version : e.dataset.version;
      versionSel.add(new Option(label, v));
    });
    state.version = seen[keep] ? keep : "all";
    versionSel.value = state.version;
  }
  function apply() {
    productBtns.forEach(function (b) {
      b.setAttribute("aria-pressed", String(b.getAttribute("data-rl-product") === state.product));
    });
    kindBoxes.forEach(function (c) { c.checked = state.kinds.indexOf(c.getAttribute("data-rl-kind")) !== -1; });
    if (search && search.value !== state.q) search.value = state.q;
    var q = state.q.trim().toLowerCase();
    var shown = 0;
    entries.forEach(function (e) {
      var ok = state.product === "all" || e.dataset.product === state.product;
      if (ok && state.version !== "all") {
        var v = state.product === "all" ? e.dataset.product + "@" + e.dataset.version : e.dataset.version;
        ok = v === state.version;
      }
      var kinds = (e.dataset.kinds || "").split("|");
      if (ok && state.kinds.length) ok = state.kinds.some(function (k) { return kinds.indexOf(k) !== -1; });
      Array.prototype.forEach.call(e.querySelectorAll("[data-rl-section]"), function (s) {
        s.hidden = state.kinds.length > 0 && state.kinds.indexOf(s.getAttribute("data-rl-section")) === -1;
      });
      if (ok && q) ok = e.textContent.toLowerCase().indexOf(q) !== -1;
      e.hidden = !ok;
      if (ok) shown++;
    });
    if (countEl) countEl.textContent = "Showing " + shown + (shown === 1 ? " release" : " releases") +
      (shown === entries.length ? "" : " of " + entries.length);
    if (emptyEl) emptyEl.hidden = shown !== 0;
  }
  productBtns.forEach(function (b) {
    b.addEventListener("click", function () {
      state.product = b.getAttribute("data-rl-product");
      state.version = "all";
      fillVersions(); apply(); writeHash();
    });
  });
  if (versionSel) versionSel.addEventListener("change", function () { state.version = versionSel.value; apply(); writeHash(); });
  kindBoxes.forEach(function (c) {
    c.addEventListener("change", function () {
      state.kinds = kindBoxes.filter(function (x) { return x.checked; }).map(function (x) { return x.getAttribute("data-rl-kind"); });
      apply(); writeHash();
    });
  });
  if (search) search.addEventListener("input", function () { state.q = search.value; apply(); writeHash(); });
  root.addEventListener("submit", function (ev) { ev.preventDefault(); });
  window.addEventListener("hashchange", function () {
    if (readHash()) { fillVersions(); apply(); } else showAnchor();
  });
  root.hidden = false;
  readHash(); fillVersions(); apply(); showAnchor();
})();
