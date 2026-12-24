// The product page's waitlist, in its beta section (lib/waitlist.js). Every page with the beta section must have
// exactly one waitlist button: a mailto to the site's contact address, subject "Waitlist: <product>", nothing
// else to fill in. And it never pushes: no countdowns, no "spots left" and no retired words.
import { SUBJECT_PREFIX, LABEL } from "../lib/waitlist.js";
import { PUSHY } from "../lib/pushy.js";
import { betaSection } from "./products-page.mjs";

const text = (s) => s.replace(/<[^>]+>/g, " ").replace(/&nbsp;|&#160;/g, " ").replace(/&amp;/g, "&").replace(/&#39;|&#x27;|&rsquo;|\u2019/g, "'").replace(/\s+/g, " ").trim();
const decode = (s) => s.replace(/&amp;/g, "&").replace(/&#39;/g, "'").replace(/&quot;/g, '"');
// Pressure: countdowns, fake scarcity.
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
    const panel = betaSection(html);
    if (!panel) continue;
    menus++;
    const body = panel[1];
    if (/<form\b|<input\b|<script\b/i.test(body)) fails.push(`${name}: the beta section has a form, field or script; the waitlist is one email link`);
    const links = [...body.matchAll(/<a\b[^>]*\bhref="(mailto:[^"]*)"[^>]*>([\s\S]*?)<\/a>/g)];
    if (links.length !== 1) { fails.push(`${name}: the beta section has ${links.length} email links, expected 1 waitlist button`); }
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
    // The button stands alone, and the line above it is one line (scripts/products-page.mjs pins it).
    if (/\bw11-menu-nudge\b/.test(body)) fails.push(`${name}: a second line sits under the products line; it's one line`);
    if (/\bw11-menu-alt\b|opens an email/i.test(body)) fails.push(`${name}: the "Opens an email to ..." line is back under the waitlist button; the button stands alone`);
    if (/href="\/contact\/"/.test(body)) fails.push(`${name}: the beta section still sends people to the contact page; the waitlist button replaces it`);
    const words = text(body);
    const pushy = words.match(PUSHY);
    if (pushy) fails.push(`${name}: the beta section pushes ("${pushy[0]}"); plain words, no pressure`);
    const retired = words.match(RETIRED);
    if (retired) fails.push(`${name}: the beta section uses "${retired[0]}"`);
  }
  if (!menus) fails.push("no page has the beta section");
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
