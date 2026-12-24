// The products line check, failing on each way the wording could drift and passing on the real page.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { LINE, checkProductsLine } from "../scripts/products-page.mjs";

const beta = (line, extra = "") =>
  `<main><section class="w11-statement" id="beta">\n <h2>Coming to beta soon.</h2>\n <p class="w11-statement-body">${line}</p>${extra}\n</section></main>`;
const llms = `# wi11iamson\n\nThree forms of work. ${LINE}\n`;

test("passes with the pinned line on every page and once in llms.txt", () => {
  assert.deepEqual(checkProductsLine([["index.html", beta(LINE)], ["about/index.html", beta(LINE)]], llms), []);
});
test("fails when the old line comes back", () => {
  const f = checkProductsLine([["index.html", beta("Small tools for everyday work are on the way, each with its own name.")]], llms);
  assert.ok(f.some((x) => /still says the old line/.test(x)) && f.some((x) => /the beta section says/.test(x)), f.join("\n"));
});
test("fails when the line is reworded", () => {
  const f = checkProductsLine([["index.html", beta("Practical tools for everyday work are coming.")]], llms);
  assert.ok(f.some((x) => /the beta section says/.test(x)), f.join("\n"));
});
test("fails when one page drifts even if another is right", () => {
  const f = checkProductsLine([["index.html", beta(LINE)], ["contact/index.html", beta("Tools are on the way.")]], llms);
  assert.ok(f.some((x) => x.startsWith("contact/index.html")), f.join("\n"));
});
test("fails when the section shows the line twice", () => {
  const f = checkProductsLine([["index.html", beta(LINE, `\n  <p class="w11-statement-body">${LINE}</p>`)]], llms);
  assert.ok(f.some((x) => /2 statement lines/.test(x)), f.join("\n"));
});
test("fails when the section has lost its statement line", () => {
  const f = checkProductsLine([["index.html", beta(LINE).replace(/<p class="w11-statement-body">[^<]*<\/p>/, "")]], llms);
  assert.ok(f.some((x) => /0 statement lines/.test(x)), f.join("\n"));
});
test("finds the section when it carries more classes", () => {
  const f = checkProductsLine([["index.html", beta("Tools are on the way.").replace('class="w11-statement"', 'class="w11-statement w11-closing-band"')]], llms);
  assert.ok(f.some((x) => /the beta section says/.test(x)), f.join("\n"));
});
test("doesn't flag a page that quotes the old line outside the section", () => {
  const page = beta(LINE) + "<p>Earlier the menu said: Small tools for everyday work are on the way, each with its own name.</p>";
  assert.deepEqual(checkProductsLine([["releases/index.html", page]], llms), []);
});
test("fails when no page has the beta section", () => {
  const f = checkProductsLine([["index.html", "<main><h1>Hi</h1></main>"]], llms);
  assert.ok(f.some((x) => /no page has the beta section/.test(x)), f.join("\n"));
});
test("fails when llms.txt doesn't carry the line, or carries the old one", () => {
  const f = checkProductsLine([["index.html", beta(LINE)]], "# wi11iamson\n\nSmall tools for everyday work are on the way.\n");
  assert.ok(f.some((x) => /0 times/.test(x)) && f.some((x) => /llms\.txt still says/.test(x)), f.join("\n"));
});
test("the source page and llms.txt template hold the pinned wording", () => {
  const src = readFileSync(new URL("../src/products/index.njk", import.meta.url), "utf8");
  assert.ok(src.includes(`<p class="w11-statement-body">${LINE}</p>`), "line not in the product page");
  const llmsSrc = readFileSync(new URL("../src/llms.njk", import.meta.url), "utf8");
  assert.equal(llmsSrc.split(LINE).length - 1, 1, "line not once in src/llms.njk");
});

// Products is a plain link, and the page stays plain and short.
import { checkProductsLink, checkBetaLabelDot, checkPlainPage, checkPinnedWords, HEADLINE, ANSWERS, MOST_WORDS } from "../scripts/products-page.mjs";
const head = (inner) => `<header class="w11-header"><nav>${inner}</nav></header>`;
const link = '<a href="/products/" aria-current="page">Products</a>';
const page = (words) => `<main><p>${words}</p><p>A made-up company.</p></main>`;

test("Products in the header is one plain link", () => {
  assert.deepEqual(checkProductsLink([["index.html", head(link)]]), []);
  assert.match(checkProductsLink([["index.html", head('<details class="w11-menu"><summary>Products</summary></details>')]]).join(), /menu is back/);
  assert.match(checkProductsLink([["index.html", head('<a href="/about/">About</a>')]]).join(), /0 plain Products links/);
  assert.match(checkProductsLink([["index.html", head(link + link)]]).join(), /2 plain Products links/);
  assert.match(checkProductsLink([["index.html", "<nav></nav>"]]).join(), /no site header/);
});
test("the beta section keeps the dots to its three steps", () => {
  assert.deepEqual(checkBetaLabelDot(beta(LINE)), []);
  assert.match(checkBetaLabelDot(beta(LINE, '<p class="w11-label">Beta</p>')).join(), /dotted label/);
  assert.match(checkBetaLabelDot(beta(LINE, '<p class="w11-label other">Beta</p>')).join(), /dotted label/);
});
test("a page that runs too long fails", () => assert.match(checkPlainPage(page("word ".repeat(MOST_WORDS + 1))).join(), /keep it short/));
test("an example that doesn't say it's made up, or an empty link, fails", () => {
  assert.match(checkPlainPage("<main><p>Hi</p></main>").join(), /made up/);
  assert.match(checkPlainPage(page('<a class="b" href="">Join</a>')).join(), /goes nowhere/);
});
test("a pushy line or a price anywhere on the page fails", () => {
  assert.match(checkPlainPage(page("Only 3 spots left")).join(), /pushes/);
  assert.match(checkPlainPage(page("From $99 a month")).join(), /names a price/);
});
test("a reworded headline or answer fails", () => {
  const good = `<main><h1>${HEADLINE}</h1><p>${ANSWERS[0]}</p><p>${ANSWERS[1].replace("I'm", "I&#39;m")}</p></main>`;
  assert.deepEqual(checkPinnedWords(good), []);
  assert.match(checkPinnedWords(good.replace("busywork", "work")).join(), /headline/);
  assert.match(checkPinnedWords(good.replace("coolers", "fridges")).join(), /real answer/);
});
