# wi11iamson.ai

The public website for wi11iamson, built with [Eleventy](https://www.11ty.dev/) and the wi11iamson design kit, and published to GitHub Pages.

## How it fits together

```
 design kit (brand repo)  --scripts/sync-kit.sh-->  src/assets/kit + marks + sprite
                                                            |
 src/*.njk pages  +  src/_includes (layout, header, footer) |
 src/_data/site.json (switches)  ---------------------------+
                                                            v
                                     npm run build  ->  _site/  (plain HTML, a few small deferred scripts)
                                                            |
                                     npm run check  ->  links, anchors, titles, one h1 per page,
                                                            |   confirmed contact address
                        push to main  ->  GitHub Actions (.github/workflows/pages.yml)  ->  GitHub Pages
```

## Work on it

```
npm install
npm start          # local server with live reload at http://localhost:8080
npm run build      # writes _site/
npm run check      # checks the built site; fails on any broken link
npm run preview    # writes _preview/, a copy with relative links for private previews
```

## Pages

| Page | Source | What it holds |
| --- | --- | --- |
| Home | `src/index.njk` | Find your start: the headline, a role and tool finder on the dot field (`src/assets/finder.js`, frames in `src/_data/finder.json`), why start now, how a first task goes, the two ways to start and the closing blue band |
| Products | `src/products/index.njk` | One example of the same AI with and without our help, then the beta section with the waitlist |
| Advisory | `src/advisory.njk` | advisory by wi11iamson |
| Workshops | `src/workshops.njk` | workshops w/ wi11iamson |
| About | `src/about.njk` | What it is, the name, how the work gets done, and the three commitments every engagement starts from (the old Trust page) |
| Contact | `src/contact.njk` | The contact address |
| Not found | `src/404.njk` | The 404 page |

## Switches in `src/_data/site.json`

| Key | What it does |
| --- | --- |
| `launched` | `false` keeps search engines out with a noindex tag on every page. Set `true` at launch. |
| `showProducts` | `false` describes products in general terms. `true` lists the products in `src/_data/products.json`, each in its own name with "a wi11iamson product". |
| `releaseLogLive` | `false` leaves the release log page (`src/releases.njk`) unbuilt. `true` publishes it at /releases/. |
| `contactEmail`, `contactEmailConfirmed` | The address on the contact page. `npm run check`, and so the deploy, fails until it is confirmed. |

## Brand rules the site follows

- Always lowercase `wi11iamson`, set in the mono wordmark with the two ones in wi11 blue.
- wi11 blue and its own shades only, light only, IBM Plex Sans and Mono.
- No prices on the public site. No customer names, results or quotes.
- Colors, sizes and fonts come from the kit's tokens; `src/assets/site.css` adds page layout only.

## Hosting

GitHub Pages, built by the workflow in `.github/workflows/pages.yml` (Settings > Pages > Source: GitHub Actions). The site makes no third-party requests: fonts are self-hosted from `@fontsource`, and there are no cookies, forms or analytics. The custom domain, wi11iamson.ai, is set in Settings > Pages > Custom domain, with DNS at the registrar: four A records and four AAAA records for the apex, and a `www` CNAME to wi11iamson.github.io. A workflow-published site ignores a `CNAME` file, so there isn't one.
