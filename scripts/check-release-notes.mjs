// Fails when the site's version has no customer-facing release notes, or when a note reads as
// build talk. Also checks any product notes copied into releases/. Rules: AGENTS.md, Releases.
// Usage: node scripts/check-release-notes.mjs   (exit 1 on any failure)
import { readFileSync, readdirSync, existsSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { parse, validate, missingVersions } from "../lib/release-notes.js";

const root = new URL("../", import.meta.url);
const fails = [];
const pkg = JSON.parse(readFileSync(new URL("package.json", root)));
const notesUrl = new URL("RELEASE-NOTES.md", root);
if (!existsSync(notesUrl)) fails.push(`RELEASE-NOTES.md is missing; the site is at ${pkg.version} and needs notes`);
else {
  const text = readFileSync(notesUrl, "utf8");
  for (const e of validate(parse(text), pkg.version)) fails.push(`RELEASE-NOTES.md: ${e}`);
  // Released notes stay: renaming the old heading to the new version would hide one that shipped.
  // CI sets RELEASE_NOTES_BASE to the pull request's target; locally origin/main is used if it's there.
  const git = (...args) => execFileSync("git", args, { cwd: new URL(".", root), stdio: ["ignore", "pipe", "ignore"] }).toString();
  for (const ref of [process.env.RELEASE_NOTES_BASE, "origin/main"].filter(Boolean)) {
    let base;
    try { git("rev-parse", "--verify", "--quiet", `${ref}^{commit}`); } catch { continue; }
    try { base = git("show", `${ref}:RELEASE-NOTES.md`); } catch { break; }
    const gone = missingVersions(base, text);
    if (gone.length) fails.push(`RELEASE-NOTES.md: notes for ${gone.join(", ")} are on ${ref} but gone here; released notes stay (a renamed heading hides a version that shipped)`);
    break;
  }
}

// Public products' notes, copied from the wi11iamson monorepo when a product goes public.
const dir = new URL("releases/", root);
if (existsSync(dir)) for (const f of readdirSync(dir).filter((f) => f.endsWith(".md") && f !== "README.md")) {
  for (const e of validate(parse(readFileSync(new URL(f, dir), "utf8")), null)) fails.push(`releases/${f}: ${e}`);
}
for (const f of fails) console.log(`FAIL  ${f}`);
console.log(`release notes checked, ${fails.length} failures`);
process.exit(fails.length ? 1 : 0);
