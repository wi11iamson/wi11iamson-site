// Checks the built site against what the privacy notice and the footer promise.
//  footer     every page has the Legal footer links (privacy, terms, accessibility)
//  review     legal drafts and "To confirm" notes: a warning before launch, a failure once launched
//  requests   no page or stylesheet loads a script, stylesheet, font, image or frame from another site,
//             or opens a connection to one (preconnect, dns-prefetch)
//  storage    no script sets cookies or uses browser storage or beacons
//  form       no form service: the contact form writes an email to our address in the visitor's mail
//             app (also without JavaScript), every field has a label, it says what it does, links the
//             privacy notice, and a plain email link sits beside it
//  privacy    the privacy notice explains the mail-app form and names no form service; no page or
//             script calls one
//  words      no page uses the word the brand rules retire
// Usage: node scripts/check-legal.mjs _site   (exit 1 on any failure)
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const LEGAL = ["/privacy/", "/terms/", "/accessibility/"];
const STORAGE = /\b(document\.cookie|localStorage|sessionStorage|indexedDB|sendBeacon)\b/;
const RETIRED = /\bscary\b/i;
// form services: Jordan's word (Dec 21) was that we don't need one, so naming or calling one fails
const FORM_SERVICES = /\b(formspree|web3forms|usebasin|basin forms|getform|forminit|formspark|formsubmit|formkeep|netlify forms|jotform|typeform|tally\.so)\b/i;
const FORM_SERVICES_HOSTS = /(formspree\.io|web3forms\.com|usebasin\.com|getform\.io|forminit\.com|submit-form\.com|formsubmit\.co|formkeep\.com|jotform\.com|typeform\.com|tally\.so)/i;

function walk(d, out = []) {
  for (const f of readdirSync(d)) { const p = join(d, f); statSync(p).isDirectory() ? walk(p, out) : out.push(p); }
  return out;
}
const text = (html) => html.replace(/<script[\s\S]*?<\/script>/g, " ").replace(/<style[\s\S]*?<\/style>/g, " ").replace(/<[^>]+>/g, " ");
const attr = (tag, name) => (tag.match(new RegExp(`\\s${name}="([^"]*)"`)) || [])[1];

