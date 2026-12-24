// The home hero check, failing on each way the wording could drift and passing on the real page.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { HERO, checkHero } from "../scripts/hero-copy.mjs";

const full = `${HERO.headline} ${HERO.subheadline}`;
const page = (h1, lead, desc = full) =>
  `<html lang="en"><head><meta name="description" content="${desc}"><meta property="og:description" content="${desc}"></head><body><h1 id="hero-title" class="w11-display">${h1}</h1>\n   <p class="w11-lead-xl">${lead}</p></body></html>`;
const llms = `# wi11iamson\n\n- [Home](https://wi11iamson.ai/): ${full}\n`;

test("passes with the pinned headline and subheadline", () => {
  assert.deepEqual(checkHero(page(HERO.headline, HERO.subheadline), llms), []);
});
test("accepts the dash written as an HTML entity", () => {
  assert.deepEqual(checkHero(page(HERO.headline, HERO.subheadline.replace("—", "&mdash;")), llms), []);
});
test("fails when the old question comes back as the headline", () => {
  const f = checkHero(page("Where should your business start with AI?", HERO.subheadline), llms);
  assert.ok(f.some((x) => /headline/.test(x)) && f.some((x) => /old hero line/.test(x)), f.join("\n"));
});
test("fails when the subheadline is reworded", () => {
  const f = checkHero(page(HERO.headline, HERO.subheadline.replace("—starting", ", starting")), llms);
  assert.ok(f.some((x) => /subheadline is/.test(x)), f.join("\n"));
});
test("fails when the meta description still uses the old line", () => {
  const f = checkHero(page(HERO.headline, HERO.subheadline, "Practical help for any business to get the most out of its AI tools."), llms);
  assert.ok(f.some((x) => /description/.test(x)), f.join("\n"));
});
test("accepts the dash as a hex entity and a no-break space", () => {
  assert.deepEqual(checkHero(page(HERO.headline.replace(" ", "&nbsp;"), HERO.subheadline.replace("—", "&#x2014;")), llms), []);
});
test("fails when llms.txt's Home line is stale even if the words appear elsewhere", () => {
  const f = checkHero(page(HERO.headline, HERO.subheadline), `# wi11iamson\n\n> ${full}\n\n- [Home](https://wi11iamson.ai/): AI tools for the work you already do.\n`);
  assert.ok(f.some((x) => /Home line is/.test(x)), f.join("\n"));
});
test("fails when llms.txt lists Home twice", () => {
  const f = checkHero(page(HERO.headline, HERO.subheadline), llms + `- [Home](https://wi11iamson.ai/): ${full}\n`);
  assert.ok(f.some((x) => /2 Home lines/.test(x)), f.join("\n"));
});
test("fails when llms.txt's Home line is stale", () => {
  const f = checkHero(page(HERO.headline, HERO.subheadline), "# wi11iamson\n\n- [Home](https://wi11iamson.ai/): AI tools for the work you already do.\n");
  assert.ok(f.some((x) => /llms\.txt/.test(x)), f.join("\n"));
});
test("the source page holds the pinned wording", () => {
  const src = readFileSync(new URL("../src/index.njk", import.meta.url), "utf8");
  assert.ok(src.includes(`>${HERO.headline}</h1>`), "headline not in src/index.njk");
  assert.ok(src.includes(`>${HERO.subheadline}</p>`), "subheadline not in src/index.njk");
});
