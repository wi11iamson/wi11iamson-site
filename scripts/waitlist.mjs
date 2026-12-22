// The Products menu's waitlist (lib/waitlist.js). Jordan, Dec 22: tease what's coming, "with an option to
// join a waitlist"; tone "Not pushy, but a kind of caring urgency"; contact stays an email link until hosting
// is chosen. Every page with the Products menu must have exactly one waitlist button: a mailto to the site's
// contact address, subject "Waitlist: <product>", nothing else to fill in. And the menu never pushes: no
// countdowns, no "spots left", no retired words, and no dot back beside its label (scripts/products-teaser.mjs).
import { SUBJECT_PREFIX, LABEL } from "../lib/waitlist.js";

const text = (s) => s.replace(/<[^>]+>/g, " ").replace(/&nbsp;|&#160;/g, " ").replace(/&amp;/g, "&").replace(/&#39;|&#x27;|&rsquo;|\u2019/g, "'").replace(/\s+/g, " ").trim();
const decode = (s) => s.replace(/&amp;/g, "&").replace(/&#39;/g, "'").replace(/&quot;/g, '"');
// Pressure that would read as hype rather than care: countdowns, fake scarcity, fear of missing out said out loud.
export const PUSHY = /\b(hurry|countdown|limited (?:time|beta|spots?|seats?|places?|spaces?)|(?:spots?|seats?|places?|spaces?) (?:left|remaining)|only \d+ (?:spots?|seats?|places?|spaces?|left)|first \d+ (?:teams?|people|customers|users|families|companies)|last chance|act now|don'?t miss|before it'?s too late|ends (?:soon|tonight|today)|fomo|exclusive access)\b/i;
const RETIRED = /\b(scary|calm(?:ly|ing|ness|er|est|ed|s)?)\b/i;

// Parse a mailto href into {address, subject, body, keys}; null if it isn't one.
export function parseMailto(href) {
  const m = /^mailto:([^?]*)(?:\?(.*))?$/.exec(decode(href || ""));
  if (!m) return null;
  const params = {}, keys = [];
  let plus = false;
  for (const part of (m[2] || "").split("&").filter(Boolean)) {
    const [k, v = ""] = part.split("=");
    if (/\+/.test(v)) plus = true;
    keys.push(k.toLowerCase());
    try { params[k.toLowerCase()] = decodeURIComponent(v); } catch { params[k.toLowerCase()] = null; }
  }
  return { address: decodeURIComponent(m[1]), keys, params, plus };
}

// pages: [[name, html], ...]; email: site.contactEmail; product: the waitlist's product name; llms: built llms.txt.
export function checkWaitlist(pages, { email, product, llms } = {}) {
  const fails = [];
  let menus = 0;
  for (const [name, html] of pages) {
    const panel = html.match(/<details class="[^"]*\bw11-menu\b[^"]*"[^>]*>[\s\S]*?<div class="[^"]*\bw11-menu-panel\b[^"]*"[^>]*>([\s\S]*?)<\/div>\s*<\/details>/);
    if (!panel) continue;
    menus++;
    const body = panel[1];
    if (/<form\b|<input\b|<script\b/i.test(body)) fails.push(`${name}: the Products menu has a form, field or script; the waitlist is one email link`);
    const links = [...body.matchAll(/<a\b[^>]*\bhref="(mailto:[^"]*)"[^>]*>([\s\S]*?)<\/a>/g)];
    if (links.length !== 1) { fails.push(`${name}: the Products menu has ${links.length} email links, expected 1 waitlist button`); }
    else {
      const [, href, label] = links[0];
      const tag = links[0][0];
      if (text(label) !== LABEL) fails.push(`${name}: the waitlist button says "${text(label)}", expected "${LABEL}"`);
      if (!/\bw11-waitlist\b/.test(tag)) fails.push(`${name}: the waitlist button lost its w11-waitlist class`);
      const mt = parseMailto(href);
      if (!mt) fails.push(`${name}: the waitlist link isn't a mailto`);
      else {
        if (email && mt.address !== email) fails.push(`${name}: the waitlist goes to ${mt.address}, expected ${email}`);
        if (mt.plus) fails.push(`${name}: the waitlist link encodes spaces as "+"; mail apps show them as plus signs`);
        const want = SUBJECT_PREFIX + (product || "");
        if (product && mt.params.subject !== want) fails.push(`${name}: the waitlist subject is "${mt.params.subject}", expected "${want}"`);
        if (!product && !(mt.params.subject || "").startsWith(SUBJECT_PREFIX)) fails.push(`${name}: the waitlist subject doesn't start with "${SUBJECT_PREFIX}"`);
        for (const k of mt.keys) if (!["subject", "body"].includes(k)) fails.push(`${name}: the waitlist link adds "${k}"; only a subject and a short body`);
      }
    }
    // Jordan, Dec 22: "get rid of the "opens email..." text on the bottom". The button stands alone.
    // Jordan, Dec 22: "Update the page to say: Practical tools for everyday work are on the way. Be first to try
    // them with your team." One line (scripts/products-teaser.mjs pins it), no second line under it.
    if (/\bw11-menu-nudge\b/.test(body)) fails.push(`${name}: a second line sits under the teaser; Jordan's wording is one line, the menu's teaser`);
    if (/\bw11-menu-alt\b|opens an email/i.test(body)) fails.push(`${name}: the "Opens an email to ..." line is back under the waitlist button; Jordan asked for it gone`);
    if (/href="\/contact\/"/.test(body)) fails.push(`${name}: the Products menu still sends people to the contact page; the waitlist button replaces it`);
    const words = text(body);
    const pushy = words.match(PUSHY);
    if (pushy) fails.push(`${name}: the Products menu pushes ("${pushy[0]}"); caring urgency, not hype`);
    const retired = words.match(RETIRED);
    if (retired) fails.push(`${name}: the Products menu uses "${retired[0]}"`);
  }
  if (!menus) fails.push("no page has the Products menu");
  if (llms !== undefined && product) {
    const line = llms.split("\n").find((l) => l.startsWith("To join the waitlist"));
    if (!line) fails.push("llms.txt doesn't say how to join the waitlist");
    else {
      if (email && !line.includes(email)) fails.push(`llms.txt's waitlist line doesn't give ${email}`);
      if (!line.includes(`"${SUBJECT_PREFIX}${product}"`)) fails.push(`llms.txt's waitlist line doesn't give the subject "${SUBJECT_PREFIX}${product}"`);
    }
  }
  return fails;
}
