@AGENTS.md

# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Overview

This is a GitHub Pages site hosted at `jordan.wi11iamson.com`. It uses Jekyll with the [Tactile theme](https://github.com/pages-themes/tactile). There is no local build step — pushing to `main` triggers GitHub Pages to build and deploy automatically.

## Structure

- `README.md` — serves as the site's homepage content (GitHub Pages default behavior)
- `_config.yml` — Jekyll configuration (currently just sets the theme)
- `CNAME` — custom domain (`jordan.wi11iamson.com`)

## Local Development

To preview the site locally with Jekyll:

```bash
bundle exec jekyll serve
```

If `Gemfile` doesn't exist yet, create one with the `github-pages` gem to match the Pages build environment.

## Deployment

Push to `main` — GitHub Pages builds and deploys automatically. No manual deploy step needed.
