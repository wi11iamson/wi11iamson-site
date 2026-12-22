// The Products menu line check, failing on each way the wording could drift and passing on the real header.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { TEASER, checkProductsTeaser } from "../scripts/products-teaser.mjs";

const menu = (line, extra = "") =>
  `<header><nav><details class="w11-menu">\n <summary>Products</summary>\n <div class="w11-menu-panel">\n  <p class="w11-label">Coming to beta soon</p>\n  <p class="w11-menu-teaser">${line}</p>${extra}\n  <a class="w11-arrow" href="/contact/">Hear when they open</a>\n </div>\n</details></nav></header><main><h1>Hi</h1></main>`;
const llms = `# wi11iamson\n\nThree forms of work. ${TEASER}\n`;

test("passes with Jordan's line on every page and once in llms.txt", () => {
  assert.deepEqual(checkProductsTeaser([["index.html", menu(TEASER)], ["about/index.html", menu(TEASER)]], llms), []);
});
test("fails when the old line comes back", () => {
  const f = checkProductsTeaser([["index.html", menu("Small tools for everyday work are on the way, each with its own name.")]], llms);
  assert.ok(f.some((x) => /still says the old line/.test(x)) && f.some((x) => /Products menu says/.test(x)), f.join("\n"));
});
test("fails when the line is reworded", () => {
  const f = checkProductsTeaser([["index.html", menu("Practical tools for everyday work are coming.")]], llms);
  assert.ok(f.some((x) => /Products menu says/.test(x)), f.join("\n"));
});
test("fails when one page's menu drifts even if another is right", () => {
  const f = checkProductsTeaser([["index.html", menu(TEASER)], ["contact/index.html", menu("Tools are on the way.")]], llms);
  assert.ok(f.some((x) => x.startsWith("contact/index.html")), f.join("\n"));
});
test("fails when the menu shows the line twice", () => {
  const f = checkProductsTeaser([["index.html", menu(TEASER, `\n  <p class="w11-menu-teaser">${TEASER}</p>`)]], llms);
  assert.ok(f.some((x) => /2 statement lines/.test(x)), f.join("\n"));
});
test("fails when the menu has lost its statement line", () => {
  const f = checkProductsTeaser([["index.html", menu(TEASER).replace(/<p class="w11-menu-teaser">[^<]*<\/p>/, "")]], llms);
  assert.ok(f.some((x) => /0 statement lines/.test(x)), f.join("\n"));
});
test("finds the menu when it carries more classes", () => {
  const f = checkProductsTeaser([["index.html", menu("Tools are on the way.").replace('class="w11-menu"', 'class="w11-menu is-open"')]], llms);
  assert.ok(f.some((x) => /Products menu says/.test(x)), f.join("\n"));
});
test("doesn't flag a page that quotes the old line outside the menu", () => {
  const page = menu(TEASER) + "<p>Earlier the menu said: Small tools for everyday work are on the way, each with its own name.</p>";
  assert.deepEqual(checkProductsTeaser([["releases/index.html", page]], llms), []);
});
test("fails when no page has the Products menu", () => {
  const f = checkProductsTeaser([["index.html", "<main><h1>Hi</h1></main>"]], llms);
  assert.ok(f.some((x) => /no page has the Products menu/.test(x)), f.join("\n"));
});
test("fails when llms.txt doesn't carry the line, or carries the old one", () => {
  const f = checkProductsTeaser([["index.html", menu(TEASER)]], "# wi11iamson\n\nSmall tools for everyday work are on the way.\n");
  assert.ok(f.some((x) => /0 times/.test(x)) && f.some((x) => /llms\.txt still says/.test(x)), f.join("\n"));
});
test("the source header and llms.txt template hold the pinned wording", () => {
  const header = readFileSync(new URL("../src/_includes/partials/header.njk", import.meta.url), "utf8");
  assert.ok(header.includes(`<p class="w11-menu-teaser">${TEASER}</p>`), "line not in the header partial");
  const llmsSrc = readFileSync(new URL("../src/llms.njk", import.meta.url), "utf8");
  assert.equal(llmsSrc.split(TEASER).length - 1, 1, "line not once in src/llms.njk");
});

// The dot beside the menu's "Coming to beta soon" label stays off (Jordan, Dec 22).
import { NO_LABEL_DOT, checkMenuLabelDot } from "../scripts/products-teaser.mjs";
const home = `<link rel="stylesheet" href="/assets/kit/tokens.css">\n<link rel="stylesheet" href="/assets/kit/wi11iamson.css">\n<link rel="stylesheet" href="/assets/site.css">\n` + menu(TEASER);

test("passes when site.css turns off the menu label's dot and loads after the kit", () => {
  assert.deepEqual(checkMenuLabelDot(`.x{a:b}\n${NO_LABEL_DOT}\n`, home), []);
});
test("accepts the rule written with spaces", () => {
  assert.deepEqual(checkMenuLabelDot(".w11 .w11-menu-panel .w11-label::before { content: none; }", home), []);
});
test("fails when the rule is gone", () => {
  const f = checkMenuLabelDot(".w11 .w11-label::before{content:\"\"}", home);
  assert.ok(f.some((x) => /turn off the dot/.test(x)), f.join("\n"));
});
test("fails when the rule is only in a comment", () => {
  const f = checkMenuLabelDot(`/* ${NO_LABEL_DOT} */`, home);
  assert.ok(f.some((x) => /turn off the dot/.test(x)), f.join("\n"));
});
test("fails when site.css loads before the kit", () => {
  const swapped = home.replace('href="/assets/kit/wi11iamson.css"', "TMP").replace('href="/assets/site.css"', 'href="/assets/kit/wi11iamson.css"').replace("TMP", 'href="/assets/site.css"');
  const f = checkMenuLabelDot(NO_LABEL_DOT, swapped);
  assert.ok(f.some((x) => /load after/.test(x)), f.join("\n"));
});
test("fails when the menu label changes even if a later label on the page is plain", () => {
  const page = home.replace('<p class="w11-label">Coming', '<p class="w11-label w11-label--x">Coming') + '<p class="w11-label">Elsewhere</p>';
  const f = checkMenuLabelDot(NO_LABEL_DOT, page);
  assert.ok(f.some((x) => /plain w11-label/.test(x)), f.join("\n"));
});
test("the source site.css holds the rule", () => {
  const css = readFileSync(new URL("../src/assets/site.css", import.meta.url), "utf8");
  assert.deepEqual(checkMenuLabelDot(css), []);
});
