// Fails when the site's version has no customer-facing release notes, or when a note reads as
// build talk. Also checks any product notes copied into releases/. Rules: AGENTS.md, Releases.
// Usage: node scripts/check-release-notes.mjs   (exit 1 on any failure)
import { readFileSync, readdirSync, existsSync } from "node:fs";
import { parse, validate } from "../lib/release-notes.js";

const root = new URL("../", import.meta.url);
const fails = [];
const pkg = JSON.parse(readFileSync(new URL("package.json", root)));
const notesUrl = new URL("RELEASE-NOTES.md", root);
if (!existsSync(notesUrl)) fails.push(`RELEASE-NOTES.md is missing; the site is at ${pkg.version} and needs notes`);
else for (const e of validate(parse(readFileSync(notesUrl, "utf8")), pkg.version)) fails.push(`RELEASE-NOTES.md: ${e}`);

// Public products' notes, copied from the wi11iamson monorepo when a product goes public.
const dir = new URL("releases/", root);
if (existsSync(dir)) for (const f of readdirSync(dir).filter((f) => f.endsWith(".md") && f !== "README.md")) {
  for (const e of validate(parse(readFileSync(new URL(f, dir), "utf8")), null)) fails.push(`releases/${f}: ${e}`);
}
for (const f of fails) console.log(`FAIL  ${f}`);
console.log(`release notes checked, ${fails.length} failures`);
process.exit(fails.length ? 1 : 0);
