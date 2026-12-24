// This repo is public, so nothing written for ourselves belongs in it. This check fails on working-notes files,
// by name, and on quotes from a conversation in code, comments, docs, commit messages and pull requests.
// It can't know everything that's private: the fuller check runs from the private repo before a push.
// Usage: node scripts/check-private-notes.mjs            files, and commits since BASE when BASE is set
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

export const NOTE_FILES = /(^|\/)((working|legal|meeting|decision|internal)[-_ ]?)?(decisions?|review|lessons?|notes?|plans?|ideas?|backlog|todo|feedback|log|strategy|roadmap|journal)\.(md|txt|ya?ml|json|docx?)$|(^|\/)(decisions|notes|plans|meetings|backlog|strategy)\/[^/]+\.(md|txt|ya?ml|docx?)$|(^|\/)meeting[^/]*\.(md|txt|docx?)$/i;
export const QUOTES = [
  /\b(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]* \d{1,2}(?:, 20\d\d)?\)?:\s*["“]/,
  /\b[A-Z][a-z]+ (?:asked|said|wrote|says)\b[^"“\n]{0,30}["“]/,
  /(?:^|\/\/|#|\*|-)\s*[A-Z][a-z]+(?: \([^)\n]*\))?:\s*["“][a-z][^"”]* /,
  /\b(?:his|her) (?:own )?words\b/i,
];
// This file and its test hold the patterns and samples. Fonts and pictures aren't text.
const SKIP = /^(scripts\/check-private-notes\.mjs|test\/private-notes\.test\.mjs|package-lock\.json)$|\.(png|jpe?g|woff2?|ico|gif|webp|pdf)$/;

export function checkText(name, s) {
  return s.split("\n").flatMap((line, i) => (QUOTES.some((q) => q.test(line)) ? [`${name}:${i + 1}: quotes someone`] : []));
}
// A page's own copy may quote people. Its comments may not.
const comments = (s) => [...s.matchAll(/\{#[\s\S]*?#\}|<!--[\s\S]*?-->/g)].map((m) => m[0]).join("\n");
export function checkFile(name, s) {
  const fails = NOTE_FILES.test(name) ? [`${name}: a working-notes file; keep it in the private repo`] : [];
  const page = /^src\/.*\.njk$/.test(name);
  return fails.concat(checkText(page ? `${name}, comment line` : name, page ? comments(s) : s));
}

const git = (...a) => execFileSync("git", a, { encoding: "utf8", maxBuffer: 1 << 26 });
export function checkRepo() {
  const fails = [];
  let n = 0;
  for (const f of git("ls-files", "-z", "--cached", "--others", "--exclude-standard").split("\0").filter(Boolean)) {
    let s = "";
    if (!SKIP.test(f)) { try { s = readFileSync(f, "utf8"); n++; } catch { continue; } }
    fails.push(...checkFile(f, s));
  }
  return { fails, n };
}
// every commit message since base, or none when there's no base to compare with
export function checkCommits(base) {
  if (!base) return [];
  return git("log", "--format=%h%x00%B%x01", `${base}..HEAD`).split("\x01").map((c) => c.trim().split("\0")).filter(([, body]) => body)
    .flatMap(([h, body]) => checkText(`commit ${h}`, body));
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { fails, n } = checkRepo();
  fails.push(...checkCommits(process.env.BASE));
  for (const f of fails) console.log(`FAIL  ${f}`);
  console.log(`private notes: ${n} files read, ${fails.length} failures`);
  if (fails.length) console.log("This repo is public. Move working notes to the private repo, and say in the code only what the code does.");
  process.exit(fails.length ? 1 : 0);
}
