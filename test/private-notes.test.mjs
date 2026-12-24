// The repo is public: working-notes files and quotes from a conversation fail, and ordinary code and copy pass.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { checkFile, checkText, checkRepo } from "../scripts/check-private-notes.mjs";

test("working-notes files fail by name, wherever they sit", () => {
  for (const f of ["DECISIONS.md", "decision-log.md", "docs/plan.md", "notes.txt", "src/ideas.yaml", "meeting-may.md", "TODO.md", "strategy.md", "roadmap.md", "docs/decisions/001-logo.md"]) assert.equal(checkFile(f, "").length, 1, f);
  for (const f of ["README.md", "RELEASE-NOTES.md", "AGENTS.md", "releases/README.md", "src/about.njk", "assets/release-log.js", "scripts/check-release-notes.mjs"]) assert.deepEqual(checkFile(f, ""), [], f);
});
test("a quote from a conversation fails, in a comment, a doc or a test name", () => {
  for (const s of ['// Sam, May 21: "make the logo smaller"', '// Sam (May 21, 2026): "make the logo smaller"', '// Sam asked for it ("make the logo smaller")',
    'Sam: "make the logo smaller"', '- Owner: "make the logo smaller please"', "/* in her own words */"]) assert.equal(checkText("x", s).length, 1, s);
});
test("a page may quote people, but its comments may not", () => {
  const s = '<p>Sam said: "it saved us a day"</p>';
  assert.deepEqual(checkFile("src/a.njk", s), []);
  assert.equal(checkFile("src/a.njk", `${s}\n{# Sam said: "use this one" #}`).length, 1);
});
test("ordinary code and copy pass", () => {
  for (const s of ['const has = (f, re) => assert.ok(f.some((x) => /says/.test(x)), f.join("; "));', "Tell us in your own words.", "People say it in their own words.", '<p>Last updated May 21, 2026</p>',
    'const row = { said: "two words" };', "// The line, word for word. Pinned so a later change can't reword it.", 'fails.push(`${name}: the button says "${label}"`)']) assert.deepEqual(checkText("x", s), [], s);
});
test("nothing in this repo is a working note", () => assert.deepEqual(checkRepo().fails, []));
test("the pull request check reads the title, the branch, the description and the commit messages too", () => {
  const s = readFileSync(new URL("../scripts/check-pr-preview.mjs", import.meta.url), "utf8");
  for (const v of ["PR_TITLE", "PR_BRANCH", "PR_BODY", "checkCommits("]) assert.ok(s.includes(v), v);
  assert.match(readFileSync(new URL("../.github/workflows/ci.yml", import.meta.url), "utf8"), /PR_TITLE: /);
});
