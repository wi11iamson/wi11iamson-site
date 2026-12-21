// Each rule in scripts/check-legal.mjs, shown failing on the mistake it exists to catch,
// and the real site (form off, form in preview) shown passing.
import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { execFileSync } from "node:child_process";
import { checkBuilt } from "../scripts/check-legal.mjs";

const site = { url: "https://wi11iamson.ai", contactEmail: "hello@wi11iamson.ai", launched: false };
const footer = '<nav aria-label="Legal"><a href="/privacy/">Privacy</a><a href="/terms/">Terms</a><a href="/accessibility/">Accessibility</a></nav>';
const goodForm = `<form id="contact-form" action="mailto:hello@wi11iamson.ai?subject=One%20task" method="post" enctype="text/plain">
<label for="n">Name</label><input id="n" name="name" type="text" required>
<label><input type="radio" name="interest" value="x"> X</label>
<label for="m">Task</label><textarea id="m" name="message" required></textarea>
<p>This opens a new email in your own mail app. See the <a href="/privacy/#contact">privacy notice</a>.</p></form>
<a href="mailto:hello@wi11iamson.ai">hello@wi11iamson.ai</a>`;

function build(pages, js = {}) {
  const dir = mkdtempSync(join(tmpdir(), "legal-"));
  const all = { "index.html": "<p>Home</p>", "privacy/index.html": "<p>The form writes an email in your own mail app.</p>", ...pages };
  for (const [p, body] of Object.entries(all)) {
    mkdirSync(join(dir, p, ".."), { recursive: true });
    writeFileSync(join(dir, p), `<html lang="en"><body>${body}${p.includes("nofooter") ? "" : footer}</body></html>`);
  }
  for (const [p, body] of Object.entries(js)) { mkdirSync(join(dir, p, ".."), { recursive: true }); writeFileSync(join(dir, p), body); }
  return dir;
}
function fails(pages, opts = {}) {
  const dir = build(pages, opts.js);
  try { return checkBuilt(dir, { ...site, ...opts.site }, opts.env || {}); } finally { rmSync(dir, { recursive: true }); }
}
const has = (r, re) => r.fails.some((f) => re.test(f));

