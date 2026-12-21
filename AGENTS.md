# AGENTS.md

Read this first. It is how agents and people work in this repo. It follows the wi11iamson operating plan (wi11iamson-brand/operating/), and the agent-ready check reads it.

## Purpose
The public wi11iamson website: advisory, workshops and the products teaser. Built with Eleventy from the wi11iamson design kit and published to GitHub Pages by a workflow. Jordan's old resume site is kept on the `resume-site` branch.

## Owner
jordan

## Agents that work here
- builder: copy and layout changes on a branch.
- reviewer: checks each change before Jordan merges.

## Doors
Two-way doors (go ahead, then log it in DECISIONS.md or the pull request): drafts, branches, pull requests, evals, review comments, private previews.
One-way doors (prepare, then stop for Jordan's yes): send, spend, publish, delete, merge-main, contact-people, access-change, sign, client-data. Full list: wi11iamson-brand/operating/policy/doors.yaml.
Merging to `main` publishes the live site, so every merge is a publish door. Nothing on the site names Jordan or his employer, names a customer, gives a price or names a product before it's public. Contact details go up only in his words.

## Build and test
```
npm ci
npm run build     # Eleventy into _site/
npm run check     # site checks, plus the legal and privacy checks (scripts/check-legal.mjs)
npm test          # the checks' own tests and the contact receiver's tests
npm run preview:form  # a private preview with the contact form drawn but never sending
npm run preview   # a private preview copy in _preview/
```
The kit is copied in with `scripts/sync-kit.sh <path to wi11iamson-brand>`.

## Evals
Before a merge: `npm run check`, brand-check (`brand_lint.py --audience public --mode parent`) and experience-check (`experience_lint.py --mode parent`) on every built page, axe with no violations. The skills and their evals live in wi11iamson-brand (plugins/brand-check).

## Data
Public marketing pages only. One contact form, posting to our own receiver (`services/contact`, a container for Azure Container Apps that emails hello@ and keeps nothing); no form service from another company (Jordan, Dec 21: "we don't need formspree" and "we want to submit this from the form. not force them to open their email client."). The form shows only once `contactEndpoint` is set in src/_data/site.json. No cookies, no browser storage, no analytics, nothing loaded from other sites (`scripts/check-legal.mjs` enforces all of this). Nothing about customers or prices. The privacy notice must match what the site does: change both together.

## Brand
Write wi11iamson in lowercase everywhere. Never use the word "scary"; use "overwhelming". Run brand-check on anything customers will see.

## Definition of done
- [ ] Work is on its own branch, one skill or change per branch
- [ ] Evals written and run; pass counts recorded, with and without the change where it applies
- [ ] Independent review by a different agent or person; High findings fixed
- [ ] brand-check passes for anything a wi11iamson customer will see
- [ ] Run cost logged; price never below run cost
- [ ] DECISIONS.md updated; Jordan's yes recorded for any one-way door
