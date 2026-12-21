// Reads and checks RELEASE-NOTES.md, the customer-facing release notes.
// The format and rules are the wi11iamson monorepo's tools/monorepo/RELEASES.md; this is the site's
// copy of that reader (tools/monorepo/releases.py there), so a format change goes to both.
export const SECTIONS = ["New", "Improved", "Fixed", "Heads up"];
const TITLE_RE = /^#\s+(.+?)\s+release notes\s*$/i;
const VERSION_RE = /^##\s+(\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?)\s+-\s+(\d{4}-\d{2}-\d{2})\s*$/;
const UNRELEASED_RE = /^##\s+Unreleased\s*$/i;
const SEMVER_RE = /^(\d+)\.(\d+)\.(\d+)(?:-([0-9A-Za-z.-]+))?$/;

// Build talk that doesn't belong in notes a customer reads. Same list as releases.py.
export const BEHIND_THE_SCENES = [
  [/\b(?:evals?|unit tests?|test suites?|test cases?|flaky tests?|tests? (?:pass|fail)\w*)\b/i, "test and eval talk"],
  [/\bCI\b|\b(?:pytest|unittest|lint(?:er|ing)?|npm|pip|git|build pipeline|deploy(?:ment)? (?:script|pipeline))\b/i, "build tooling"],
  [/\b(?:refactor\w*|commit hash|pull requests?|PR\s*#?\d+|rebased?|merged? into (?:main|master))\b/i, "source control and code-change talk"],
  [/\b(?:monorepo|repo|repository|codebase|frontmatter|regex(?:es)?|version bump|bump(?:ed|s)?|dependenc(?:y|ies)|deps)\b/i, "how the code is organised"],
  // the prefixes of our own rule ids (L18, E13, R15, A9, M04, V2); H1 2027, K12, Q4 and W2 stay ordinary words
  [/\b[LERAMV]\d{1,2}\b/, "an internal rule id"],
  [/`/, "code formatting"],
  // lowercase file names like brand_lint.py or site.css; "Node.js" is a product name, not a file
  [/\b[a-z0-9_./-]+\.(?:py|md|json|ya?ml|js|mjs|ts|njk|css|html|sh|txt)\b/, "a file name"],
];
const LINK_URL = /\]\((https?:\/\/[^\s)]+)\)/g;

// Semver precedence: a pre-release sorts before its release; its dot-separated parts compare as
// numbers where they are numbers (rc.9 before rc.10), and numbers sort before words.
export function compareVersions(a, b) {
  const x = SEMVER_RE.exec(a) || [, 0, 0, 0], y = SEMVER_RE.exec(b) || [, 0, 0, 0];
  for (let i = 1; i <= 3; i++) if (+x[i] !== +y[i]) return +x[i] < +y[i] ? -1 : 1;
  if (!x[4] || !y[4]) return x[4] ? -1 : y[4] ? 1 : 0;
  const p = x[4].split("."), q = y[4].split(".");
  for (let i = 0; i < Math.max(p.length, q.length); i++) {
    if (p[i] === undefined) return -1;
    if (q[i] === undefined) return 1;
    const pn = /^\d+$/.test(p[i]), qn = /^\d+$/.test(q[i]);
    if (pn && qn) { if (+p[i] !== +q[i]) return +p[i] < +q[i] ? -1 : 1; continue; }
    if (pn !== qn) return pn ? -1 : 1;
    if (p[i] !== q[i]) return p[i] < q[i] ? -1 : 1;
  }
  return 0;
}

export function parse(text) {
  const n = { title: "", intro: [], unreleased: {}, releases: [], problems: [] };
  text = text.replace(/<!--[\s\S]*?-->/g, (m) => "\n".repeat((m.match(/\n/g) || []).length));
  let rel = null, inUnreleased = false, sec = null, lastList = null, seenTitle = false;
  text.split(/\r\n|\r|\n/).forEach((raw, idx) => {
    const i = idx + 1, line = raw.replace(/\s+$/, "");
    if (!line.trim()) { lastList = null; return; }
    if (line.startsWith("# ") || line === "#") {
      if (seenTitle) { n.problems.push(`line ${i}: a second '# ' title`); return; }
      const m = TITLE_RE.exec(line);
      if (!m) n.problems.push(`line ${i}: the title must read '# <product> release notes'`);
      else n.title = m[1].trim();
      seenTitle = true;
      return;
    }
    if (line.startsWith("## ")) {
      sec = null; lastList = null;
      if (UNRELEASED_RE.test(line)) {
        if (n.releases.length || inUnreleased) n.problems.push(`line ${i}: 'Unreleased' goes once, above every version`);
        inUnreleased = true; rel = null;
        return;
      }
      const m = VERSION_RE.exec(line);
      if (!m) {
        n.problems.push(`line ${i}: a version heading reads '## 1.2.0 - 2026-12-21' (got '${line}')`);
        rel = null; inUnreleased = false;
        return;
      }
      rel = { version: m[1], date: m[2], line: i, summary: [], sections: {} };
      inUnreleased = false;
      n.releases.push(rel);
      return;
    }
    if (line.startsWith("### ")) {
      lastList = null;
      const name = line.slice(4).trim();
      const canon = SECTIONS.find((s) => s.toLowerCase() === name.toLowerCase());
      if (!canon) { n.problems.push(`line ${i}: section '${name}' isn't one of ${SECTIONS.join(", ")}`); sec = null; return; }
      if (!rel && !inUnreleased) { n.problems.push(`line ${i}: section '${name}' sits outside a version`); return; }
      const target = inUnreleased ? n.unreleased : rel.sections;
      if (target[canon]) n.problems.push(`line ${i}: section '${canon}' appears twice in one version`);
      target[canon] = target[canon] || [];
      sec = canon;
      return;
    }
    const b = !raw.startsWith("  ") && /^[-*]\s+(.+)$/.exec(line.trim());
    if (b) {
      if (!sec) { n.problems.push(`line ${i}: a bullet must sit under a New, Improved, Fixed or Heads up section`); return; }
      const target = inUnreleased ? n.unreleased : rel.sections;
      target[sec].push(b[1].trim());
      lastList = target[sec];
      return;
    }
    if (raw.startsWith("  ") && lastList) { lastList[lastList.length - 1] += " " + line.trim(); return; }
    if (rel && !sec) rel.summary.push(line.trim());
    else if (!rel && !inUnreleased && !n.releases.length) n.intro.push(line.trim());
    else n.problems.push(`line ${i}: loose text inside a section; make it a bullet`);
  });
  if (!seenTitle) n.problems.push("no '# <product> release notes' title");
  return n;
}