test("a good page and form pass", () => assert.deepEqual(fails({ "contact/index.html": goodForm }).fails, []));
test("footer: a page without the Legal links fails", () => assert.ok(has(fails({ "nofooter/index.html": "<p>x</p>" }), /no Legal links/)));
test("footer: a missing accessibility link fails", () => {
  const dir = build({});
  writeFileSync(join(dir, "index.html"), '<html lang="en"><nav aria-label="Legal"><a href="/privacy/">P</a><a href="/terms/">T</a></nav></html>');
  try { assert.ok(has(checkBuilt(dir, site), /missing a link to \/accessibility\//)); } finally { rmSync(dir, { recursive: true }); }
});
test("review: drafts warn before launch and fail after", () => {
  const page = { "terms/index.html": '<p data-legal-review="draft">Draft</p><mark data-confirm>To confirm</mark>' };
  const before = fails(page);
  assert.equal(before.fails.length, 0); assert.ok(before.warns.some((w) => /1 legal page/.test(w)));
  assert.ok(has(fails(page, { site: { launched: true } }), /marked draft/));
});
test("requests: a script from another site fails", () => assert.ok(has(fails({ "a/index.html": '<script src="https://www.googletagmanager.com/gtag/js"></script>' }), /from another site/)));
test("requests: a font stylesheet from another site fails", () => assert.ok(has(fails({ "a/index.html": '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=X">' }), /from another site/)));
test("requests: an outbound link is fine", () => assert.equal(fails({ "a/index.html": '<a href="https://docs.github.com/">GitHub</a>' }).fails.length, 0));
test("storage: a script that sets a cookie fails", () => assert.ok(has(fails({}, { js: { "assets/x.js": "document.cookie = 'a=1'" } }), /document\.cookie/)));
test("storage: localStorage in an inline script fails", () => assert.ok(has(fails({ "a/index.html": "<script>localStorage.setItem('a',1)</script>" }), /localStorage/)));
// Jordan (Dec 21): "we don't need formspree". A form that posts to a form service fails.
test("form: posting to a form service fails", () => assert.ok(has(fails({ "contact/index.html": goodForm.replace("mailto:hello@wi11iamson.ai?subject=One%20task", "https://formspree.io/f/abc") }), /with no form service/)));
test("form: writing to another address fails", () => assert.ok(has(fails({ "contact/index.html": goodForm.replace("mailto:hello@wi11iamson.ai?", "mailto:someone@example.com?") }), /must write an email to hello@wi11iamson.ai/)));
test("form: a script that calls a form service fails", () => assert.ok(has(fails({}, { js: { "assets/x.js": "fetch('https://formspree.io/f/abc')" } }), /refers to a form service/)));
test("form: without text/plain the no-JavaScript email is unreadable, so it fails", () => assert.ok(has(fails({ "contact/index.html": goodForm.replace(' enctype="text/plain"', "") }), /enctype="text\/plain"/)));
test("form: a field without a label fails", () => assert.ok(has(fails({ "contact/index.html": goodForm.replace('<label for="n">Name</label>', "") }), /name has no label/)));
test("form: an optional message fails", () => assert.ok(has(fails({ "contact/index.html": goodForm.replace('name="message" required', 'name="message"') }), /message field isn't required/)));
test("form: a form that doesn't say it opens the mail app fails", () => assert.ok(has(fails({ "contact/index.html": goodForm.replace("This opens a new email in your own mail app.", "Send us a note.") }), /mail app/)));
test("form: no privacy link fails", () => assert.ok(has(fails({ "contact/index.html": goodForm.replace('href="/privacy/#contact"', 'href="/about/"') }), /privacy notice/)));
test("form: no plain email link beside it fails", () => assert.ok(has(fails({ "contact/index.html": goodForm.replace(/<a href="mailto[^]*$/, "") }), /plain email link/)));
test("privacy: a notice that names a form service fails", () => assert.ok(has(fails({ "privacy/index.html": "<p>Your mail app. Messages go through Formspree.</p>" }), /names a form service/)));
test("privacy: a form the notice doesn't explain fails", () => assert.ok(has(fails({ "contact/index.html": goodForm, "privacy/index.html": "<p>We read your email.</p>" }), /doesn't explain/)));
// review finding: the requests rule read only HTML, so a web font imported in a stylesheet slipped through
test("requests: a stylesheet importing a font from another site fails", () => {
  assert.ok(has(fails({}, { js: { "assets/site.css": "@import url('https://fonts.googleapis.com/css2?family=X');" } }), /site.css: loads https:\/\/fonts.googleapis.com/));
  assert.ok(has(fails({}, { js: { "assets/a.css": "body{background:url(https://cdn.example/bg.png)}" } }), /from another site/));
  assert.equal(fails({}, { js: { "assets/b.css": "@font-face{src:url(\"fonts/x.woff2\")}" } }).fails.length, 0);
});
test("requests: a preconnect to another site fails", () => assert.ok(has(fails({ "a/index.html": '<link rel="preconnect" href="https://fonts.gstatic.com">' }), /from another site/)));
test("words: the retired word fails", () => assert.ok(has(fails({ "a/index.html": "<p>AI can feel scary</p>" }), /retired word/)));

// the real site, built from src/
test("the real site passes, and its contact form writes an email to our address", async () => {
  const out = mkdtempSync(join(tmpdir(), "site-"));
  try {
    execFileSync("npx", ["eleventy", "--quiet", `--output=${out}`], { stdio: "pipe" });
    const { readFileSync } = await import("node:fs");
    const real = JSON.parse(readFileSync(new URL("../src/_data/site.json", import.meta.url)));
    assert.deepEqual(checkBuilt(out, real).fails, []);
    const contact = readFileSync(join(out, "contact/index.html"), "utf8");
    assert.match(contact, new RegExp(`<form[^>]*action="mailto:${real.contactEmail}`));
  } finally { rmSync(out, { recursive: true }); }
});
