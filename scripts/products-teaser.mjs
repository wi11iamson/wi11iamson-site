// The Products menu's line, in Jordan's words (Dec 22, 2026): "rework the statement in the products
// dropdown to something like: Practical tools for everyday work are on the way." Pinned so a later
// change can't quietly bring back the old line or reword his. Changing it needs his say-so: update
// this file, the header, llms.txt and the release notes together.
export const TEASER = "Practical tools for everyday work are on the way.";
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
