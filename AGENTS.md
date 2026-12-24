# AGENTS.md

Read this first. It is how agents and people work in this repo.

**This repo is public.** Anyone can read its files, commit messages, pull requests and issues. Working notes never go in it: no decision log, no review notes, no quotes from a chat, no names of people, clients or unreleased products, and nothing on what's planned. They go in the private repo. `npm run check:private` fails on what it can spot, so run it before every push. A push to any branch is already public.

## Purpose
The public wi11iamson website: advisory, workshops and products. Built with Eleventy from the wi11iamson design kit and published to GitHub Pages by a workflow.

## Owner
wi11iamson

## Agents that work here
- builder: copy and layout changes on a branch.
- reviewer: checks each change before it merges, and never reviews its own work.

Work only on branches you made. Before starting, list open pull requests; if one already changes the same files, comment there instead.

## Doors
Go ahead: drafts, branches, pull requests, checks, review comments, private previews.
Prepare, then stop for the owner: send, spend, publish, delete, merge-main, contact-people, access-change, sign, client-data.
Merging to `main` publishes the live site, so the owner merges. Nothing on the site names a person or a customer, gives a price or names a product before it's public.

## Build and test
```
npm ci
npm run build          # Eleventy into _site/
npm run check          # release notes, site checks, then the legal and privacy checks
npm run check:private  # no working notes in the repo; run it before every push
npm test               # the release notes reader, the checks' own tests and the contact receiver's tests
npm run preview:form   # a private preview with the contact form drawn but never sending
npm run preview        # a private preview copy in _preview/
```
The kit is copied in with `scripts/sync-kit.sh <path to the brand repo>`.

## Evals
Before a merge: `npm run check`, the brand check and the experience check on every built page, and axe with no violations.

## Data
Public marketing pages only. One contact form, posting to our own receiver (`services/contact`), which emails hello@ and keeps nothing; no form service from another company. The form shows only once `contactEndpoint` is set in src/_data/site.json. No cookies, no browser storage, no analytics, nothing loaded from other sites (`scripts/check-legal.mjs` enforces all of this). The privacy notice must match what the site does: change both together.

## Releases
- Semver in `package.json`. Below 1.0.0 until `launched` turns true in `src/_data/site.json`, then 1.0.0. MAJOR: a redesign or a new address. MINOR: a new page or section. PATCH: copy, layout and accessibility fixes.
- `RELEASE-NOTES.md` is what visitors read: plain words, sections New, Improved, Fixed, Heads up, newest first. Nothing behind the scenes (tests, builds, file names, refactors).
- Each pull request a visitor would notice adds a line under `## Unreleased`. A pull request that is a release bumps the version and moves those lines under `## <version> - <date>`. `npm run check` (CI and the deploy) fails a version bump without notes, and notes that read as build talk.
- The tag `v<version>` and the GitHub release, with that version's notes as its body, are cut by the owner.
- The release log page is `src/releases.njk`, rendered from the notes (and from any public product notes in `releases/`). It has no URL until `releaseLogLive` is true in `src/_data/site.json`. Private preview: `npm run preview:releases`.

## Brand
Write wi11iamson in lowercase everywhere. `npm run check` fails on the words the brand has retired.

## Definition of done
- [ ] Work is on its own branch, one change per branch
- [ ] `npm run check:private` passes before the first push, and the pull request says only what changed
- [ ] Checks and tests written and run
- [ ] Independent review by a different agent or person; High findings fixed
- [ ] Preview: the private preview page updated with this branch (`npm run preview`) and a command that runs it on a Mac, both in the pull request's Preview section. CI checks it
- [ ] Release notes: a line under Unreleased for anything a visitor would notice; a version bump has its notes
- [ ] The choices made are logged in the private repo, never here
