# AGENTS.md

Read this first. It is how agents and people work in this repo. It follows the wi11iamson operating plan (wi11iamson-brand/operating/), and the agent-ready check reads it.

## Purpose
Jordan's personal resume site at jordan.wi11iamson.com, built by GitHub Pages with Jekyll.

## Owner
jordan

## Agents that work here
- builder: copy and layout changes on a branch.
- reviewer: checks each change before Jordan merges.

## Doors
Two-way doors (go ahead, then log it in DECISIONS.md or the pull request): drafts, branches, pull requests, evals, review comments, private previews.
One-way doors (prepare, then stop for Jordan's yes): send, spend, publish, delete, merge-main, contact-people, access-change, sign, client-data. Full list: wi11iamson-brand/operating/policy/doors.yaml.
Merging to `main` publishes the live site, so every merge is a publish door. Anything about Jordan's work history or contact details goes up only in his words.

## Build and test
```
bundle exec jekyll serve   # local preview; see CLAUDE.md
# GitHub Pages builds main automatically.
```

## Evals
Not applicable: a static personal site. Before a merge, preview locally and check links.

## Data
Public personal profile. Nothing private, and nothing about his employer beyond what he has published.

## Brand
Write wi11iamson in lowercase everywhere. Never use the word "scary"; use "overwhelming". Run brand-check on anything customers will see.

## Definition of done
- [ ] Work is on its own branch, one skill or change per branch
- [ ] Evals written and run; pass counts recorded, with and without the change where it applies
- [ ] Independent review by a different agent or person; High findings fixed
- [ ] brand-check passes for anything a wi11iamson customer will see
- [ ] Run cost logged; price never below run cost
- [ ] DECISIONS.md updated; Jordan's yes recorded for any one-way door
