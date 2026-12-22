// Each rule in scripts/check-legal.mjs, shown failing on the mistake it exists to catch,
// and the real site (form off, form in preview) shown passing.
import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { execFileSync } from "node:child_process";
import { checkBuilt } from "../scripts/check-legal.mjs";

const site = { url: "https://wi11iamson.ai", contactEmail: "hello@wi11iamson.ai", launched: false, contactEndpointHosts: ["forms.wi11iamson.ai"], contactFormHost: "Example Cloud" };
const links = '<a href="/advisory/">A</a><a href="/workshops/">W</a><a href="/about/">Ab</a><a href="/contact/">C</a><a href="/privacy/">Privacy</a><a href="/terms/">Terms</a><a href="/accessibility/">Accessibility</a>';
const footer = `<footer><p>© 2026 <span class="w11-wordmark w11-inline">wi11iamson</span></p><nav aria-label="Footer">${links}</nav></footer>`;
const goodForm = `<form id="contact-form" action="https://forms.wi11iamson.ai/contact" method="post">
<label for="n">Name</label><input id="n" name="name" type="text" required>
<label for="e">Email</label><input id="e" name="email" type="email" required>
<label><input type="radio" name="interest" value="Products"> Products</label>
<label for="m">Task</label><textarea id="m" name="message" required></textarea>
<div class="w11-trap" aria-hidden="true"><label for="g">Leave</label><input id="g" name="_gotcha" type="text" tabindex="-1" autocomplete="off"></div>
<p>See the <a href="/privacy/#contact">privacy notice</a>.</p><button type="submit">Send</button></form>
<a href="mailto:hello@wi11iamson.ai">hello@wi11iamson.ai</a>`;

function build(pages, js) {
  js = js || {};
  const dir = mkdtempSync(join(tmpdir(), "legal-"));
  const hasForm = Object.values(pages).some((b) => /<form\b(?![^>]*data-local)/.test(b));
  const privacy = hasForm ? "<p>The form goes to our own small service, which emails it to us and keeps nothing. Example Cloud runs our form service.</p>" : "<p>When you email us, we receive your email.</p>";
  const all = { "index.html": "<p>Home</p>", "privacy/index.html": privacy, ...pages };
  const listed = Object.keys(all).filter((p) => p.endsWith(".html") && !/^404|thanks/.test(p)).map((p) => `- [x](https://wi11iamson.ai/${p.replace(/index\.html$/, "")})`).join("\n");
  const llms = js && "llms.txt" in js ? js["llms.txt"] : `# wi11iamson\n\n> Summary.\n\nEmail hello@wi11iamson.ai.\n\n${listed}\n`;
  for (const [p, body] of Object.entries(all)) {
    mkdirSync(join(dir, p, ".."), { recursive: true });
    writeFileSync(join(dir, p), `<html lang="en"><body>${body}${p.includes("nofooter") ? "" : footer}</body></html>`);
  }
  writeFileSync(join(dir, "llms.txt"), llms);
  for (const [p, body] of Object.entries(js)) { if (p === "llms.txt") continue; mkdirSync(join(dir, p, ".."), { recursive: true }); writeFileSync(join(dir, p), body); }
  return dir;
}
function fails(pages, opts = {}) {
  const dir = build(pages, opts.js);
  try { return checkBuilt(dir, { ...site, ...opts.site }, opts.env || {}, opts.check || {}); } finally { rmSync(dir, { recursive: true }); }
}
const has = (r, re) => r.fails.some((f) => re.test(f));

