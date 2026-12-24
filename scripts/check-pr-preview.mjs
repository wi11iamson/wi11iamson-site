// Every pull request that changes what a visitor sees comes with a way to see it running, not only the diff.
// The PR description's "## Preview" section must give both:
//   - the private preview page, a claude.ai/artifact link, updated with the branch's build (npm run preview)
//   - a command that runs the branch on a Mac from any folder: git clone with the full repo URL and -b <branch>
// A PR that changes nothing a visitor sees says "No visible change" in that section instead.
// Dependabot writes its own descriptions, so its PRs carry no Preview section. One of them passes only when
// Dependabot opened it (PR_AUTHOR dependabot[bot], not just a dependabot/ branch name), it changes nothing but
// dependency and workflow files, AND the ci workflow's compare job, which runs none of the PR's code, built main
// into a site identical to the branch's (SAME_BUILD=1). If the built site differs, it needs a Preview section
// like any other PR, added by whoever reviews it. The exemption
// is about what a visitor sees, not whether a package can be trusted; the review still reads the update.
// Usage in CI: PR_BODY, PR_BRANCH and CHANGED (newline-separated paths) in the environment.
//   node scripts/check-pr-preview.mjs        (exit 1 on any failure)
import { fileURLToPath } from "node:url";
import { checkText, checkCommits } from "./check-private-notes.mjs";

export const REPO_URL = "https://github.com/wi11iamson/wi11iamson.ai";
// What a visitor sees: the pages, their data, styles and scripts, and the code that builds them.
export const VISIBLE = /^(src\/|lib\/|eleventy\.config\.js$|package(-lock)?\.json$)/;
// What Dependabot changes: manifests, lockfiles, the contact service's Dockerfile and workflow files.
export const DEPENDENCY_FILES = /^((services\/[^/]+\/)?package(-lock)?\.json|services\/[^/]+\/Dockerfile|\.github\/workflows\/[^/]+\.ya?ml)$/;
export const BOT_BRANCH = /^dependabot\//;
export const BOT = "dependabot[bot]";

export function dependencyOnly(branch, changed = [], author = "") {
  return author === BOT && BOT_BRANCH.test(String(branch || "")) && changed.length > 0 &&
    changed.every((f) => DEPENDENCY_FILES.test(f));
}

export function checkPreview(body, branch, changed = [], { sameBuild = false, author = "" } = {}) {
  const fails = [];
  const sec = (String(body || "").replace(/\r/g, "").match(/^##\s*Preview\s*\n([\s\S]*?)(?=^##\s|(?![\s\S]))/m) || [])[1];
  const visible = changed.filter((f) => VISIBLE.test(f));
  if (sec === undefined) {
    if (dependencyOnly(branch, changed, author) && sameBuild) return fails;
    if (dependencyOnly(branch, changed, author)) {
      fails.push('this dependency update changes the built site, so it needs a "## Preview" section like any other PR');
      return fails;
    }
    fails.push('the PR description has no "## Preview" section');
    return fails;
  }
  if (/\bno visible change\b/i.test(sec)) {
    if (visible.length) fails.push(`the Preview section says "No visible change", but the PR changes ${visible.slice(0, 3).join(", ")}${visible.length > 3 ? " and more" : ""}`);
    return fails;
  }
  if (!/https:\/\/claude\.ai\/artifact\/[A-Za-z0-9-]+/.test(sec)) fails.push("the Preview section has no private preview link (https://claude.ai/artifact/...)");
  const clone = sec.split("\n").find((l) => /\bgit clone\b/.test(l));
  if (!clone) fails.push("the Preview section has no run-on-your-Mac command (git clone ... && npm ci && npm start)");
  else {
    if (!clone.includes(REPO_URL)) fails.push(`the run command must clone the full repo URL (${REPO_URL}), so it works from any folder`);
    if (branch && !new RegExp(`(?:-b|--branch)\\s+${branch.replace(/[.*+?^${}()|[\]\\/]/g, "\\$&")}(?:\\s|$)`).test(clone)) fails.push(`the run command must check out this PR's branch (-b ${branch})`);
    if (!/\bnpm start\b/.test(clone)) fails.push("the run command must end by starting the site (npm start)");
  }
  return fails;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const changed = (process.env.CHANGED || "").split("\n").map((s) => s.trim()).filter(Boolean);
  const opts = { sameBuild: process.env.SAME_BUILD === "1", author: process.env.PR_AUTHOR || "" };
  const fails = checkPreview(process.env.PR_BODY, process.env.PR_BRANCH, changed, opts);
  // the title, the description and the commit messages are as public as the code
  if (opts.author !== BOT) fails.push(...checkText("the pull request", [process.env.PR_TITLE, process.env.PR_BRANCH, process.env.PR_BODY].join("\n")), ...checkCommits(process.env.BASE));
  if (!fails.length && opts.sameBuild && dependencyOnly(process.env.PR_BRANCH, changed, opts.author)) console.log("ok    dependency update only, and the built site matches main exactly");
  for (const f of fails) console.log(`FAIL  ${f}`);
  console.log(`pull request: ${fails.length} failures`);
  process.exit(fails.length ? 1 : 0);
}
