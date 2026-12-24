// The product page waitlist: one email button with the right address and subject, nothing pushy, and
// the helper that builds the link. Each case is a way it could go wrong.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { waitlistHref, LABEL } from "../lib/waitlist.js";
import { LINE } from "../scripts/products-page.mjs";
import { checkWaitlist, parseMailto } from "../scripts/waitlist.mjs";
import { PUSHY } from "../lib/pushy.js";

const EMAIL = "hello@wi11iamson.ai", PRODUCT = "wi11iamson products";
const href = waitlistHref(EMAIL, PRODUCT).replace(/&/g, "&amp;");
const button = (h = href, label = LABEL, cls = "w11-btn w11-btn--primary w11-waitlist") => `<a class="${cls}" href="${h}">${label}</a>`;
const menu = (inner) => `<main><section class="w11-statement" id="beta">\n <h2>Coming to beta soon.</h2>\n <p class="w11-statement-body">${LINE}</p>\n ${inner}\n</section></main>`;
const llms = `# wi11iamson\n\nTo join the waitlist for wi11iamson's products and be first to try them, email ${EMAIL} with the subject "Waitlist: ${PRODUCT}".\n`;
const opts = { email: EMAIL, product: PRODUCT, llms };
const has = (f, re) => assert.ok(f.some((x) => re.test(x)), f.join("\n") || "no failures");

