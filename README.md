# wi11iamson.ai

The public website for wi11iamson, built with [Eleventy](https://www.11ty.dev/) and the wi11iamson design kit, and published to GitHub Pages.

## How it fits together

```
 design kit (brand repo)  --scripts/sync-kit.sh-->  src/assets/kit + marks + sprite
                                                            |
 src/*.njk pages  +  src/_includes (layout, header, footer) |
 src/_data/site.json (switches)  ---------------------------+
                                                            v
                                     npm run build  ->  _site/  (plain HTML, no client JavaScript)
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

## Switches in `src/_data/site.json`

| Key | What it does |
| --- | --- |
| `launched` | `false` keeps search engines out with a noindex tag on every page. Set `true` at launch. |
| `showProducts` | `false` describes products in general terms. `true` lists the products in `src/_data/products.json`, each in its own name with "a wi11iamson product". |
| `contactEmail`, `contactEmailConfirmed` | The address on the contact page. `npm run check`, and so the deploy, fails until it is confirmed. |

## Brand rules the site follows

- Always lowercase `wi11iamson`, set in the mono wordmark with the two ones in wi11 blue.
- wi11 blue and its own shades only, light only, IBM Plex Sans and Mono.
- No prices on the public site. No customer names, results or quotes until there are real ones.
- Colors, sizes and fonts come from the kit's tokens; `src/assets/site.css` adds page layout only.

## Hosting

GitHub Pages, built by the workflow in `.github/workflows/pages.yml` (Settings > Pages > Source: GitHub Actions). The site makes no third-party requests: fonts are self-hosted from `@fontsource`, and there are no cookies, forms or analytics. The custom domain, wi11iamson.ai, is set in Settings > Pages > Custom domain, with DNS at the registrar: four A records and four AAAA records for the apex, and a `www` CNAME to wi11iamson.github.io. A workflow-published site ignores a `CNAME` file, so there isn't one.