export function checkBuilt(root, site, env = {}) {
  const fails = [], warns = [];
  const files = walk(root);
  const pages = files.filter((f) => f.endsWith(".html"));
  const siteHost = new URL(site.url).host;
  const formPages = [];
  let drafts = 0, confirms = 0;

  for (const file of pages) {
    const html = readFileSync(file, "utf8");
    const name = relative(root, file);
    const is404 = /404/.test(name);

    // footer
    const legalNav = (html.match(/<nav[^>]*aria-label="Legal"[^>]*>([\s\S]*?)<\/nav>/) || [])[1];
    if (!legalNav) fails.push(`${name}: footer has no Legal links`);
    else for (const p of LEGAL) if (!legalNav.includes(`href="${p}"`) && !legalNav.includes(`${p.slice(1)}index.html"`)) fails.push(`${name}: footer is missing a link to ${p}`);

    // review
    if (/data-legal-review="draft"/.test(html)) drafts++;
    confirms += (html.match(/data-confirm/g) || []).length;

    // requests: anything the browser fetches by itself
    for (const m of html.matchAll(/<(script|link|img|iframe|source|video|audio|embed|object)\b[^>]*>/g)) {
      const tag = m[0];
      if (m[1] === "link" && !/rel="(stylesheet|preload|icon|apple-touch-icon|modulepreload|manifest|preconnect|dns-prefetch|prefetch|prerender)"/.test(tag)) continue;
      const url = attr(tag, "src") || attr(tag, "href") || attr(tag, "data") || "";
      if (/^(https?:)?\/\//.test(url)) {
        const host = new URL(url, site.url).host;
        if (host !== siteHost) fails.push(`${name}: loads ${url} from another site`);
      }
    }
    for (const m of html.matchAll(/url\((['"]?)(https?:)?\/\/[^)]+\)/g)) fails.push(`${name}: inline style loads ${m[0]}`);
    for (const m of html.matchAll(/<script\b(?![^>]*\ssrc=)[^>]*>([\s\S]*?)<\/script>/g)) if (STORAGE.test(m[1])) fails.push(`${name}: inline script uses ${m[1].match(STORAGE)[0]}`);

    // form: no form service; the form writes an email to our own address in the visitor's mail app
    const forms = [...html.matchAll(/<form\b[^>]*>[\s\S]*?<\/form>/g)].map((m) => m[0]);
    for (const form of forms) {
      formPages.push(name);
      const open = form.match(/<form\b[^>]*>/)[0];
      const action = (attr(open, "action") || "").replace(/&amp;/g, "&");
      const to = action.startsWith("mailto:") ? decodeURIComponent(action.slice(7).split("?")[0]) : "";
      if (to !== site.contactEmail) fails.push(`${name}: form sends to ${action || "(no action)"}; it must write an email to ${site.contactEmail}, with no form service`);
      if (!/method="post"/i.test(open) || !/enctype="text\/plain"/i.test(open)) fails.push(`${name}: form needs method="post" and enctype="text/plain" so it still writes a readable email without JavaScript`);
      for (const f of form.matchAll(/<(input|textarea|select)\b[^>]*>/g)) {
        const tag = f[0], type = attr(tag, "type") || "";
        if (["hidden", "submit", "button"].includes(type)) continue;
        const id = attr(tag, "id");
        const wrapped = type === "radio" || type === "checkbox";
        if (!wrapped && !(id && form.includes(`for="${id}"`))) fails.push(`${name}: form field ${attr(tag, "name") || tag} has no label`);
      }
      const message = (form.match(/<textarea\b[^>]*name="message"[^>]*>/) || [])[0];
      if (!message) fails.push(`${name}: form has no message field`);
      else if (!/\srequired\b/.test(message)) fails.push(`${name}: form message field isn't required`);
      if (/type="password"|name="(card|cc|ssn)/i.test(form)) fails.push(`${name}: form asks for a secret`);
      if (!/href="[^"]*privacy\/[^"]*"/.test(form)) fails.push(`${name}: form doesn't link to the privacy notice`);
      if (!/mail app/i.test(text(form))) fails.push(`${name}: form doesn't say it opens the visitor's mail app`);
      if (!new RegExp(`<a\\b[^>]*href="mailto:${site.contactEmail.replace(/[.]/g, "\\.")}`).test(html.replace(form, ""))) fails.push(`${name}: form page has no plain email link beside the form`);
    }

    // words
    if (RETIRED.test(text(html))) fails.push(`${name}: uses a retired word ("${text(html).match(RETIRED)[0]}")`);
  }

  // requests from stylesheets: an @import or url() to another site is how web fonts leak
  for (const file of files.filter((f) => f.endsWith(".css"))) {
    const css = readFileSync(file, "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
    for (const m of css.matchAll(/(?:@import\s+(?:url\()?|url\()\s*['"]?((?:https?:)?\/\/[^'")\s]+)/g)) {
      const host = new URL(m[1], site.url).host;
      if (host !== siteHost) fails.push(`${relative(root, file)}: loads ${m[1]} from another site`);
    }
  }

  // storage in scripts
  for (const file of files.filter((f) => f.endsWith(".js"))) {
    const js = readFileSync(file, "utf8").replace(/^\s*\/\/.*$/gm, "");
    if (STORAGE.test(js)) fails.push(`${relative(root, file)}: uses ${js.match(STORAGE)[0]}`);
  }

  // the privacy notice matches the form: it explains the mail-app form and names no form service
  const privacyFile = pages.find((p) => /privacy[\\/]index\.html$/.test(p));
  if (!privacyFile) fails.push("no privacy notice at /privacy/");
  else {
    const notice = text(readFileSync(privacyFile, "utf8"));
    const service = notice.match(FORM_SERVICES);
    if (service) fails.push(`privacy notice names a form service (${service[0]}), but the site uses none`);
    if (formPages.length && !/mail app/i.test(notice)) fails.push("privacy notice doesn't explain that the form writes an email in the visitor's mail app");
  }
  for (const file of files.filter((f) => /\.(html|js)$/.test(f))) {
    const m = readFileSync(file, "utf8").match(FORM_SERVICES_HOSTS);
    if (m) fails.push(`${relative(root, file)}: refers to a form service (${m[0]}); the site uses none`);
  }

  // review
  if (drafts || confirms) {
    const msg = `${drafts} legal page(s) marked draft, ${confirms} "To confirm" note(s): have them reviewed before launch`;
    (site.launched ? fails : warns).push(msg);
  }
  return { fails, warns, pages: pages.length };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const root = resolve(process.argv[2] || "_site");
  const site = JSON.parse(readFileSync(new URL("../src/_data/site.json", import.meta.url)));
  const { fails, warns, pages } = checkBuilt(root, site, process.env);
  for (const w of warns) console.log(`warn  ${w}`);
  for (const f of fails) console.log(`FAIL  ${f}`);
  console.log(`legal and privacy: ${pages} pages checked, ${fails.length} failures, ${warns.length} warnings`);
  process.exit(fails.length ? 1 : 0);
}
