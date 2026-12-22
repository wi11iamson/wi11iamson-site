// Checks the built site: every internal link, image and stylesheet resolves, every #anchor exists,
// and each page has a language, a title, a description and exactly one h1; the home hero is
// Jordan's pinned wording (scripts/hero-copy.mjs), and so is the Products menu line
// (scripts/products-teaser.mjs), and the menu has one waitlist email button (scripts/waitlist.mjs).
// Usage: node scripts/check-site.mjs _site   (exit 1 on any failure)
import { readFileSync, readdirSync, statSync, existsSync } from "node:fs";
import { join, dirname, resolve, relative } from "node:path";
import { checkHero } from "./hero-copy.mjs";
import { checkProductsTeaser, checkMenuLabelDot } from "./products-teaser.mjs";
import { checkWaitlist } from "./waitlist.mjs";

const root = resolve(process.argv[2] || "_site");
const prefix = (process.env.PATH_PREFIX || "/").replace(/\/?$/, "/");
const files = [];
(function walk(d) { for (const f of readdirSync(d)) { const p = join(d, f); statSync(p).isDirectory() ? walk(p) : files.push(p); } })(root);
const pages = files.filter((f) => f.endsWith(".html"));
const fails = [], warns = [];
const ids = new Map(pages.map((p) => [p, new Set([...readFileSync(p, "utf8").matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]))]));

function target(fromPage, url) {
  let [path, hash] = url.split("#");
  path = decodeURI(path.split("?")[0]);
  let file;
  if (path === "") file = fromPage;
  else if (path.startsWith("/")) {
    if (!path.startsWith(prefix)) return { missing: `outside path prefix ${prefix}` };
    file = join(root, path.slice(prefix.length));
  } else file = join(dirname(fromPage), path);
  if (existsSync(file) && statSync(file).isDirectory()) file = join(file, "index.html");
  return { file, hash };
}

for (const page of pages) {
  const html = readFileSync(page, "utf8");
  const name = relative(root, page);
  if (!/<html lang="[a-z-]+"/.test(html)) fails.push(`${name}: no lang on <html>`);
  if (!/<title>[^<]+<\/title>/.test(html)) fails.push(`${name}: no <title>`);
  if (!/<meta name="description" content="[^"]+">/.test(html)) fails.push(`${name}: no meta description`);
  const h1s = (html.match(/<h1[\s>]/g) || []).length;
  if (h1s !== 1) fails.push(`${name}: ${h1s} h1 elements, expected 1`);
  for (const m of html.matchAll(/\s(?:href|src)="([^"]+)"/g)) {
    const url = m[1];
    if (/^(https?:|mailto:|tel:|data:)/.test(url)) continue;
    const t = target(page, url);
    if (t.missing) { fails.push(`${name}: ${url} is ${t.missing}`); continue; }
    if (!existsSync(t.file)) { fails.push(`${name}: broken link ${url}`); continue; }
    if (t.hash && t.file.endsWith(".html") && !ids.get(t.file)?.has(t.hash)) fails.push(`${name}: missing anchor ${url}`);
  }
  for (const m of html.matchAll(/<img\b[^>]*>/g)) if (!/\salt="/.test(m[0])) fails.push(`${name}: image without alt`);
}

const homeFile = join(root, "index.html"), llmsFile = join(root, "llms.txt");
if (existsSync(homeFile)) fails.push(...checkHero(readFileSync(homeFile, "utf8"), existsSync(llmsFile) ? readFileSync(llmsFile, "utf8") : undefined));
else fails.push("no home page (index.html)");
fails.push(...checkProductsTeaser(pages.map((p) => [relative(root, p), readFileSync(p, "utf8")]), existsSync(llmsFile) ? readFileSync(llmsFile, "utf8") : undefined));
{ const css = join(root, "assets", "site.css"); fails.push(...checkMenuLabelDot(existsSync(css) ? readFileSync(css, "utf8") : "", existsSync(homeFile) ? readFileSync(homeFile, "utf8") : undefined)); }

const site = JSON.parse(readFileSync(new URL("../src/_data/site.json", import.meta.url)));
fails.push(...checkWaitlist(pages.map((p) => [relative(root, p), readFileSync(p, "utf8")]), { email: site.contactEmail, product: site.waitlistProduct, llms: existsSync(llmsFile) ? readFileSync(llmsFile, "utf8") : undefined }));
if (!site.contactEmailConfirmed) fails.push(`contact email ${site.contactEmail} isn't confirmed yet (src/_data/site.json): confirm it before deploying`);
if (!site.releaseLogLive && existsSync(join(root, "releases"))) fails.push("the release log page was built, but releaseLogLive is false (src/_data/site.json): it goes live only on Jordan's yes");
if (!site.launched) warns.push("site.launched is false: every page carries a noindex tag");

for (const w of warns) console.log(`warn  ${w}`);
for (const f of fails) console.log(`FAIL  ${f}`);
console.log(`${pages.length} pages checked, ${fails.length} failures, ${warns.length} warnings`);
process.exit(fails.length ? 1 : 0);