test("the helper builds a mailto with the subject and a short body, spaces as %20", () => {
  const h = waitlistHref(EMAIL, PRODUCT);
  assert.equal(h, "mailto:hello@wi11iamson.ai?subject=Waitlist%3A%20wi11iamson%20products&body=Please%20add%20me%20to%20the%20waitlist%20for%20wi11iamson%20products.");
  const m = parseMailto(h);
  assert.equal(m.address, EMAIL); assert.equal(m.params.subject, "Waitlist: wi11iamson products");
});
test("the helper encodes a product name with an ampersand or quote safely", () => {
  const m = parseMailto(waitlistHref(EMAIL, `Fish & "Chips"`));
  assert.equal(m.params.subject, `Waitlist: Fish & "Chips"`); assert.deepEqual(m.keys, ["subject", "body"]);
});
test("the helper refuses a missing address or product (a template placeholder never ships as a link)", () => {
  assert.throws(() => waitlistHref("CONTACT_ADDRESS", PRODUCT));
  assert.throws(() => waitlistHref(EMAIL, " "));
});
test("passes on the real menu shape on every page and llms.txt", () => {
  assert.deepEqual(checkWaitlist([["index.html", menu(button())], ["about/index.html", menu(button())]], opts), []);
});
test("fails when the menu still sends people to the contact page instead", () => {
  const f = checkWaitlist([["index.html", menu(`<a class="w11-arrow" href="/contact/">Hear when they open</a>`)]], opts);
  has(f, /0 email links/); has(f, /contact page/);
});
test("fails on two waitlist buttons", () => has(checkWaitlist([["index.html", menu(button() + button())]], opts), /2 email links/));
test("fails when the address is wrong", () => has(checkWaitlist([["index.html", menu(button(waitlistHref("hi@example.com", PRODUCT)))]], opts), /goes to hi@example.com/));
test("fails when the subject drifts", () => has(checkWaitlist([["index.html", menu(button(waitlistHref(EMAIL, "products")))]], opts), /subject is "Waitlist: products"/));
test("fails when spaces are encoded as plus signs", () => {
  has(checkWaitlist([["index.html", menu(button(`mailto:${EMAIL}?subject=Waitlist:+wi11iamson+products`))]], opts), /plus signs/);
});
test("fails when the link adds a cc or bcc", () => {
  has(checkWaitlist([["index.html", menu(button(waitlistHref(EMAIL, PRODUCT) + "&amp;bcc=x@y.com"))]], opts), /adds "bcc"/);
});
test("fails when the button is relabeled or loses its class", () => {
  has(checkWaitlist([["index.html", menu(button(href, "Sign up"))]], opts), /says "Sign up"/);
  has(checkWaitlist([["index.html", menu(button(href, LABEL, "w11-arrow"))]], opts), /lost its w11-waitlist class/);
});
test("fails when a form or field creeps into the menu", () => {
  has(checkWaitlist([["index.html", menu(button() + `<form><input type="email"></form>`)]], opts), /form, field or script/);
});
test("fails on countdowns and fake scarcity, passes on a plain invitation", () => {
  for (const pushy of ["Only 10 spots left!", "Hurry, beta closes soon", "Limited spots for the first teams", "Countdown: 3 days", "Don't miss out", "Last chance to join"]) {
    has(checkWaitlist([["index.html", menu(`<p>${pushy}</p>` + button())]], opts), /pushes/);
  }
  for (const fine of [LINE, "Be first to try them with your team.", "Be the first team to try it."]) assert.equal(PUSHY.test(fine), false, fine);
});
test("fails on the retired words in the menu", () => {
  has(checkWaitlist([["index.html", menu(`<p>A calm start.</p>` + button())]], opts), /uses "calm"/); // brand-check: allow
});
test("fails when llms.txt leaves out the waitlist, or gives the wrong subject", () => {
  has(checkWaitlist([["index.html", menu(button())]], { ...opts, llms: "# wi11iamson\n" }), /doesn't say how to join/);
  has(checkWaitlist([["index.html", menu(button())]], { ...opts, llms: llms.replace(PRODUCT, "products") }), /doesn't give the subject/);
});
test("the source page uses the data, not a hand-written link", () => {
  const page = readFileSync(new URL("../src/products/index.njk", import.meta.url), "utf8");
  assert.ok(page.includes('href="{{ waitlist.href }}"') && page.includes("{{ waitlist.label }}"), "the page doesn't use waitlist data");
  assert.ok(!/Hear when they open/.test(page), "old contact-page link is back");
});
test("the privacy notice covers waitlist emails", () => {
  const privacy = readFileSync(new URL("../src/privacy.njk", import.meta.url), "utf8");
  assert.match(privacy, /id="waitlist"/);
  assert.match(privacy, /exception is a waitlist you ask to join/);
});
test("the data file gives the page a real subject", async () => {
  const { default: data } = await import("../src/_data/waitlist.js");
  const d = data();
  assert.equal(d.subject, "Waitlist: wi11iamson products");
  assert.equal(parseMailto(d.href).params.subject, d.subject);
});

// each was a way past the first version of the check.
test("a query parameter can't stand in for the real address or hide the extra fields", () => {
  const h = waitlistHref("hi@example.com", PRODUCT) + "&amp;address=" + encodeURIComponent(EMAIL) + "&amp;keys=";
  const f = checkWaitlist([["index.html", menu(button(h))]], opts);
  has(f, /goes to hi@example.com/); has(f, /adds "address"/);
});
test("pushy wording with a curly apostrophe, and the other scarcity forms, still fail", () => {
  for (const pushy of ["Don\u2019t miss the beta", "Don&rsquo;t miss it", "3 seats left", "A limited beta", "Only 5 places", "The first 10 teams get in"]) {
    has(checkWaitlist([["index.html", menu(`<p>${pushy}</p>` + button())]], opts), /pushes/);
  }
  assert.equal(PUSHY.test("It takes only 2 minutes to set up."), false);
});
test("the 'Opens an email to ...' line under the button stays gone", () => {
  has(checkWaitlist([["index.html", menu(button() + `<p class="w11-menu-alt">Opens an email to ${EMAIL}</p>`)]], opts), /the button stands alone/);
  has(checkWaitlist([["index.html", menu(button() + `<p>Opens an email to ${EMAIL}</p>`)]], opts), /the button stands alone/);
  const page = readFileSync(new URL("../src/products/index.njk", import.meta.url), "utf8");
  assert.ok(!/w11-menu-alt|Opens an email/i.test(page), "the line is back on the page");
});
test("llms.txt's waitlist check reads the joining line, not the first mention", () => {
  const two = `# wi11iamson\n\nAbout the waitlist: soon.\n` + llms.split("\n").slice(2).join("\n");
  assert.deepEqual(checkWaitlist([["index.html", menu(button())]], { ...opts, llms: two }), []);
});
test("the invitation is part of the products line, not a second line under it", () => {
  has(checkWaitlist([["index.html", menu(`<p class="w11-menu-nudge">Be first to try them with your team.</p>` + button())]], opts), /one line/);
  const page = readFileSync(new URL("../src/products/index.njk", import.meta.url), "utf8");
  assert.ok(!/w11-menu-nudge/.test(page), "a separate nudge line is back on the page");
});
