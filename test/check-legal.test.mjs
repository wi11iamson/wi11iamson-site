// Each rule in scripts/check-legal.mjs, shown failing on the mistake it exists to catch,
// and the real site (form off, form in preview) shown passing.
import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { execFileSync } from "node:child_process";
import { checkBuilt } from "../scripts/check-legal.mjs";

const site = { url: "https://wi11iamson.ai", contactEmail: "hello@wi11iamson.ai", launched: false,
  contactForm: { provider: "Formspree", endpoint: "https://formspree.io/f/abc", allowedHosts: ["formspree.io"] } };
const footer = '<nav aria-label="Legal"><a href="/privacy/">Privacy</a><a href="/terms/">Terms</a><a href="/accessibility/">Accessibility</a></nav>';
const goodForm = `<form id="contact-form" action="https://formspree.io/f/abc" method="post">
<label for="n">Name</label><input id="n" name="name" type="text" required>
<label for="e">Email</label><input id="e" name="email" type="email" required>
<label><input type="radio" name="interest" value="x"> X</label>
<label for="m">Task</label><textarea id="m" name="message" required></textarea>
<div class="w11-trap" aria-hidden="true"><label for="g">Leave</label><input id="g" name="_gotcha" type="text" tabindex="-1" autocomplete="off"></div>
<input type="hidden" name="_subject" value="x"><p>See the <a href="/privacy/#contact">privacy notice</a>.</p></form>
<a href="mailto:hello@wi11iamson.ai">hello@wi11iamson.ai</a>`;

function build(pages, js = {}) {
  const dir = mkdtempSync(join(tmpdir(), "legal-"));
  const all = { "index.html": "<p>Home</p>", "privacy/index.html": "<p>Our form provider, Formspree.</p>", ...pages };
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
test("form: posting to a host that isn't allowed fails", () => assert.ok(has(fails({ "contact/index.html": goodForm.replace("formspree.io/f/abc", "evil.example/f") }), /isn't in contactForm.allowedHosts/)));
test("form: a plain http action fails", () => assert.ok(has(fails({ "contact/index.html": goodForm.replace("https://formspree", "http://formspree") }), /isn't an https address/)));
test("form: a field without a label fails", () => assert.ok(has(fails({ "contact/index.html": goodForm.replace('<label for="n">Name</label>', "") }), /name has no label/)));
test("form: an email field that isn't type=email fails", () => assert.ok(has(fails({ "contact/index.html": goodForm.replace('type="email"', 'type="text"') }), /isn't type="email"/)));
test("form: an optional message fails", () => assert.ok(has(fails({ "contact/index.html": goodForm.replace("<textarea id=\"m\" name=\"message\" required>", '<textarea id="m" name="message">') }), /message field isn't required/)));
test("form: a spam trap people can tab to fails", () => assert.ok(has(fails({ "contact/index.html": goodForm.replace(' tabindex="-1"', "") }), /reached with the keyboard/)));
test("form: a spam trap screen readers announce fails", () => assert.ok(has(fails({ "contact/index.html": goodForm.replace(' aria-hidden="true"', "") }), /hidden from screen readers/)));
test("form: no privacy link fails", () => assert.ok(has(fails({ "contact/index.html": goodForm.replace('href="/privacy/#contact"', 'href="/about/"') }), /privacy notice/)));
test("form: no email fallback fails", () => assert.ok(has(fails({ "contact/index.html": goodForm.replace(/<a href="mailto[^]*$/, "") }), /email fallback/)));
const previewForm = goodForm.replace('action="https://formspree.io/f/abc" method="post"', 'data-preview="true"').replace("</form>", '<button type="submit" disabled>Send</button></form>');
test("form: a preview form in a real build fails, and passes in a preview build", () => {
  const page = { "contact/index.html": previewForm };
  assert.ok(has(fails(page), /preview form \(sends nothing\)/));
  assert.deepEqual(fails(page, { env: { CONTACT_FORM_PREVIEW: "1" } }).fails, []);
});
// review finding: a preview form with method="post" sent name and email to the preview host without JavaScript
test("form: a preview form that can post without JavaScript fails", () => {
  const env = { CONTACT_FORM_PREVIEW: "1" };
  assert.ok(has(fails({ "contact/index.html": previewForm.replace('data-preview="true"', 'action="#preview" method="post" data-preview="true"') }, { env }), /can post without JavaScript/));
  assert.ok(has(fails({ "contact/index.html": previewForm.replace(" disabled>", ">") }, { env }), /button isn't disabled/));
});
// review finding: the requests rule read only HTML, so a web font imported in a stylesheet slipped through
test("requests: a stylesheet importing a font from another site fails", () => {
  assert.ok(has(fails({}, { js: { "assets/site.css": "@import url('https://fonts.googleapis.com/css2?family=X');" } }), /site.css: loads https:\/\/fonts.googleapis.com/));
  assert.ok(has(fails({}, { js: { "assets/a.css": "body{background:url(https://cdn.example/bg.png)}" } }), /from another site/));
  assert.equal(fails({}, { js: { "assets/b.css": "@font-face{src:url(\"fonts/x.woff2\")}" } }).fails.length, 0);
});
test("requests: a preconnect to another site fails", () => assert.ok(has(fails({ "a/index.html": '<link rel="preconnect" href="https://fonts.gstatic.com">' }), /from another site/)));
test("privacy: form on but provider not named fails", () => {
  assert.ok(has(fails({ "contact/index.html": goodForm, "privacy/index.html": "<p>Nothing</p>" }), /doesn't name the form provider/));
});
test("privacy: endpoint set but no form on the contact page fails", () => assert.ok(has(fails({ "contact/index.html": "<p>email only</p>" }), /has no form/)));
test("words: the retired word fails", () => assert.ok(has(fails({ "a/index.html": "<p>AI can feel scary</p>" }), /retired word/)));

// the real site, built from src/
for (const [label, env] of [["form off", {}], ["form in preview", { CONTACT_FORM_PREVIEW: "1" }]]) {
  test(`the real site passes with the ${label}`, async () => {
    const out = mkdtempSync(join(tmpdir(), "site-"));
    try {
      execFileSync("npx", ["eleventy", "--quiet", `--output=${out}`], { env: { ...process.env, ...env }, stdio: "pipe" });
      const { readFileSync } = await import("node:fs");
      const real = JSON.parse(readFileSync(new URL("../src/_data/site.json", import.meta.url)));
      const r = checkBuilt(out, real, env);
      assert.deepEqual(r.fails, []);
      const contact = readFileSync(join(out, "contact/index.html"), "utf8");
      assert.equal(/<form\b/.test(contact), label !== "form off", "form shows only when on");
      if (label !== "form off") assert.ok(!/<form[^>]*(action|method)=/.test(contact), "the preview form has no action or method");
    } finally { rmSync(out, { recursive: true }); }
  });
}
