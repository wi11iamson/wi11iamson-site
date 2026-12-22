// Checks the built site against what the privacy notice and the footer promise.
//  footer     every page has one footer with one set of links (site and legal), and no large wordmark
//  review     pages pending legal review (front matter, internal): a warning before launch, a failure once
//             launched; the page itself never shows its review status, and notes to confirm never ship
//  dates      every date shows a real date (no "undefined")
//  requests   no page or stylesheet loads a script, stylesheet, font, image or frame from another site,
//             or opens a connection to one (preconnect, dns-prefetch)
//  storage    no script sets cookies or uses browser storage or beacons
//  form       the contact form posts only to our own receiver over https (no form service), every
//             field has a label, its choices match what the receiver accepts, the spam trap is hidden
//             from people, the privacy link and a plain email link are there, and a preview form
//             never ships in a real build and can't post even without JavaScript
//  privacy    the privacy notice says the form goes through our own service that keeps nothing, and
//             names no form service; no page or script calls one
//  llms.txt   the summary for AI agents exists, is plain text, links every public page and only
//             real ones, gives the contact address, and names nothing internal, no prices or people
//  words      no page uses the word the brand rules retire, or names the feeling (calm) instead of showing it
// Usage: node scripts/check-legal.mjs _site   (exit 1 on any failure)
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const LEGAL = ["/privacy/", "/terms/", "/accessibility/"];
const SITE_LINKS = ["/advisory/", "/workshops/", "/about/", "/contact/"];
const STORAGE = /\b(document\.cookie|localStorage|sessionStorage|indexedDB|sendBeacon)\b/;
const RETIRED = /\bscary\b/i;
// Jordan, Dec 22: "The word calm should not show up in our outward-facing material. That is very
// intentionally. Meant to be a feeling we bring, not an outward facing message". Every form, every page and llms.txt.
const FEELING = /\bcalm(?:ly|ing|ness|er|est|ed|s)?\b/i;
// form services: Jordan's word (Dec 21) was that we don't need one, so naming or calling one fails
// what llms.txt must never say: prices, people, and the names of internal work
const LLMS_BANNED = /\$\s?\d|\b(jordan|runbook|backlog|bootstrap|monorepo|pricing|price[sd]?|internal|marge|idc|optum|unitedhealth|confidential)\b/i;
const FORM_SERVICES = /\b(formspree|web3forms|usebasin|basin forms|getform|forminit|formspark|formsubmit|formkeep|netlify forms|jotform|typeform|tally\.so)\b/i;
const FORM_SERVICES_HOSTS = /(formspree\.io|web3forms\.com|usebasin\.com|getform\.io|forminit\.com|submit-form\.com|formsubmit\.co|formkeep\.com|jotform\.com|typeform\.com|tally\.so)/i;

function walk(d, out = []) {
  for (const f of readdirSync(d)) { const p = join(d, f); statSync(p).isDirectory() ? walk(p, out) : out.push(p); }
  return out;
}
const text = (html) => html.replace(/<script[\s\S]*?<\/script>/g, " ").replace(/<style[\s\S]*?<\/style>/g, " ").replace(/<[^>]+>/g, " ");
const attr = (tag, name) => (tag.match(new RegExp(`\\s${name}="([^"]*)"`)) || [])[1];

