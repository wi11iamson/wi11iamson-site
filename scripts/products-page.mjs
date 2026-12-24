import { PUSHY } from "../lib/pushy.js";
// The products line, word for word. Pinned so a later change can't quietly bring back the old line or reword it.
// To change it, update this file, the product page, llms.txt and the release notes together.
export const LINE = "Practical tools for everyday work are on the way. Be first to try them with your team.";
export const OLD_LINE = ["Small tools for everyday work are on the way"];

// The line, the steps and the waitlist live once, in the product page's beta section, and Products
// in the header is a plain link.
export const betaSection = (html) => html.match(/<section class="[^"]*"[^>]*\bid="beta"[^>]*>([\s\S]*?)<\/section>/);
export function checkProductsLink(pages) {
  const fails = [];
  for (const [name, html] of pages) {
    const head = html.match(/<header class="w11-header">[\s\S]*?<\/header>/);
    if (!head) { fails.push(`${name}: no site header found, so its Products link can't be checked`); continue; }
    if (/w11-menu\b|<details/.test(head[0])) fails.push(`${name}: the Products menu is back in the header; it's a plain link to the product page`);
    const n = [...head[0].matchAll(/<a href="\/products\/"[^>]*>Products<\/a>/g)].length;
    if (n !== 1) fails.push(`${name}: the header has ${n} plain Products links, expected 1`);
  }
  return fails;
}

// A page's words as a person reads them. It only reads: nothing here goes back into a page.
const CODES = { "&nbsp;": " ", "&#160;": " ", "&amp;": "&", "&#39;": "'", "&#x27;": "'", "&rsquo;": "'" };
const text = (s) => s.split("<").map((part, i) => (i && part.includes(">") ? part.slice(part.indexOf(">") + 1) : part)).join("")
  .replace(/&(?:nbsp|amp|rsquo|#160|#39|#x27);/g, (code) => CODES[code]).replace(/\s+/g, " ").trim();

// pages: [[name, html], ...] for every built page; llms: the built llms.txt. Returns a list of failures.
// Every page with the beta section must show the line in it exactly once.
export function checkProductsLine(pages, llms) {
  const fails = [];
  let shown = 0;
  for (const [name, html] of pages) {
    // the section may carry more classes; a release note quoting the old line elsewhere on a page is fine
    const panel = betaSection(html);
    if (!panel) continue;
    shown++;
    for (const old of OLD_LINE) if (text(panel[1]).includes(old)) fails.push(`${name}: the beta section still says the old line "${old}"`);
    const lines = [...panel[1].matchAll(/<p class="w11-statement-body"[^>]*>([\s\S]*?)<\/p>/g)].map((m) => text(m[1]));
    if (lines.length !== 1) fails.push(`${name}: the beta section has ${lines.length} statement lines, expected 1`);
    else if (lines[0] !== LINE) fails.push(`${name}: the beta section says "${lines[0]}", expected "${LINE}"`);
  }
  if (!shown) fails.push("no page has the beta section");
  if (llms !== undefined) {
    const n = llms.split(LINE).length - 1;
    if (n !== 1) fails.push(`llms.txt has the products line ${n} times, expected 1`);
    for (const old of OLD_LINE) if (llms.includes(old)) fails.push(`llms.txt still says the old products line "${old}"`);
  }
  return fails;
}

// The Building, Beta, Open steps carry the dots, so the beta section has no dotted label above its heading.
export function checkBetaLabelDot(page) {
  const beta = betaSection(page || "");
  if (!beta) return ["no beta section to check"];
  return /class="[^"]*\bw11-label\b[^"]*"/.test(beta[1]) ? ["the beta section has a dotted label above its heading again"] : [];
}

// The headline and the two example answers, word for word. The answers are real, so they never get reworded.
export const HEADLINE = "You already have the AI. Now give it the busywork.";
export const ANSWERS = [
  "If you don't work on home fridges, tell him so right away and point him to an appliance repair shop. I don't know if you do, so that's your call.",
  "I'm sorry your fridge quit. We only work on coolers and freezers for businesses, so we can't help with one at home. I hope you get it sorted out soon.",
];
export function checkPinnedWords(page) {
  const fails = [], h1 = (page || "").match(/<h1[^>]*>([\s\S]*?)<\/h1>/), all = text(page || "");
  if (!h1 || text(h1[1]) !== HEADLINE) fails.push(`the product page's headline isn't "${HEADLINE}"`);
  for (const a of ANSWERS) if (!all.includes(a)) fails.push(`the product page changed a real answer: "${a.slice(0, 40)}..."`);
  return fails;
}

// The product page stays short, never pushes or names a price, says its example is made up, and has no empty links.
export const MOST_WORDS = 215;
export function checkPlainPage(page) {
  const fails = [], main = (page || "").match(/<main[^>]*>([\s\S]*?)<\/main>/);
  if (!main) return ["the product page has no main part"];
  const words = text(main[1].split("</").join(" </"));
  const n = words.split(" ").length;
  if (n > MOST_WORDS) fails.push(`the product page has ${n} words, over ${MOST_WORDS}; keep it short`);
  const pushy = words.match(PUSHY), price = words.match(/\$\s?\d[\d,.]*/);
  if (pushy) fails.push(`the product page pushes ("${pushy[0]}"); plain words, no pressure`);
  if (price) fails.push(`the product page names a price ("${price[0]}")`);
  if (!/made-up/.test(words)) fails.push("the product page doesn't say its example is made up");
  if (/<a [^>]*href=""/.test(page)) fails.push("the product page has a link that goes nowhere");
  return fails;
}