test("a good page and form pass", () => assert.deepEqual(fails({ "contact/index.html": goodForm }).fails, []));
test("footer: a page without a footer fails", () => assert.ok(has(fails({ "nofooter/index.html": "<p>x</p>" }), /0 footers/)));
test("footer: a missing accessibility link fails", () => {
  const dir = build({});
  writeFileSync(join(dir, "index.html"), `<html lang="en">${footer.replace('<a href="/accessibility/">Accessibility</a>', "")}</html>`);
  try { assert.ok(has(checkBuilt(dir, site), /missing a link to \/accessibility\//)); } finally { rmSync(dir, { recursive: true }); }
});
// Jordan (Dec 21): "we shouldn't have what looks like 2 footers" and "the wi11iamson is way too big"
const withFooter = (f) => { const dir = build({}); writeFileSync(join(dir, "index.html"), `<html lang="en">${f}</html>`); try { return checkBuilt(dir, site); } finally { rmSync(dir, { recursive: true }); } };
test("footer: two sets of links fail", () => assert.ok(has(withFooter(footer.replace("</footer>", '<nav aria-label="Legal"><a href="/privacy/">P</a></nav></footer>')), /2 sets of links/)));
test("footer: the large wordmark block fails", () => assert.ok(has(withFooter(footer.replace("<footer>", '<footer><a class="w11-footer-mark"><span class="w11-wordmark">wi11iamson</span></a>')), /large wordmark/)));
test("footer: a wordmark that isn't the small inline one fails", () => assert.ok(has(withFooter(footer.replace("w11-wordmark w11-inline", "w11-wordmark")), /isn't the small inline one/)));
test("footer: two footers fail", () => assert.ok(has(withFooter(footer + footer), /2 footers/)));
test("review: pages pending review warn before launch and fail after", () => {
  const before = fails({}, { check: { draftPages: ["terms.njk"] } });
  assert.equal(before.fails.length, 0); assert.ok(before.warns.some((w) => /pending legal review/.test(w)));
  assert.ok(has(fails({}, { site: { launched: true }, check: { draftPages: ["terms.njk"] } }), /pending legal review/));
});
// Jordan (Dec 21): "remove the public "draft for legal review" label and make an internal note"
test("review: a page that shows its review status fails", () => {
  assert.ok(has(fails({ "terms/index.html": "<p>Draft for legal review</p>" }), /keep that internal/));
  assert.ok(has(fails({ "terms/index.html": '<span data-legal-review="draft" hidden></span>' }), /keep that internal/));
});
// Jordan (Dec 21): "there are some "to be confirmed" sections. Lets remove that language."
test("review: a note to confirm fails, even before launch", () => {
  assert.ok(has(fails({ "terms/index.html": "<p>To confirm: the courts.</p>" }), /note to confirm/));
  assert.ok(has(fails({ "terms/index.html": "<p>Courts TBD.</p>" }), /note to confirm/));
  assert.ok(has(fails({ "terms/index.html": '<mark data-confirm>x</mark>' }), /note to confirm/));
});
// Jordan (Dec 21): "all the pages have a last updated date of undefined"
test("dates: an undefined date fails", () => {
  assert.ok(has(fails({ "terms/index.html": '<p>Last updated <time datetime="Mon Dec 21 2026 00:00:00 GMT+0000">undefined undefined, NaN</time></p>' }), /datetime "Mon Dec/));
  assert.ok(has(fails({ "terms/index.html": '<p>Last updated <time datetime="2026-12-21">undefined undefined, NaN</time></p>' }), /a date reads "undefined/));
  assert.ok(has(fails({ "terms/index.html": "<p>Updated undefined</p>" }), /shows "undefined"/));
  assert.equal(fails({ "terms/index.html": '<p>Last updated <time datetime="2026-12-21">December 21, 2026</time></p>' }).fails.length, 0);
});
test("requests: a script from another site fails", () => assert.ok(has(fails({ "a/index.html": '<script src="https://www.googletagmanager.com/gtag/js"></script>' }), /from another site/)));
test("requests: a font stylesheet from another site fails", () => assert.ok(has(fails({ "a/index.html": '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=X">' }), /from another site/)));
test("requests: an outbound link is fine", () => assert.equal(fails({ "a/index.html": '<a href="https://docs.github.com/">GitHub</a>' }).fails.length, 0));
test("storage: a script that sets a cookie fails", () => assert.ok(has(fails({}, { js: { "assets/x.js": "document.cookie = 'a=1'" } }), /document\.cookie/)));
test("storage: localStorage in an inline script fails", () => assert.ok(has(fails({ "a/index.html": "<script>localStorage.setItem('a',1)</script>" }), /localStorage/)));
// Jordan (Dec 21): "we don't need formspree". A form that posts to a form service fails.
test("form: posting to a form service fails", () => assert.ok(has(fails({ "contact/index.html": goodForm.replace("forms.wi11iamson.ai/contact", "formspree.io/f/abc") }), /isn't our own receiver/)));
test("form: a script that calls a form service fails", () => assert.ok(has(fails({}, { js: { "assets/x.js": "fetch('https://formspree.io/f/abc')" } }), /refers to a form service/)));
test("form: a plain http action fails", () => assert.ok(has(fails({ "contact/index.html": goodForm.replace("https://forms", "http://forms") }), /isn't an https address/)));
test("form: a field without a label fails", () => assert.ok(has(fails({ "contact/index.html": goodForm.replace('<label for="n">Name</label>', "") }), /name has no label/)));
test("form: an email field that isn't type=email fails", () => assert.ok(has(fails({ "contact/index.html": goodForm.replace('type="email"', 'type="text"') }), /isn't type="email"/)));
test("form: an optional message fails", () => assert.ok(has(fails({ "contact/index.html": goodForm.replace('name="message" required', 'name="message"') }), /message field isn't required/)));
// Jordan (Dec 21): "turn it from "products beta" to "products"". A choice the receiver doesn't know fails.
test("form: an interest the receiver doesn't accept fails", () => assert.ok(has(fails({ "contact/index.html": goodForm.replace('value="Products"', 'value="Products beta"') }), /"Products beta" isn't one the receiver accepts/)));
test("form: a spam trap people can tab to fails", () => assert.ok(has(fails({ "contact/index.html": goodForm.replace(' tabindex="-1"', "") }), /reached with the keyboard/)));
test("form: a spam trap screen readers announce fails", () => assert.ok(has(fails({ "contact/index.html": goodForm.replace(' aria-hidden="true"', "") }), /hidden from screen readers/)));
test("form: no privacy link fails", () => assert.ok(has(fails({ "contact/index.html": goodForm.replace('href="/privacy/#contact"', 'href="/about/"') }), /privacy notice/)));
test("form: no plain email link beside it fails", () => assert.ok(has(fails({ "contact/index.html": goodForm.replace(/<a href="mailto[^]*$/, "") }), /plain email link/)));
const previewForm = goodForm.replace('action="https://forms.wi11iamson.ai/contact" method="post"', 'data-preview="true"').replace('<button type="submit">', '<button type="submit" disabled>');
test("form: a preview form in a real build fails, and passes in a preview build", () => {
  assert.ok(has(fails({ "contact/index.html": previewForm }), /preview form \(sends nothing\)/));
  assert.deepEqual(fails({ "contact/index.html": previewForm }, { env: { CONTACT_FORM_PREVIEW: "1" } }).fails, []);
});
// review finding: a preview form with method="post" could send name and email without JavaScript
test("form: a preview form that can post without JavaScript fails", () => {
  const env = { CONTACT_FORM_PREVIEW: "1" };
  assert.ok(has(fails({ "contact/index.html": previewForm.replace('data-preview="true"', 'action="#preview" method="post" data-preview="true"') }, { env }), /can post without JavaScript/));
  assert.ok(has(fails({ "contact/index.html": previewForm.replace(" disabled>", ">") }, { env }), /button isn't disabled/));
});
test("privacy: a notice that names a form service fails", () => assert.ok(has(fails({ "privacy/index.html": "<p>Our own service keeps nothing. Messages go through Formspree.</p>" }), /names a form service/)));
test("privacy: a notice that doesn't say the form keeps nothing fails", () => assert.ok(has(fails({ "contact/index.html": goodForm, "privacy/index.html": "<p>We read your email.</p>" }), /keeps nothing/)));
// Dec 21: the form was put on hold until hosting exists; the notice must then not describe one
test("privacy: a notice describing a contact form the site doesn't have fails", () => assert.ok(has(fails({ "privacy/index.html": "<p>If you use the contact form, our own service keeps nothing.</p>" }), /describes a contact form, but the site has none/)));
test("privacy: email-only notice passes when there's no form", () => assert.deepEqual(fails({ "privacy/index.html": "<p>When you email us we receive it. We don't use a form service from another company.</p>" }).fails, []));
// review finding: the requests rule read only HTML, so a web font imported in a stylesheet slipped through
test("requests: a stylesheet importing a font from another site fails", () => {
  assert.ok(has(fails({}, { js: { "assets/site.css": "@import url('https://fonts.googleapis.com/css2?family=X');" } }), /site.css: loads https:\/\/fonts.googleapis.com/));
  assert.ok(has(fails({}, { js: { "assets/a.css": "body{background:url(https://cdn.example/bg.png)}" } }), /from another site/));
  assert.equal(fails({}, { js: { "assets/b.css": "@font-face{src:url(\"fonts/x.woff2\")}" } }).fails.length, 0);
});
test("requests: a preconnect to another site fails", () => assert.ok(has(fails({ "a/index.html": '<link rel="preconnect" href="https://fonts.gstatic.com">' }), /from another site/)));
test("words: the retired word fails", () => assert.ok(has(fails({ "a/index.html": "<p>AI can feel scary</p>" }), /retired word/)));
// Jordan, Dec 22: "The word calm should not show up in our outward-facing material". The live workshops line, then every form.
test("words: the old workshops line fails", () => assert.ok(has(fails({ "workshops/index.html": "<p>Calm, useful and a little fun.</p>" }), /names the feeling \("Calm"\)/)));
test("words: every form of calm fails", () => {
  for (const w of ["calmly", "calming", "calmer", "calmest", "calmness"]) assert.ok(has(fails({ "a/index.html": `<p>We help ${w}.</p>` }), /names the feeling/), w);
});
// review finding: descriptions, alt text and script-drawn copy are read too
test("words: a meta description or alt text naming the feeling fails", () => {
  assert.ok(has(fails({ "a/index.html": '<meta name="description" content="A calm start with AI."><p>Hi</p>' }), /names the feeling/));
  assert.ok(has(fails({ "a/index.html": '<meta property="og:description" content="Calmly start."><p>Hi</p>' }), /names the feeling/));
  assert.ok(has(fails({ "a/index.html": '<img src="x.png" alt="A calm office"><p>Hi</p>' }), /names the feeling/));
});
test("words: a script's text naming the feeling fails", () => assert.ok(has(fails({}, { js: { "assets/finder.js": "const tasks = ['Keep the books calm'];" } }), /script's text names the feeling/)));
test("words: a script variable called calm passes", () => assert.equal(fails({}, { js: { "assets/a.js": "const calm = 1; // calm\nlet x = 'plain words';" } }).fails.filter((f) => /feeling/.test(f)).length, 0));
test("words: calm in a class name or script passes", () => assert.equal(fails({ "a/index.html": '<p class="calm-band">Plain words, real work and a little fun.</p><script>const calm = 1;</script>' }).fails.filter((f) => /feeling/.test(f)).length, 0));

// A local form only filters the page (the release log's controls). Found when the release log branch
// met the contact form branch (Dec 21): the checks read every form as a contact form.
const localForm = `<form class="w11-rl-controls" data-local aria-label="Filter"><label><span>Version</span><select data-v><option>All</option></select></label>
<input type="search" aria-label="Search the notes"><button type="button">All</button></form>`;
test("local form: a filter form that sends nothing passes", () => assert.deepEqual(fails({ "releases/index.html": localForm }).fails, []));
test("local form: one with an action fails", () => assert.ok(has(fails({ "releases/index.html": localForm.replace("data-local", 'data-local action="https://example.com/"') }), /local form has an action/)));
test("local form: one with a send button fails", () => assert.ok(has(fails({ "releases/index.html": localForm.replace('type="button"', 'type="submit"') }), /local form has a send button/)));
test("local form: a button with no type fails, since it sends the form", () => assert.ok(has(fails({ "releases/index.html": localForm.replace(' type="button"', "") }), /local form has a send button/)));
test("local form: a formaction fails", () => assert.ok(has(fails({ "releases/index.html": localForm.replace('type="button"', 'type="button" formaction="https://example.com/"') }), /local form has a send button/)));
test("local form: one with named fields fails", () => assert.ok(has(fails({ "releases/index.html": localForm.replace("data-v", 'name="email"') }), /local form has named fields/)));
test("labels: a field with no label fails, even in a local form", () => assert.ok(has(fails({ "releases/index.html": localForm.replace(' aria-label="Search the notes"', "") }), /has no label/)));

// the real site, built from src/
for (const [label, env] of [["form off", {}], ["form in preview", { CONTACT_FORM_PREVIEW: "1" }], ["release log in preview", { RELEASE_LOG_PREVIEW: "1" }]]) {
  test(`the real site passes with the ${label}`, async () => {
    const out = mkdtempSync(join(tmpdir(), "site-"));
    try {
      execFileSync("npx", ["eleventy", "--quiet", `--output=${out}`], { env: { ...process.env, ...env }, stdio: "pipe" });
      const { readFileSync } = await import("node:fs");
      const real = JSON.parse(readFileSync(new URL("../src/_data/site.json", import.meta.url)));
      assert.deepEqual(checkBuilt(out, real, env).fails, []);
      const contact = readFileSync(join(out, "contact/index.html"), "utf8");
      assert.equal(/<form\b/.test(contact), label === "form in preview", "form shows only when on");
      assert.ok(!/Products beta/.test(contact), "the choice reads Products");
      const llms = readFileSync(join(out, "llms.txt"), "utf8");
      assert.equal(/\/releases\//.test(llms), label === "release log in preview", "llms.txt lists the release log only once it has a page");
    } finally { rmSync(out, { recursive: true }); }
  });
}

// Jordan (Dec 21): add llms.txt. These keep it plain, in step with the pages and public-only.
const llmsWith = (text) => fails({}, { js: { "llms.txt": text } });
const okLlms = "# wi11iamson\n\n> Summary.\n\nEmail hello@wi11iamson.ai.\n\n- [P](https://wi11iamson.ai/privacy/)\n- [H](https://wi11iamson.ai/)\n";
test("llms.txt: a good one passes", () => assert.deepEqual(llmsWith(okLlms).fails, []));
test("llms.txt: missing fails", () => {
  const dir = build({}); rmSync(join(dir, "llms.txt"));
  try { assert.ok(has(checkBuilt(dir, site), /no llms.txt/)); } finally { rmSync(dir, { recursive: true }); }
});
test("llms.txt: HTML escaping in plain text fails (the first build had &#39;)", () => assert.ok(has(llmsWith(okLlms.replace("Summary.", "Doesn&#39;t.")), /holds HTML/)));
test("llms.txt: a price fails", () => assert.ok(has(llmsWith(okLlms + "Workshops from $3,500.\n"), /mentions "\$3"/)));
test("llms.txt: internal work fails", () => assert.ok(has(llmsWith(okLlms + "See our runbook.\n"), /mentions "runbook"/)));
test("llms.txt: a person's name fails", () => assert.ok(has(llmsWith(okLlms + "Run by Jordan.\n"), /mentions "Jordan"/)));
test("llms.txt: a product name that isn't public yet fails", () => assert.ok(has(fails({}, { js: { "llms.txt": okLlms + "Try Widget.\n" }, check: { hiddenNames: ["Widget"] } }), /isn't public yet/)));
test("llms.txt: a link to a page that doesn't exist fails", () => assert.ok(has(llmsWith(okLlms + "- [X](https://wi11iamson.ai/pricing-sheet/)\n"), /isn't a page/)));
test("llms.txt: a link off the site fails", () => assert.ok(has(llmsWith(okLlms + "- [X](https://example.com/)\n"), /links off the site/)));
test("llms.txt: a public page it doesn't list fails", () => assert.ok(has(llmsWith(okLlms.replace("- [P](https://wi11iamson.ai/privacy/)\n", "")), /doesn't list privacy/)));
test("llms.txt: no contact address fails", () => assert.ok(has(llmsWith(okLlms.replace("hello@wi11iamson.ai", "us")), /doesn't give hello@/)));
test("privacy: a live form whose host the notice doesn't name fails", () => assert.ok(has(fails({ "contact/index.html": goodForm, "privacy/index.html": "<p>Our own service keeps nothing.</p>" }), /name who runs the form service/)));
test("llms.txt: naming the feeling fails", () => assert.ok(has(llmsWith("# wi11iamson\n\n> A calm way to start with AI.\n\nEmail hello@wi11iamson.ai.\n"), /llms.txt names the feeling/)));
