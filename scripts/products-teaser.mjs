// The Products menu's line, in Jordan's words (Dec 22, 2026): "rework the statement in the products
// dropdown to something like: Practical tools for everyday work are on the way." Then, with the waitlist (Dec 22):
// "Update the page to say: Practical tools for everyday work are on the way. Be first to try them with your team." Pinned so a later
// change can't quietly bring back the old line or reword his. Changing it needs his say-so: update
// this file, the header, llms.txt and the release notes together.
export const TEASER = "Practical tools for everyday work are on the way. Be first to try them with your team.";
export const OLD_TEASER = ["Small tools for everyday work are on the way"];

const text = (s) => s.replace(/<[^>]+>/g, "").replace(/&nbsp;|&#160;/g, " ").replace(/&amp;/g, "&").replace(/&#39;|&#x27;|&rsquo;/g, "'").replace(/\s+/g, " ").trim();

// pages: [[name, html], ...] for every built page; llms: the built llms.txt. Returns a list of failures.
// Every page that has the Products menu must show the line, as the menu's statement, exactly once.
export function checkProductsTeaser(pages, llms) {
  const fails = [];
  let menus = 0;
  for (const [name, html] of pages) {
    // the menu may carry more classes; a release note quoting the old line elsewhere on a page is fine
    const panel = html.match(/<details class="[^"]*\bw11-menu\b[^"]*"[^>]*>[\s\S]*?<div class="[^"]*\bw11-menu-panel\b[^"]*"[^>]*>([\s\S]*?)<\/div>\s*<\/details>/);
    if (!panel) continue;
    menus++;
    for (const old of OLD_TEASER) if (text(panel[1]).includes(old)) fails.push(`${name}: Products menu still says the old line "${old}"`);
    const lines = [...panel[1].matchAll(/<p class="w11-menu-teaser"[^>]*>([\s\S]*?)<\/p>/g)].map((m) => text(m[1]));
    if (lines.length !== 1) fails.push(`${name}: Products menu has ${lines.length} statement lines, expected 1`);
    else if (lines[0] !== TEASER) fails.push(`${name}: Products menu says "${lines[0]}", expected "${TEASER}"`);
  }
  if (!menus) fails.push("no page has the Products menu");
  if (llms !== undefined) {
    const n = llms.split(TEASER).length - 1;
    if (n !== 1) fails.push(`llms.txt has the products line ${n} times, expected 1`);
    for (const old of OLD_TEASER) if (llms.includes(old)) fails.push(`llms.txt still says the old products line "${old}"`);
  }
  return fails;
}

// Jordan, Dec 22: "lets remove the dot" beside the menu's "Coming to beta soon" label. The kit puts a dot
// before every label, so site.css turns it off inside the menu. css: the built site.css; home: a built page.
export const NO_LABEL_DOT = ".w11 .w11-menu-panel .w11-label::before{content:none}";
export function checkMenuLabelDot(css, home) {
  const fails = [];
  const rules = (css || "").replace(/\/\*[\s\S]*?\*\//g, "").replace(/\s+/g, " ").replace(/\s*([{}:;])\s*/g, "$1").replace(/;}/g, "}");
  if (!rules.includes(NO_LABEL_DOT)) fails.push(`site.css doesn't turn off the dot beside the Products menu label (expected ${NO_LABEL_DOT})`);
  if (home !== undefined) {
    const sheets = [...home.matchAll(/<link rel="stylesheet" href="([^"]+)">/g)].map((m) => m[1]);
    const kit = sheets.findIndex((h) => /kit\/wi11iamson\.css$/.test(h)), site = sheets.findIndex((h) => /\/site\.css$/.test(h));
    if (site < 0 || kit > site) fails.push("site.css must load after the kit's stylesheet, or the kit's label dot wins");
    const panel = home.match(/<div class="[^"]*\bw11-menu-panel\b[^"]*"[^>]*>([\s\S]*?)<\/div>\s*<\/details>/);
    if (!panel || !/<p class="w11-label">/.test(panel[1])) fails.push("the Products menu's label isn't the plain w11-label the no-dot rule targets");
  }
  return fails;
}
