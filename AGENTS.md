# AGENTS.md

Read this first. It is how agents and people work in this repo. It follows the wi11iamson operating plan (wi11iamson-brand/operating/), and the agent-ready check reads it.

## Purpose
The public wi11iamson website: advisory, workshops and the products teaser. Built with Eleventy from the wi11iamson design kit and published to GitHub Pages by a workflow. Jordan's old resume site is kept on the `resume-site` branch.

## Owner
jordan

## Agents that work here
- builder: copy and layout changes on a branch.
- reviewer: checks each change before Jordan merges.
- antigravity: visual QA of every page at desktop and phone widths, suggested front-end fixes (layout, alignment, the dot animations) and second-opinion reviews of other agents' pull requests. For now it pushes no code: each fix arrives in a GitHub issue titled "Visual QA" and the date, described by page, width and element (its screenshots stay on its Mac), and the builder puts it on a branch. Once its growth path lets it push, its branch names start with `ag/` and no other agent pushes to them. Its rules and growth path are `projects/brand/operating/agents/instructions/antigravity.md` and its roster entry in the wi11iamson monorepo.

Lanes: work only on branches you made. Before starting, list open pull requests; if one already changes the same files, comment there instead. The builder and Antigravity both touch layout until Antigravity owns the front end; this check keeps them apart. Antigravity runs on Jordan's personal Google account, so it never touches client data, and Gemini (same account) is never its independent reviewer.

## Doors
Two-way doors (go ahead, then log it in DECISIONS.md or the pull request): drafts, branches, pull requests, evals, review comments, private previews.
One-way doors (prepare, then stop for Jordan's yes): send, spend, publish, delete, merge-main, contact-people, access-change, sign, client-data. Full list: wi11iamson-brand/operating/policy/doors.yaml.
Merging to `main` publishes the live site, so every merge is a publish door. Nothing on the site names Jordan or his employer, names a customer, gives a price or names a product before it's public. Contact details go up only in his words.

## Build and test
```
npm ci
npm run build     # Eleventy into _site/
npm run check     # release notes, site checks, then the legal and privacy checks (scripts/check-legal.mjs)
npm test          # the release notes reader, the checks' own tests and the contact receiver's tests
npm run preview:form  # a private preview with the contact form drawn but never sending
npm run preview   # a private preview copy in _preview/
```
The kit is copied in with `scripts/sync-kit.sh <path to wi11iamson-brand>`.

## Evals
Before a merge: `npm run check`, brand-check (`brand_lint.py --audience public --mode parent`) and experience-check (`experience_lint.py --mode parent`) on every built page, axe with no violations. The skills and their evals live in wi11iamson-brand (plugins/brand-check).

## Data
Public marketing pages only. One contact form, posting to our own receiver (`services/contact`, a container for Azure Container Apps that emails hello@ and keeps nothing); no form service from another company (Jordan, Dec 21: "we don't need formspree" and "we want to submit this from the form. not force them to open their email client."). The form shows only once `contactEndpoint` is set in src/_data/site.json. No cookies, no browser storage, no analytics, nothing loaded from other sites (`scripts/check-legal.mjs` enforces all of this). Nothing about customers or prices. The privacy notice must match what the site does: change both together.

## Releases
Same rules as every wi11iamson product; the full rule book is `tools/monorepo/RELEASES.md` in the wi11iamson monorepo.
- Semver in `package.json`. Below 1.0.0 until `launched` turns true in `src/_data/site.json`, then 1.0.0. MAJOR: a redesign or a new address. MINOR: a new page or section. PATCH: copy, layout and accessibility fixes.
- `RELEASE-NOTES.md` is what visitors read: plain words, sections New, Improved, Fixed, Heads up, newest first. Nothing behind the scenes (tests, builds, file names, refactors); that goes in DECISIONS.md or the pull request.
- Each pull request a visitor would notice adds a line under `## Unreleased`. A pull request that is a release bumps the version and moves those lines under `## <version> - <date>`. `npm run check` (CI and the deploy) fails a version bump without notes, and notes that read as build talk.
- Jordan's merge publishes the site and approves the release. The tag `v<version>` and the GitHub release, with that version's notes as its body, are cut only after he says go.
- The release log page is `src/releases.njk`, rendered from the notes (and from any public product notes in `releases/`). It has no URL until `releaseLogLive` is true in `src/_data/site.json`, which is Jordan's yes. Private preview: `npm run preview:releases`. Its filter script `src/assets/release-log.js` and the reader `lib/release-notes.js` are copies of the monorepo's; change both together.

## Brand
Write wi11iamson in lowercase everywhere. Never use the word "scary"; use "overwhelming". Never use the word "calm" in any form: it is a feeling we bring, not a message (Jordan, Dec 22); show it with a small step and plain words. `npm run check` fails both. Run brand-check on anything customers will see.

## Definition of done
- [ ] Work is on its own branch, one skill or change per branch
- [ ] Evals written and run; pass counts recorded, with and without the change where it applies
- [ ] Independent review by a different agent or person; High findings fixed
- [ ] brand-check passes for anything a wi11iamson customer will see
- [ ] Run cost logged; price never below run cost
- [ ] Preview: the private preview page updated with this branch (`npm run preview`) and a run-on-his-Mac command, both in the PR's Preview section (Jordan, Dec 22: "i like seeing it, not just looking at the PR"). CI checks it
- [ ] Release notes: a line under Unreleased for anything a visitor would notice; a version bump has its notes
- [ ] DECISIONS.md updated; Jordan's yes recorded for any one-way door