export function jargon(text) {
  const found = [];
  text = String(text).replace(LINK_URL, "]"); // a link's address isn't something the reader sees
  for (const [re, why] of BEHIND_THE_SCENES) if (re.test(text) && !found.includes(why)) found.push(why);
  return found;
}

const bulletsOf = (r) => SECTIONS.flatMap((s) => r.sections[s] || []);

export function validate(n, currentVersion, today = new Date()) {
  const errs = [...n.problems];
  const seen = new Set();
  const limit = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate() + 1));
  let prev = null;
  for (const r of n.releases) {
    const where = `${r.version} (line ${r.line})`;
    if (seen.has(r.version)) errs.push(`${where}: version listed twice`);
    seen.add(r.version);
    const d = new Date(r.date + "T00:00:00Z");
    if (isNaN(d) || d.toISOString().slice(0, 10) !== r.date) errs.push(`${where}: ${r.date} is not a real date`);
    else if (d > limit) errs.push(`${where}: date ${r.date} is in the future`);
    if (prev && compareVersions(r.version, prev.version) >= 0) errs.push(`${where}: versions go newest first; ${r.version} sits below ${prev.version}`);
    prev = r;
    if (!bulletsOf(r).length) errs.push(`${where}: no customer-facing notes; add at least one bullet under New, Improved, Fixed or Heads up`);
    for (const t of [...r.summary, ...bulletsOf(r)]) {
      const why = jargon(t);
      if (why.length) errs.push(`${where}: reads as behind the scenes (${why.join(", ")}): '${t.slice(0, 80)}'. Say what changes for the customer; internal detail goes in the internal record (CHANGELOG.md, DECISIONS.md or the pull request)`);
    }
  }
  for (const t of Object.values(n.unreleased).flat()) {
    const why = jargon(t);
    if (why.length) errs.push(`Unreleased: reads as behind the scenes (${why.join(", ")}): '${t.slice(0, 80)}'`);
  }
  if (currentVersion != null) {
    const top = n.releases[0]?.version;
    if (!top) errs.push(`the current version is ${currentVersion} but there are no release notes for it; add '## ${currentVersion} - YYYY-MM-DD'`);
    else if (top !== currentVersion) {
      if (compareVersions(currentVersion, top) > 0) errs.push(`the version went up to ${currentVersion} with no release notes; the newest notes are for ${top}. Add '## ${currentVersion} - YYYY-MM-DD' (move the Unreleased notes under it)`);
      else errs.push(`the newest notes are for ${top} but the current version is ${currentVersion}; put notes for an unreleased version under '## Unreleased'`);
    }
  }
  return errs;
}

// Release data for pages: newest first, sections in order, summary joined.
export function toProduct(id, n, extra = {}) {
  return {
    id, name: n.title || id, ...extra,
    releases: n.releases.map((r) => ({
      version: r.version, date: r.date, summary: r.summary.join(" "),
      kinds: SECTIONS.filter((s) => (r.sections[s] || []).length),
      sections: SECTIONS.filter((s) => (r.sections[s] || []).length).map((s) => ({ name: s, items: r.sections[s] })),
    })),
  };
}

// Versions released in the base branch's notes that the new notes no longer list.
export function missingVersions(baseText, newText) {
  const now = new Set(parse(newText).releases.map((r) => r.version));
  return parse(baseText).releases.map((r) => r.version).filter((v) => !now.has(v));
}