// the interest choices the receiver accepts (services/contact/server.mjs), read from its source
function receiverInterests() {
  try {
    const src = readFileSync(new URL("../services/contact/server.mjs", import.meta.url), "utf8");
    return JSON.parse((src.match(/export const INTERESTS = (\[[^\]]*\])/) || [])[1].replace(/'/g, '"'));
  } catch { return null; }
}

export function checkBuilt(root, site, env = {}, opts = {}) {
  const fails = [], warns = [];
  const files = walk(root);
  const pages = files.filter((f) => f.endsWith(".html"));
  const siteHost = new URL(site.url).host;
  const formPages = [];
  const ownHosts = new Set(site.contactEndpointHosts || []);
  const interests = env.RECEIVER_INTERESTS || receiverInterests();

  for (const file of pages) {
    const html = readFileSync(file, "utf8");
    const name = relative(root, file);
    const is404 = /404/.test(name);

    // footer: one footer, one set of links (site and legal together), and only the small inline wordmark.
    // Jordan (Dec 21): "the wi11iamson is way too big", "we shouldn't have what looks like 2 footers",
    // "it should all just be one footer".
    const footers = html.match(/<footer\b[\s\S]*?<\/footer>/g) || [];
    if (footers.length !== 1) fails.push(`${name}: ${footers.length} footers, expected 1`);
    const footer = footers[0] || "";
    const navs = footer.match(/<nav\b[\s\S]*?<\/nav>/g) || [];
    if (navs.length !== 1) fails.push(`${name}: footer has ${navs.length} sets of links, expected 1`);
    for (const p of [...SITE_LINKS, ...LEGAL]) if (!(navs[0] || "").includes(`href="${p}"`) && !(navs[0] || "").includes(`${p.slice(1)}index.html"`)) fails.push(`${name}: footer is missing a link to ${p}`);
    if (/w11-footer-mark|w11-footer-xl/.test(footer)) fails.push(`${name}: footer has the large wordmark block`);
    const marks = footer.match(/class="w11-wordmark[^"]*"/g) || [];
    if (marks.some((m) => !/w11-inline/.test(m))) fails.push(`${name}: footer wordmark isn't the small inline one`);

    // review: "Draft for legal review" may stand; open notes to ourselves may not reach the site
    // (Jordan, Dec 21: "there are some "to be confirmed" sections. Lets remove that language.")
    // the review status is internal (Jordan, Dec 21): the page never says draft
    if (/draft for legal review|pending (legal )?review|data-legal-review/i.test(text(html)) || /data-legal-review/.test(html)) fails.push(`${name}: shows its legal review status; keep that internal (LEGAL-REVIEW.md)`);
    const note = text(html).match(/\bto (be )?confirm(ed)?\b|\bTBC\b|\bTBD\b|data-confirm/i) || html.match(/data-confirm/);
    if (note) fails.push(`${name}: has a note to confirm ("${note[0]}"); take it out before it goes live`);
    // dates: a "Last updated" line must show a real date (Jordan caught "undefined" on the live pages, Dec 21)
    for (const m of html.matchAll(/<time\b[^>]*datetime="([^"]*)"[^>]*>([^<]*)<\/time>/g)) {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(m[1])) fails.push(`${name}: a <time> has datetime "${m[1]}", not YYYY-MM-DD`);
      if (!/^(January|February|March|April|May|June|July|August|September|October|November|December) \d{1,2}, \d{4}$/.test(m[2].trim())) fails.push(`${name}: a date reads "${m[2].trim()}"`);
    }
    if (/\b(undefined|NaN|\[object Object\])\b/.test(text(html))) fails.push(`${name}: shows "${text(html).match(/\b(undefined|NaN|\[object Object\])\b/)[0]}"`);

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

    // form: posts only to our own receiver (services/contact) over https, never a form service
    const forms = [...html.matchAll(/<form\b[^>]*>[\s\S]*?<\/form>/g)].map((m) => m[0]);
    // every field has a name a screen reader can say: a <label for>, a <label> around it, or aria-label(ledby)
    const labelCheck = (form) => {
      const wrappers = [...form.matchAll(/<label\b[^>]*>[\s\S]*?<\/label>/g)].map((m) => m[0]);
      for (const f of form.matchAll(/<(input|textarea|select)\b[^>]*>/g)) {
        const tag = f[0], type = attr(tag, "type") || "";
        if (["hidden", "submit", "button"].includes(type)) continue;
        const id = attr(tag, "id");
        const named = (id && form.includes(`for="${id}"`)) || wrappers.some((w) => w.includes(tag))
          || /\saria-label="[^"]+"/.test(tag) || /\saria-labelledby="[^"]+"/.test(tag);
        if (!named) fails.push(`${name}: form field ${attr(tag, "name") || tag} has no label`);
      }
    };
    for (const form of forms) {
      const open = form.match(/<form\b[^>]*>/)[0];
      const action = attr(open, "action") || "";
      // a local form (data-local) only filters what's on the page, like the release log's: it must not
      // be able to send anything, and it gets the label rule only (found when the two branches met, Dec 21)
      if (/\sdata-local\b/.test(open)) {
        if (action || /method=/i.test(open)) fails.push(`${name}: a local form has an action or method, so it can send`);
        // a <button> with no type sends the form too, and formaction or form= can point one elsewhere
        const sends = [...form.matchAll(/<button\b[^>]*>/g)].some((m) => attr(m[0], "type") !== "button")
          || /<input\b[^>]*type="(?:submit|image)"/.test(form) || /\sformaction=|\sform="/.test(form);
        if (sends) fails.push(`${name}: a local form has a send button`);
        if (/<(?:input|textarea|select)\b[^>]*\sname="/.test(form)) fails.push(`${name}: a local form has named fields, so it could send them`);
        labelCheck(form);
        continue;
      }
      formPages.push(name);
      const preview = /data-preview="true"/.test(open);
      if (preview) {
        if (env.CONTACT_FORM_PREVIEW !== "1") fails.push(`${name}: a preview form (sends nothing) is in a real build`);
        // a preview must not send even without JavaScript: no action, no post, the button off in the HTML
        if (action || /method=/i.test(open)) fails.push(`${name}: a preview form has an action or method, so it can post without JavaScript`);
        const button = (form.match(/<button\b[^>]*type="submit"[^>]*>/) || [""])[0];
        if (!/\sdisabled\b/.test(button)) fails.push(`${name}: a preview form's send button isn't disabled in the HTML`);
      } else {
        let host = "";
        try { const u = new URL(action); host = u.protocol === "https:" ? u.host : ""; } catch { /* not absolute */ }
        if (!host) fails.push(`${name}: form action ${action || "(none)"} isn't an https address`);
        else if (!ownHosts.has(host)) fails.push(`${name}: form posts to ${host}, which isn't our own receiver (contactEndpointHosts)`);
        if (!/method="post"/i.test(open)) fails.push(`${name}: form doesn't use method="post"`);
      }
      labelCheck(form);
      for (const field of ["name", "email", "message"]) {
        const tag = (form.match(new RegExp(`<(?:input|textarea)\\b[^>]*name="${field}"[^>]*>`)) || [])[0];
        if (!tag) fails.push(`${name}: form has no ${field} field`);
        else if (!/\srequired\b/.test(tag)) fails.push(`${name}: form ${field} field isn't required`);
      }
      const email = (form.match(/<input\b[^>]*name="email"[^>]*>/) || [""])[0];
      if (email && attr(email, "type") !== "email") fails.push(`${name}: form email field isn't type="email"`);
      // the receiver refuses any interest it doesn't know, so the two lists must match
      const choices = [...form.matchAll(/<input\b[^>]*name="interest"[^>]*value="([^"]*)"/g)].map((m) => m[1]);
      if (interests) for (const c of choices) if (!interests.includes(c)) fails.push(`${name}: interest "${c}" isn't one the receiver accepts (${interests.join(", ")})`);
      const trap = form.match(/<div[^>]*class="[^"]*w11-trap[^"]*"[^>]*>[\s\S]*?<\/div>/);
      const trapInput = trap && (trap[0].match(/<input\b[^>]*name="_gotcha"[^>]*>/) || [])[0];
      if (!trapInput) fails.push(`${name}: form has no hidden spam trap (_gotcha)`);
      else {
        if (!/aria-hidden="true"/.test(trap[0])) fails.push(`${name}: spam trap isn't hidden from screen readers`);
        if (!/tabindex="-1"/.test(trapInput)) fails.push(`${name}: spam trap can be reached with the keyboard`);
        if (!/autocomplete="off"/.test(trapInput)) fails.push(`${name}: spam trap can be filled by autofill`);
      }
      if (!/href="[^"]*privacy\/[^"]*"/.test(form)) fails.push(`${name}: form doesn't link to the privacy notice`);
      if (!new RegExp(`<a\\b[^>]*href="mailto:${site.contactEmail.replace(/[.]/g, "\\.")}`).test(html.replace(form, ""))) fails.push(`${name}: form page has no plain email link beside the form`);
    }

    // words
    if (RETIRED.test(text(html))) fails.push(`${name}: uses a retired word ("${text(html).match(RETIRED)[0]}")`);
    // what people read besides the body: search and link-preview descriptions, alt text, labels, titles, form hints
    const said = [text(html), ...[...html.matchAll(/<meta\b[^>]*(?:name|property)="(?:description|og:description|og:title|twitter:description)"[^>]*>/gi)].map((m) => attr(m[0], "content") || ""),
      ...[...html.matchAll(/\s(?:alt|title|aria-label|placeholder|value)="([^"]*)"/gi)].map((m) => m[1])].join(" ");
    if (FEELING.test(said)) fails.push(`${name}: names the feeling ("${said.match(FEELING)[0]}"); calm is a feeling we bring, never a word we write`);
  }

  // copy drawn by scripts (the home page's task finder): the strings in each script can't name the feeling either
  for (const file of files.filter((f) => f.endsWith(".js"))) {
    const js = readFileSync(file, "utf8").replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");
    for (const m of js.matchAll(/(["'`])((?:\\.|(?!\1)[^\\])*)\1/g)) {
      if (FEELING.test(m[2])) { fails.push(`${relative(root, file)}: a script's text names the feeling ("${m[2].match(FEELING)[0]}")`); break; }
    }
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
    if (formPages.length) {
      if (!/our own/i.test(notice) || !/keeps? nothing|stores? nothing/i.test(notice)) fails.push("privacy notice doesn't say the form goes through our own service, which keeps nothing");
      // a live form (not a preview) needs its host named in the notice
      if (env.CONTACT_FORM_PREVIEW !== "1" && !(site.contactFormHost && notice.includes(site.contactFormHost))) fails.push("privacy notice doesn't name who runs the form service (set contactFormHost in site.json)");
    } else if (/contact form|form service/i.test(notice.replace(/We don't use a form service from another company\./, ""))) {
      // the notice must match the site: no form on the page, no form in the notice
      fails.push("privacy notice describes a contact form, but the site has none");
    }
  }
  for (const file of files.filter((f) => /\.(html|js)$/.test(f))) {
    const m = readFileSync(file, "utf8").match(FORM_SERVICES_HOSTS);
    if (m) fails.push(`${relative(root, file)}: refers to a form service (${m[0]}); the site uses none`);
  }

  // llms.txt: a summary for AI agents, built from the public pages. It must stay in step with them
  // and say nothing the public site doesn't (no prices, no people's names, nothing internal).
  const llmsFile = files.find((f) => relative(root, f) === "llms.txt");
  if (!llmsFile) fails.push("no llms.txt at the site root");
  else {
    const llms = readFileSync(llmsFile, "utf8");
    if (!/^# wi11iamson\n/.test(llms)) fails.push("llms.txt doesn't start with '# wi11iamson'");
    if (!/^> \S/m.test(llms)) fails.push("llms.txt has no one-line summary (a '>' line)");
    if (/&#?\w+;|<\/?[a-z][^>]*>/i.test(llms)) fails.push("llms.txt holds HTML (an entity or a tag); it must be plain text");
    if (!llms.includes(site.contactEmail)) fails.push(`llms.txt doesn't give ${site.contactEmail}`);
    const internal = llms.match(LLMS_BANNED);
    if (internal) fails.push(`llms.txt mentions "${internal[0]}", which isn't on the public site`);
    if (FEELING.test(llms)) fails.push(`llms.txt names the feeling ("${llms.match(FEELING)[0]}"); calm is a feeling we bring, never a word we write`);
    for (const p of (opts.hiddenNames || [])) if (p && llms.toLowerCase().includes(p.toLowerCase())) fails.push(`llms.txt names "${p}", which isn't public yet`);
    const linked = new Set();
    for (const m of llms.matchAll(/\]\((https?:\/\/[^)\s]+)\)/g)) {
      const u = new URL(m[1]);
      if (u.host !== siteHost) { fails.push(`llms.txt links off the site: ${m[1]}`); continue; }
      const t = join(root, u.pathname, u.pathname.endsWith("/") ? "index.html" : "");
      if (!pages.includes(t)) fails.push(`llms.txt links to ${u.pathname}, which isn't a page`);
      linked.add(t);
    }
    for (const p of pages) {
      const rel = relative(root, p);
      if (/^404\.html$|^contact[\\/]thanks[\\/]/.test(rel)) continue;
      if (!linked.has(p)) fails.push(`llms.txt doesn't list ${rel}`);
    }
  }

  // review
  const drafts = (opts.draftPages || []).length;
  if (drafts) {
    const msg = `${drafts} legal page(s) still pending legal review (${opts.draftPages.join(", ")}); see LEGAL-REVIEW.md`;
    (site.launched ? fails : warns).push(msg);
  }
  return { fails, warns, pages: pages.length };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const root = resolve(process.argv[2] || "_site");
  const site = JSON.parse(readFileSync(new URL("../src/_data/site.json", import.meta.url)));
  // product names stay out of llms.txt until the site shows them (showProducts)
  let hiddenNames = [];
  try {
    const products = JSON.parse(readFileSync(new URL("../src/_data/products.json", import.meta.url)));
    if (!site.showProducts) hiddenNames = products.map((p) => p.name || p.title || "").filter(Boolean);
  } catch { /* no product list */ }
  // legal pages still marked review: draft in their front matter (internal; never shown on the page)
  const srcDir = new URL("../src/", import.meta.url);
  const draftPages = readdirSync(srcDir).filter((f) => f.endsWith(".njk") && /^review:\s*draft\s*$/m.test(readFileSync(new URL(f, srcDir), "utf8")));
  const { fails, warns, pages } = checkBuilt(root, site, process.env, { hiddenNames, draftPages });
  for (const w of warns) console.log(`warn  ${w}`);
  for (const f of fails) console.log(`FAIL  ${f}`);
  console.log(`legal and privacy: ${pages} pages checked, ${fails.length} failures, ${warns.length} warnings`);
  process.exit(fails.length ? 1 : 0);
}
