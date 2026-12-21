// Find your start: the home page finder (src/index.njk). A role or a tool someone types maps
// to a frame of the hero's dot field (src/_data/finder.json, same order as FRAME below) and to
// three typical first tasks. Only classes change on the dots, through dot-morph.js, so CSS does
// the motion once per pick and reduced motion shows the end state. Nothing is sent or stored.
// Loaded with defer after dot-morph.js, so the page is parsed and w11DotMorph is ready.
(function () {
  // how a first task goes: each step lights its new dot once, as it comes into view
  var steps = document.querySelectorAll(".w11-steps-lit li");
  if (!("IntersectionObserver" in window)) steps.forEach(function (li) { li.classList.add("is-lit"); });
  else {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("is-lit"); io.unobserve(e.target); } });
    }, { threshold: 0.6 });
    steps.forEach(function (li) { io.observe(li); });
  }

  var svg = document.getElementById("finder-field"), out = document.getElementById("finder-out");
  var input = document.getElementById("finder-tool"), go = document.getElementById("finder-go");
  if (!svg || !out || !input || !go || !window.w11DotMorph) return;
  var FRAME = {"w": 0, "front": 1, "sales": 2, "field": 3, "owner": 4, "finance": 5, "email": 6, "sheet": 7, "docs": 8, "chat": 9};
  var PICKS = {
    front: { name: "Front office", tasks: ["Answer the same customer question faster", "Draft follow-ups from your notes", "Turn a long email thread into three lines"] },
    sales: { name: "Sales", tasks: ["Draft the follow-up after a quote goes out", "Prepare a one-page brief before a call", "Keep notes from each conversation in one place"] },
    field: { name: "Field and crews", tasks: ["Turn quick job notes into a tidy summary for the office", "Draft the day's schedule message for the crew", "Write up a job report from notes taken on site"] },
    owner: { name: "Owner", tasks: ["Turn a week of updates into one page", "See what a task costs your team today", "Compare two options in plain terms before deciding"] },
    finance: { name: "Finance", tasks: ["Sort receipts and expenses ready for review", "Draft a polite reminder for an overdue invoice", "Explain what changed in this month's numbers"] },
    email: { tasks: ["Turn a long thread into three lines", "Draft a reply from a few notes", "Pull dates and to-dos out of your inbox"] },
    sheet: { tasks: ["Explain what a sheet shows in plain words", "Clean up a messy list of names and dates", "Write the formula you would otherwise look up"] },
    docs: { tasks: ["Turn a rough outline into a first draft", "Shorten a long document to one page", "Rewrite a page so a customer can follow it"] },
    chat: { tasks: ["Catch up on a busy channel in a few lines", "Turn a conversation into a list of to-dos", "Draft a short update for the team"] },
    general: { tasks: ["Summarize a long thread or document", "Draft a first version of a routine message", "Pull the key dates and names out of notes"] }
  };
  // tool names people type, matched without case or spaces; each points to a kind of tool
  var TOOLS = {
    outlook: ["Outlook", "email"], gmail: ["Gmail", "email"], email: ["email", "email"], mail: ["email", "email"],
    excel: ["Excel", "sheet"], googlesheets: ["Google Sheets", "sheet"], sheets: ["Google Sheets", "sheet"], spreadsheet: ["a spreadsheet", "sheet"], numbers: ["Numbers", "sheet"],
    word: ["Word", "docs"], googledocs: ["Google Docs", "docs"], docs: ["Google Docs", "docs"], documents: ["documents", "docs"],
    teams: ["Teams", "chat"], microsoftteams: ["Teams", "chat"], slack: ["Slack", "chat"], chat: ["chat", "chat"],
    quickbooks: ["QuickBooks", "finance"], xero: ["Xero", "finance"], accounting: ["accounting", "finance"]
  };
  var roles = document.querySelectorAll(".w11-finder-btn[data-key]");
  var HINT = "Pick a role or a tool you use, and the dots show where teams like yours often begin.";

  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; }
  // the hand-off to Contact: the first task shown, and the tool if one was typed, in the address only
  function contactLink(task, tool) {
    var q = "?task=" + encodeURIComponent(task) + (tool ? "&tool=" + encodeURIComponent(tool) : "");
    var p = el("p", "w11-finder-next"), a = el("a", "", "Try a task like this first");
    a.href = "/contact/" + q;
    p.appendChild(a);
    return p;
  }
  function render(heading, tasks, tool) {
    out.textContent = "";
    out.appendChild(el("h2", "w11-label", "Typical first tasks"));
    if (!tasks) { out.appendChild(el("p", "w11-finder-hint", HINT)); return; }
    out.appendChild(el("p", "w11-finder-for", heading));
    var ol = el("ol", "w11-finder-list");
    tasks.forEach(function (t) { ol.appendChild(el("li", "", t)); });
    out.appendChild(ol);
    out.appendChild(el("p", "w11-finder-note", "Examples only. Yours depend on your work."));
    out.appendChild(contactLink(tasks[0], tool));
  }
  function press(key) { roles.forEach(function (b) { b.setAttribute("aria-pressed", String(b.getAttribute("data-key") === key)); }); }
  function rest() { press(null); window.w11DotMorph(svg, FRAME.w); render(); }
  function match(text) {
    var q = text.toLowerCase().replace(/[^a-z0-9]/g, "");
    if (!q) return null;
    if (TOOLS[q]) return TOOLS[q];
    if (q.length < 3) return undefined;
    var hits = Object.keys(TOOLS).filter(function (k) { return k.indexOf(q) === 0; });
    if (!hits.length) hits = Object.keys(TOOLS).filter(function (k) { return k.length >= 4 && q.indexOf(k) >= 0; }); // "ms teams", "microsoft excel"
    var kinds = hits.map(function (k) { return TOOLS[k][1]; }).filter(function (k, i, a) { return a.indexOf(k) === i; });
    return kinds.length === 1 ? TOOLS[hits[0]] : undefined;
  }
  // final: Enter or "Show tasks"; while typing, only a clear match changes the field
  function showTool(final) {
    var text = input.value.trim(), m = match(text);
    if (m === null) { if (final) rest(); return; }
    if (m) { press(null); window.w11DotMorph(svg, FRAME[m[1]]); render("With " + m[0], PICKS[m[1]].tasks, m[0]); return; }
    if (!final) return;
    press(null); window.w11DotMorph(svg, FRAME.w);
    render("No notes on \u201c" + text.slice(0, 40) + "\u201d here yet. Common first tasks with any tool:", PICKS.general.tasks, text.slice(0, 40));
  }

  roles.forEach(function (b) {
    b.addEventListener("click", function () {
      var key = b.getAttribute("data-key");
      if (b.getAttribute("aria-pressed") === "true") { rest(); return; }
      input.value = ""; press(key); window.w11DotMorph(svg, FRAME[key]); render(PICKS[key].name, PICKS[key].tasks);
    });
  });
  input.addEventListener("input", function () { if (input.value.trim()) showTool(false); else rest(); });
  input.addEventListener("keydown", function (e) { if (e.key === "Enter") { e.preventDefault(); showTool(true); } });
  go.addEventListener("click", function () { showTool(true); });
  // the controls show by their own class, so they never depend on the head script's timer
  var controls = document.querySelector(".w11-finder-controls");
  if (controls) controls.classList.add("is-ready");

})();
