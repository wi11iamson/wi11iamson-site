// Every pull request that changes what a visitor sees comes with a way to see it running, not only the diff.
// Jordan, Dec 22: "can you show me the site in a local running version? i like seeing it, not just looking at
// the PR". So the PR description's "## Preview" section must give both:
//   - the private preview page, a claude.ai/artifact link, updated with the branch's build (npm run preview)
//   - a command that runs the branch on his Mac from any folder: git clone with the full repo URL and -b <branch>
// A PR that changes nothing a visitor sees says "No visible change" in that section instead.
// Usage in CI: PR_BODY, PR_BRANCH and CHANGED (newline-separated paths) in the environment.
//   node scripts/check-pr-preview.mjs        (exit 1 on any failure)
import { fileURLToPath } from "node:url";

export const REPO_URL = "https://github.com/wi11iamson/wi11iamson-site";
// What a visitor sees: the pages, their data, styles and scripts, and the code that builds them.
export const VISIBLE = /^(src\/|lib\/|eleventy\.config\.js$|package(-lock)?\.json$)/;

export function checkPreview(body, branch, changed = []) {
  const fails = [];
  const sec = (String(body || "").replace(/\r/g, "").match(/^##\s*Preview\s*\n([\s\S]*?)(?=^##\s|(?![\s\S]))/m) || [])[1];
  const visible = changed.filter((f) => VISIBLE.test(f));
  if (sec === undefined) {
    fails.push('the PR description has no "## Preview" section (Jordan: "i like seeing it, not just looking at the PR")');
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
  const fails = checkPreview(process.env.PR_BODY, process.env.PR_BRANCH, changed);
  for (const f of fails) console.log(`FAIL  ${f}`);
  console.log(`pr preview: ${fails.length} failures`);
  process.exit(fails.length ? 1 : 0);
}
