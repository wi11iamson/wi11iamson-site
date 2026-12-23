// The PR preview rule (Jordan, Dec 22: "i like seeing it, not just looking at the PR"): each way a PR
// description could leave him with only the diff fails.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { checkPreview, REPO_URL } from "../scripts/check-pr-preview.mjs";

const BR = "waitlist/teaser";
const cmd = (b = BR, url = REPO_URL) => `git clone -b ${b} ${url}.git ~/wi11iamson-site-preview && cd ~/wi11iamson-site-preview && npm ci && npm start`;
const body = (preview) => `## What changes\nBefore: x\n\nAfter: y\n\n## Preview\n${preview}\n\n## Door\n- [x] two-way\n`;
const good = body(`Private preview: https://claude.ai/artifact/3eTzvysCUfe3rTHTJaZjQ6\n\nOn your Mac:\n\`\`\`\n${cmd()}\n\`\`\``);
const SITE = ["src/_includes/partials/header.njk"];
const has = (f, re) => assert.ok(f.some((x) => re.test(x)), f.join("\n") || "no failures");

test("passes with the preview link and the run command for this branch", () => assert.deepEqual(checkPreview(good, BR, SITE), []));
test("fails with no Preview section (the miss Jordan called out)", () => has(checkPreview(body("").replace("## Preview\n", ""), BR, SITE), /no "## Preview" section/));
test("fails without the preview link", () => has(checkPreview(body(`\`\`\`\n${cmd()}\n\`\`\``), BR, SITE), /no private preview link/));
test("fails without a run command", () => has(checkPreview(body("https://claude.ai/artifact/abc"), BR, SITE), /no run-on-your-Mac command/));
test("fails when the command uses origin or a short URL, so it won't run from any folder", () => {
  has(checkPreview(good.replace(`${REPO_URL}.git`, "origin"), BR, SITE), /full repo URL/);
});
test("fails when the command checks out another branch", () => has(checkPreview(good.replace(`-b ${BR}`, "-b main"), BR, SITE), /-b waitlist\/teaser/));
test("fails when the command doesn't start the site", () => has(checkPreview(good.replace(" && npm start", ""), BR, SITE), /npm start/));
test("a link in another section doesn't count", () => {
  const b = `## What changes\nhttps://claude.ai/artifact/abc\n${cmd()}\n\n## Preview\nsee above\n`;
  const f = checkPreview(b, BR, SITE);
  has(f, /no private preview link/); has(f, /no run-on-your-Mac command/);
});
test("'No visible change' passes for docs and checks only, fails when pages change", () => {
  const nv = body("No visible change.");
  assert.deepEqual(checkPreview(nv, BR, ["AGENTS.md", "scripts/check-site.mjs", ".github/workflows/ci.yml"]), []);
  has(checkPreview(nv, BR, SITE), /changes src\/_includes/);
});
test("Windows line endings and a Preview section at the end of the body still read", () => {
  assert.deepEqual(checkPreview(good.split("## Door")[0].replace(/\n/g, "\r\n"), BR, SITE), []);
});
test("the PR template asks for the preview, and CI runs the check on edits to the description too", () => {
  const tpl = readFileSync(new URL("../.github/PULL_REQUEST_TEMPLATE.md", import.meta.url), "utf8");
  assert.match(tpl, /^## Preview$/m);
  const ci = readFileSync(new URL("../.github/workflows/ci.yml", import.meta.url), "utf8");
  assert.match(ci, /check-pr-preview\.mjs/); assert.match(ci, /edited/);
  assert.match(ci, /PR_BODY: \$\{\{ github\.event\.pull_request\.body \}\}/, "the body must reach the script through env, not inline in the shell");
});

// Dec 23: Dependabot's first PR (#17) failed here only because Dependabot writes its own description.
const BOT = "dependabot/npm_and_yarn/npm_and_yarn-3ceb9e4778";
const botBody = "Bumps the npm_and_yarn group with 1 update in the / directory: domutils.\n";
const LOCK = ["package.json", "package-lock.json"];
const BY_BOT = { sameBuild: true, author: "dependabot[bot]" };
test("a Dependabot update with a byte-identical build passes without a Preview section", () => {
  assert.deepEqual(checkPreview(botBody, BOT, LOCK, BY_BOT), []);
  assert.deepEqual(checkPreview(botBody, "dependabot/github_actions/x", [".github/workflows/ci.yml"], BY_BOT), []);
  assert.deepEqual(checkPreview(botBody, "dependabot/docker/x", ["services/contact/Dockerfile"], BY_BOT), []);
});
test("a Dependabot update that changes the built site still needs a Preview section", () => {
  has(checkPreview(botBody, BOT, LOCK, { ...BY_BOT, sameBuild: false }), /changes the built site/);
  has(checkPreview(botBody, BOT, LOCK, { author: "dependabot[bot]" }), /changes the built site/);
});
test("the Dependabot pass is only for dependency files, on a dependabot/ branch, opened by Dependabot", () => {
  has(checkPreview(botBody, BOT, [...LOCK, "src/index.njk"], BY_BOT), /no "## Preview" section/);
  has(checkPreview(botBody, "deps/bump", LOCK, BY_BOT), /no "## Preview" section/);
  has(checkPreview(botBody, BOT, [], BY_BOT), /no "## Preview" section/);
  // review, Dec 23: anyone can name a branch dependabot/..., so the author has to be Dependabot too
  has(checkPreview(botBody, BOT, LOCK, { ...BY_BOT, author: "someone" }), /no "## Preview" section/);
  has(checkPreview(botBody, BOT, LOCK, { sameBuild: true }), /no "## Preview" section/);
});
test("CI compares the sites in a job that runs none of the PR's code, and only for Dependabot's own PRs", () => {
  const ci = readFileSync(new URL("../.github/workflows/ci.yml", import.meta.url), "utf8");
  const compare = ci.slice(ci.indexOf("\n  compare:"), ci.indexOf("\n  preview:"));
  const preview = ci.slice(ci.indexOf("\n  preview:"));
  assert.ok(compare.length > 0 && preview.length > 0, "compare and preview are their own jobs");
  assert.match(compare, /if: github\.event\.pull_request\.user\.login == 'dependabot\[bot\]'/);
  assert.match(compare, /ref: \$\{\{ github\.base_ref \}\}/, "compare checks out main, not the PR");
  assert.match(compare, /echo "same=1" >> "\$GITHUB_OUTPUT"/);
  assert.doesNotMatch(ci, /GITHUB_ENV/, "no step may hand the answer on through the job environment");
  assert.doesNotMatch(preview, /npm (ci|install)/, "the preview job installs no packages");
  assert.match(preview, /SAME_BUILD: \$\{\{ needs\.compare\.outputs\.same \}\}/);
  assert.match(preview, /PR_AUTHOR: \$\{\{ github\.event\.pull_request\.user\.login \}\}/);
});
test("dependabot.yml watches every dependency file the site has", () => {
  const dep = readFileSync(new URL("../.github/dependabot.yml", import.meta.url), "utf8");
  for (const eco of ["npm", "github-actions", "docker"]) assert.match(dep, new RegExp(`package-ecosystem: "${eco}"`));
  assert.match(dep, /directory: "\/services\/contact"/);
});
