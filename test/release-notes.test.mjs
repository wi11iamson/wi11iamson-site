// node --test test/   Tests for lib/release-notes.js, the site's reader of RELEASE-NOTES.md.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { parse, validate, jargon, compareVersions, toProduct, missingVersions } from "../lib/release-notes.js";

const GOOD = `# Parcel reports release notes

What changed in Parcel reports.
<!-- internal note: not shown -->

## Unreleased

### Improved
- Faster first page.

## 1.1.0 - 2026-12-20
A calmer report.

### New
- Shows the parcel's
  development rights.

### Fixed
- Acreage now matches the county.

## 1.0.0 - 2026-12-01
### New
- First public version.
`;
const TODAY = new Date("2026-12-21T12:00:00Z");

test("reads title, versions, sections and wrapped bullets", () => {
  const n = parse(GOOD);
  assert.deepEqual(n.problems, []);
  assert.equal(n.title, "Parcel reports");
  assert.deepEqual(n.releases.map((r) => r.version), ["1.1.0", "1.0.0"]);
  assert.deepEqual(n.releases[0].sections.New, ["Shows the parcel's development rights."]);
  assert.deepEqual(n.unreleased.Improved, ["Faster first page."]);
});

test("good notes pass", () => assert.deepEqual(validate(parse(GOOD), "1.1.0", TODAY), []));

test("a version bump without notes fails", () => {
  assert.ok(validate(parse(GOOD), "1.2.0", TODAY).some((e) => e.includes("went up to 1.2.0 with no release notes")));
});

test("notes ahead of the version fail", () => {
  assert.ok(validate(parse(GOOD), "1.0.0", TODAY).some((e) => e.includes("put notes for an unreleased version")));
});

test("a release with no lines fails", () => {
  const t = GOOD.replace("## 1.1.0 - 2026-12-20", "## 1.2.0 - 2026-12-21\nJust a summary.\n\n## 1.1.0 - 2026-12-20");
  assert.ok(validate(parse(t), "1.2.0", TODAY).some((e) => e.includes("no customer-facing notes")));
});

test("order, duplicates and dates", () => {
  const t = "# x release notes\n## 1.0.0 - 2026-12-01\n### New\n- a\n## 1.0.0 - 2026-11-01\n### New\n- b\n" +
    "## 2.0.0 - 2099-01-01\n### New\n- c\n## 0.1.0 - 2026-02-30\n### New\n- d\n";
  const errs = validate(parse(t), "1.0.0", TODAY).join(" ");
  for (const w of ["listed twice", "newest first", "in the future", "not a real date"]) assert.ok(errs.includes(w), w);
});

test("behind-the-scenes lines fail, business words pass", () => {
  for (const l of ["Refactored the parser.", "40 of 40 evals pass.", "New rule L18.", "Edit `notes`.",
    "Changed brand_lint.py.", "Moved into the monorepo.", "Fixed CI.", "Merged into main."]) assert.ok(jargon(l).length, l);
  for (const l of ["Works with M365 and W2 forms.", "Plans for Q4.", "Lists light fixtures.",
    "Shows every branch office.", "Merge two quotes into one.", "Fits your workflow."]) assert.deepEqual(jargon(l), [], l);
});

test("versions sort the semver way, pre-releases first", () => {
  const vs = ["0.10.0", "0.9.1", "1.0.0-rc.10", "1.0.0", "1.0.0-rc.9", "1.0.0-beta", "0.9.0"].sort(compareVersions);
  assert.deepEqual(vs, ["0.9.0", "0.9.1", "0.10.0", "1.0.0-beta", "1.0.0-rc.9", "1.0.0-rc.10", "1.0.0"]);
});

test("more build talk fails; business words, product names and link addresses pass", () => {
  for (const l of ["Bumped dependencies.", "Fixed flaky tests.", "Updated the build pipeline.", "Deploy script now retries.",
    "Upgraded npm packages.", "Cleaned up the codebase.", "Tests pass again."]) assert.ok(jargon(l).length, l);
  for (const l of ["Targets for H1 2027 and K12 schools.", "We commit to a reply.", "Works with Node.js.",
    "Workshop and assessment merged into one offer.", "Your sales pipeline at a glance.",
    "See [the guide](https://example.com/guide.html)."]) assert.deepEqual(jargon(l), [], l);
});

test("a renamed heading hides a released version", () => {
  const renamed = GOOD.replace("## 1.1.0 - 2026-12-20", "## 1.2.0 - 2026-12-20");
  assert.deepEqual(missingVersions(GOOD, renamed), ["1.1.0"]);
  assert.deepEqual(missingVersions(GOOD, GOOD), []);
});

test("old Mac line endings read the same", () => {
  assert.deepEqual(validate(parse(GOOD.replace(/\n/g, "\r")), "1.1.0", TODAY), []);
});

test("same results as the monorepo reader on a broken file", () => {
  const n = parse("# notes\n## 1.0 - yesterday\n### Added\n- x\n");
  assert.ok(n.problems.join(" ").includes("title must read"));
  assert.ok(n.problems.join(" ").includes("version heading"));
});

test("toProduct shapes page data", () => {
  const p = toProduct("parcel", parse(GOOD));
  assert.equal(p.name, "Parcel reports");
  assert.deepEqual(p.releases[0].kinds, ["New", "Fixed"]);
  assert.equal(p.releases[0].summary, "A calmer report.");
});

test("the site's own notes pass for its current version", () => {
  const pkg = JSON.parse(readFileSync(new URL("../package.json", import.meta.url)));
  const notes = readFileSync(new URL("../RELEASE-NOTES.md", import.meta.url), "utf8");
  assert.deepEqual(validate(parse(notes), pkg.version), []);
});
