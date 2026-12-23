# Decisions

Two-way door choices, newest first. One line each: date, who (agent id or person), the choice, why.

- 2026-12-22, claude (builder, for jordan): Every site PR comes with a way to see it running. Jordan asked on the waitlist PR: "can you show me the site in a local running version? i like seeing it, not just looking at the PR", then "btw, this this trigger as an eval?". The PR template has a Preview section (the private preview page and a git clone command that runs the branch from any folder), CI fails a PR without it (scripts/check-pr-preview.mjs; a PR that changes no page may say "No visible change"), and it's on the definition of done.
- 2026-12-22, claude (builder, for jordan): A waitlist in the Products menu, at Jordan's word ("teasing something exciting to drive a little bit of fomo, with an option to join a waitlist"; "yes, for williamson, but also for some of the other spin off brands"). The menu line becomes his words, "Practical tools for everyday work are on the way. Be first to try them with your team." (one line, pinned in scripts/products-teaser.mjs), with a Join the waitlist button that opens an email to hello@ with the subject "Waitlist: wi11iamson products", in place of the old link to Contact. No form or service until hosting is chosen; products stay unnamed until each is ready. The Beta step's dot blinks on and off while the menu is open (not for people who ask for less motion). scripts/waitlist.mjs fails a missing or second button, a wrong address or subject, "+" for spaces, extra mailto fields, a form in the menu, countdown or scarcity wording, retired words, and llms.txt without the waitlist line. The privacy notice gained the waitlist lines, pending legal review (LEGAL-REVIEW.md point 5). The reviewer's "Opens an email to hello@..." line under the button came out at Jordan's word after he saw the preview ("get rid of the \"opens email...\" text on the bottom"); a check keeps it out. The same pattern ships in the monorepo's product-bootstrap kit for spin-off brands. An independent review found no High issues; its findings were fixed, each with a test: curly apostrophes and more scarcity forms are caught, a query parameter can't stand in for the address, and the privacy lines say the whole email is kept.
- 2026-12-22, claude (for jordan): Antigravity joins the agents that work here (his words: "got ahead and do that... let's give him a role to grow into"), starting with visual QA, suggested front-end fixes in issues and second-opinion reviews. It pushes no code until a later step of its growth path; then its branches carry `ag/` so its lane and the builder's never share a branch. Its roster entry, growth path and setup steps live in the monorepo.
- 2026-12-21, claude (builder, for jordan): Releases, at Jordan's ask ("documenting github release versions with release notes. This applies to the website and any of the product offerings... an interactive release log... nothing behind the scenes."). Semver in package.json, staying 0.x until the site launches; customer-facing RELEASE-NOTES.md with first notes for 0.1.0; `npm run check` fails a version bump without notes; a pull request CI workflow; a release log page at /releases/ that isn't built until `releaseLogLive` is true (his yes). Tags `v<version>` and GitHub releases wait for his go. An independent review found no High issues; its findings were fixed (released notes can't vanish by renaming a heading, the page stacks on phones, the deploy check fails if /releases/ is built early, filter and parsing fixes).
- 2026-12-21, claude (builder, for jordan): Home page rebuilt as prototype A, find your start, at Jordan's pick; Trust folded into About.
- 2026-12-21, claude (builder, for jordan): Replaced the resume site with the wi11iamson website, at Jordan's word ("Just replace the existing wi11iamson-site repo"). The resume is kept on the `resume-site` branch. The custom domain is left out until Jordan picks one.
- 2026-12-21, jordan: Pages source set to GitHub Actions; the site's address will be wi11iamson.ai.
- 2026-12-21, jordan: hello@wi11iamson.ai is live, so the contact address is confirmed and the deploy check no longer blocks.
- 2026-12-20, claude (operating plan session, for jordan): Added AGENTS.md, CLAUDE.md, CODEOWNERS, a pull request template and a grounding card, per Stage 0 of the wi11iamson operating plan.

## The site's first build (Dec 20, 2026)

Working choices, each easy to change.

1. **Eleventy 3** as the site builder. The design kit is plain HTML parts and CSS; Eleventy uses them as they are, ships no client JavaScript and builds in under a second. Astro (more built in, more to learn) and Jekyll (built into Pages, but Ruby and slower to change) were the alternatives.
2. **The kit is copied in**, not linked, with its version in `src/assets/kit/KIT_VERSION`, so the site builds without access to the brand repo. `scripts/sync-kit.sh` refreshes it.
3. **Self-hosted IBM Plex** in place of Google Fonts, so the trust page can say the site loads nothing from other companies.
4. **No contact form.** An email link only, so nothing is collected until someone writes.
5. **Pages:** home, advisory, workshops, trust and data use, about, contact, and a not-found page. Navigation: Advisory, Workshops, Trust, About, Contact.
6. **One blue band** closes each page, white text on wi11 blue, like the closing slide in the kit.
7. **Products described in general terms** until each one is ready to be named in public (`showProducts`, with names added to `src/_data/products.json` then).
8. **Kept out of search engines** until launch (`launched`), and the deploy is blocked until the contact address is confirmed.
10. **Trust page as commitments**, not claims: what every engagement starts from, with the specifics given in writing per customer.
9. **Plain `wi11iamson`** as the name everywhere, with no "ai" descriptor.

## Alignment pass (Dec 21, 2026)

Two-way door, from an independent layout review rendered in WebKit at 320 to 1920.

1. **Phone header in two rows**: the logo with Contact beside it, then the links (Contact stays in the main nav; it is placed top right on phones).
2. **Glyph-led list rows share one indent per breakpoint, on a grid line**: mark on columns 1 and 2 and words from column 3 below 820px, columns 1 to 3 and words from column 4 below 560px. Lights centre on the title's first line.
3. **Two-column lists without glyphs stack the title above its words** across the reading column (Contact, Workshops).
4. **Headings balance** (`text-wrap: balance` on h3 too); closing titles keep their last two words together (`keepLast` filter, a no-break space; no wording changed).
5. **Every blue band's art sits on columns 9 to 12**; the About name band reads from the top at a lead's measure; the 404 buttons sit under the lead.

## Caring urgency (Dec 21, 2026)

Two-way door, from Jordan's ask that the copy not read as too hands-off. Rule in the brand guide's tone rules (caring urgency): a reason to begin soon stated as gain, a first step small enough for this week, trying and adjusting as normal; never fear, loss, scarcity or pressure.

1. **Home**: the "Why start now" section gives the reason as gain (the tools get more useful every month; each try teaches more than reading); the first-task section is "Try one task this week."; the closing keeps "Just start." with a step and a button ("Send us one task").
2. **Advisory, Workshops, About, Contact**: one near-term first step each, and closings that name the step. "At a pace that suits your team", "when you're ready" and "Your pace is yours" replaced. Hero headline and line under it unchanged.

## Teammate feedback (Dec 21, 2026)

Two-way door, from a teammate's review of the live site, weighed against the brand rules. Lengths in the scoping strips are Jordan's.

1. **Advisory and Workshops make different promises.** Advisory: real workflow, cost and upkeep in writing, a keep-or-stop scorecard. Workshops: plain-words practice, checking its work, one habit. A one-line cross-link above each closing.
2. **Scoping strips give lengths, never prices** (`headScope` in page-head.njk). There's one short line on each home card too.
3. **The finder hands off to Contact through the address only** (`/contact/?task=&tool=`, assets/contact.js). Values are shown with textContent and URL-encoded into the mailto. No storage, cookies or network calls. The plain mailto works without JavaScript.
4. **Reveal: 220ms, a small rise.** A sweep on scroll shows anything on or above the screen. Reduced motion shows everything at once. The no-script fallback is back at 2.5s (see Review fixes).
5. **About: one "In practice:" line under each principle and commitment**, with no numbers. "Show, then tell" links to /advisory/#example.
6. **A "Say it like williamson" hover tip on the header logo.** The hero stays bare.
7. **A "Copy address" button on Contact.** There is still no form.
8. **Skipped for Jordan:** founder name or location, a web form, named product teasers, a reply-time promise, and numeric example results.

## Review fixes (Dec 21, 2026)

1. **Finder and Contact controls show by their own class** (`.is-ready`, set by finder.js and contact.js), never by the head timer, so a slow phone that loses `.w11-js` still gets them. The reveal fallback is 2.5s again.
2. **The reveal's rise only runs on screen with motion allowed** (`@media screen and (prefers-reduced-motion:no-preference)`), so the kit's `transform:none` holds for reduced motion and print.
3. **Each promise said once.** "Small, safe first try" is on the home closing only; "this week" on the home first-task heading and the Contact heading; "this month" on the Advisory pilot heading. "Today if you can" is gone.
4. **About claims only what's promised.** "Early on, you see drafts" (not before planning), and the data commitment's example restates the written note rather than a new guarantee.
5. **The mailto body uses CRLF** (`%0D%0A`) line breaks.

## Dec 21: location on About
Jordan (Dec 21): "A location would be useful. On the about us page, make it clear that were in the minneapolis area." His follow-up the same morning: "I think in the top "about" section would be a better spot. after the first paragraph, we could introduce wi11iamson and where we're based in a short paragraph." So the About page head now has a second short paragraph, "wi11iamson is an AI company based in the Minneapolis area." (page-head partial gains an optional headIntro). His words: "I don't need my name on the site." and "No promise on reply time right now." Neither is added.

## Contact form and footer disclosures (Dec 21, 2026)

Jordan (Dec 21): "our website does need a contact form. we also need to consider the default things that are typically on a company footer : privacy documents or other disclosures". Two-way door, on branch `legal/contact-form-footer`.

1. **Formspree as the form provider.** Works on GitHub Pages with no server, free for 50 messages a month, a hidden spam trap instead of a puzzle, SOC 2 Type II and US hosting per a June 2026 comparison. Web3Forms (250 a month free, a public access key in the page) and Basin (paid sooner) were the alternatives. One setting, `contactForm.endpoint`, switches it; `allowedHosts` limits where the form may post.
2. **The form stays off until Jordan signs up.** With no endpoint the Contact page is exactly the email link it was, so merging sends nothing anywhere. `npm run preview:form` draws the form for previews; it never sends, and the check fails if a preview form reaches a real build.
3. **The email link stays** under the form, with Copy address, and the finder's task fills the form's message as well as the email.
4. **Footer gains a legal row**: © year, wi11iamson, Minneapolis area, and Privacy, Terms, Accessibility. No cookie banner: the site sets no cookies.
5. **Privacy notice, terms of use and accessibility statement as drafts for legal review.** Each says only what the site does today (checked by `scripts/check-legal.mjs`). Minnesota's privacy law exempts small businesses except for selling sensitive data (Minnesota AG); California's CalOPPA asks any site collecting personal details from Californians for a privacy policy, including how it treats Do Not Track. Four "To confirm" notes are Jordan's: the legal business name, the courts for disputes, how long messages are kept, and whether AI tools help sort or draft replies.
6. **Drafts can't launch.** Legal pages marked draft and "To confirm" notes warn while the site is unlaunched (noindex) and fail the check once `launched` is true.
7. **New checks, each with a test that shows it catching its mistake** (`test/check-legal.test.mjs`): footer links, nothing loaded from other sites, no cookies or browser storage, form posts only to allowed https hosts, every field labelled, required fields, a spam trap hidden from people, a privacy link and email fallback by the form, the privacy notice naming the form provider, and the retired word.
8. **Review fixes** (independent review, same day): a preview form has no action or method and its button is off in the HTML, so it can't post even without JavaScript; the requests check now reads stylesheets and preconnects too; form errors are re-announced, tied to their field, and a fixed field loses its error mark; the button stays focusable while sending; the footer's legal row sits on the same 12 columns as the row above. Each has a test.
9. **Formspree setup (Jordan's step)**: create the form for hello@wi11iamson.ai, paste its address into `contactForm.endpoint`, and turn off reCAPTCHA in the form's settings so a visitor without JavaScript isn't sent to a Google check (the spam trap does that job). If reCAPTCHA stays on, the privacy notice has to name Google.

### No form service (Dec 21, later)
Jordan: "we don't need formspree. just go scan a bunch of different sites and get the gist of what we should add into our." This replaces items 1 to 3 and 9 above.

1. **The form writes an email instead of posting anywhere.** Name, company (optional), what you're after and the task; "Write the email" opens the visitor's own mail app addressed to hello@wi11iamson.ai with the note filled in, and nothing is sent until they press send there. Without JavaScript the browser does the same from the form's `mailto:` action. The plain email link and Copy address stay beside it. No email field: the reply goes to whatever address they send from. No spam trap: spam can't come through a form that doesn't send.
2. **From a scan of 15 comparable sites** (AI consultancies, Minneapolis agencies, design studios, AI product companies): Privacy (14 of 15) and Terms (12) are the baseline; the address or city (7), an email in the footer and LinkedIn (14 have socials) are common; Accessibility (2) and an AI-use statement (3) mark the better sites; no site names its form provider and one puts a privacy note by the button. So the footer adds hello@ under the line, keeps Privacy, Terms, Accessibility and "Minneapolis area", and the form has its one-line note.
3. **Checks**: the form must write to our own address with no form service, and no page, script or privacy line may name or call one (Jordan's correction, as a test). The privacy notice must explain the mail-app form.

### Our own form receiver (Dec 21, later still)
Jordan: "we want to submit this from the form. not force them to open their email client." Then: "turn it from "products beta" to "products"" and "we'll give them versions of prouct - from beta to GA". This replaces the mail-app form above.

1. **A small receiver of our own** in `services/contact`: one file, no dependencies, a container for Azure Container Apps in Jordan's Azure (its own resource group, `forms.wi11iamson.ai`), the same pattern picked for the Ask Marge server. It emails each note to hello@ through Azure Communication Services Email with the app's managed identity (no keys), with a reply-to the visitor, and keeps nothing. It accepts posts from https://wi11iamson.ai only, has a spam trap, five notes per address per ten minutes, size and field limits, and no form contents in its logs. 19 tests.
2. **The page sends in the background** (form-encoded, so no preflight) and shows the answer; without JavaScript the browser posts and the receiver sends the visitor to `/contact/thanks/`. The form stays hidden until `contactEndpoint` is set, so merging changes nothing for visitors until the receiver runs.
3. **"Products" replaces "Products beta"** on the form and in the "It helps to include" list ("from early betas to full releases"). The check fails if a form choice isn't one the receiver accepts, so the two lists can't drift.
4. **Setup is Jordan's**: the resource group, Communication Services with a verified mail domain (DNS records at Namecheap), the container app and its custom domain. Steps in `services/contact/README.md`.
5. **Security review fixes** (independent review): a field sent as something other than text, or a request for `//`, could stop the receiver; both now get an answer, and any unexpected error is caught and answered with 500. The body limit counts bytes (40 KB, so a long note in any script fits) and still answers 413 past it. A flood of new addresses drops the oldest entries instead of wiping every limit. Each has a test.

### llms.txt (Dec 21)
Jordan: "for #3, let's add the llms.txt and make sure we account for that as part of the product bootstrap". `/llms.txt` follows the llmstxt.org layout and is built from each page's own title and description, so it can't drift from the site. Public content only. The check fails if it holds HTML, misses the contact address, mentions a price, a person or internal work (runbook, backlog, bootstrap and the like), names a product before the site does, links to a page that doesn't exist or off the site, or leaves out a public page. The first build had an HTML-escaped apostrophe; that's fixed and has a test. The bootstrap side is the bootstrap kit thread's.

### Form on hold until hosting (Dec 21)
Jordan: "none yet. leave it as the email option, and we'll address this when we get hosting setup. make note of it in the backlog". He has no Azure or Google Cloud yet; Cloudflare (free, likely moves DNS), Namecheap hosting (about $56 a year, PHP) and Google Apps Script (free, personal Gmail, 100 a day) were the other options. The live site keeps the email link: `contactEndpoint` stays empty, so the form never renders. The receiver code and its tests stay in `services/contact` for when hosting is picked. The privacy notice now describes only email while there's no form, and the check fails if the notice describes a form the site doesn't have, or a live form without naming its host (`contactFormHost`).

## One footer (Dec 21, 2026)
Jordan, on the live footer: "the wi11iamson is way too big. and we shouldn't have what looks like 2 footers. the two sets of links is clunky. it should all just be one footer. since the actual footer already has the small wi11iamson with the copyright, we probably can simplify the section above, and move some of the links down into the actual footer."

1. **One band**: the line and "© 2026 wi11iamson · Minneapolis area · hello@" on columns 1 to 6, and one set of seven links (Advisory, Workshops, About, Contact, Privacy, Terms, Accessibility) from column 7. Under 1100px the links sit under the line from the same left edge. The large wordmark block is gone; the small inline wordmark in the copyright is the only one.
2. **Check**: the build fails if a page has more or fewer than one footer, the footer has more than one set of links or misses any of the seven, carries the large wordmark block, or any wordmark that isn't the small inline one. Run against the footer that was live, it fails on every page.

## Dates and notes on the legal pages (Dec 21, 2026)
Jordan, on the live legal pages: "all the pages have a last updated date of undefined. also, there are some "to be confirmed" sections. Lets remove that language. We can keep the "draft pending legal review" language."

1. **Dates**: YAML reads `updated: 2026-12-21` as a date, which the old filter didn't handle. `longDate` and `isoDate` now take either kind and stop the build on anything else.
2. **No notes to confirm on the site**: the four "To confirm" notes are gone; "Draft for legal review" stays. The four open points (the business's legal name, the courts for disputes, how long messages are kept, and whether AI tools help with replies) are for the lawyer's review, not the live pages.
3. **Checks**: the build fails on any "to confirm", "TBC" or "TBD" note, any date that isn't a real date, and any page showing "undefined", "NaN" or "[object Object]". Run against the live pages, they fail on all three legal pages.

## Review status internal (Dec 21, 2026)
Jordan: "can we also remove the public "draft for legal review" label and make an internal note that these are still pending review? i dont think thats a huge risk. we dont have paying clients yet." The label is gone from the pages. LEGAL-REVIEW.md holds the status and the four open points; `review: draft` stays in each page's front matter. The check warns before launch, fails at launch, and fails if a page ever shows its review status.

## 2026-12-21 · Release log branch meets the contact form and footer work
Jordan asked to resolve PR #7's conflicts ("okay go resolve the conflicts and then we'll merge"). Both sides kept: the release notes check runs first, then the site and legal checks; tests cover both. Merging surfaced three latent problems that would only show once the release log went live, each fixed with a check: the log's filter controls read as a contact form (now marked `data-local`, which must send nothing), its fields wrapped in `<label>` read as unlabeled (the label rule now accepts a wrapping label or aria-label), and its dates read "Dec 21, 2026" (now `longDate`, like the legal pages). llms.txt lists the release log once it has a page, and a real-site test builds the log in preview to prove it. Release notes gained an Unreleased entry for the footer, legal pages and llms.txt.

## 2026-12-22 · Home hero: an impact statement, not a question
Jordan: "We should update the main webpage top hero heading and subheading to move away from a question and towards an impact statement". Headline "Practical AI for real work." and subheadline "Get the most out of your AI solutions and tools—starting small, with your people in charge.", word for word. The home page description carries both, and llms.txt's Home line now reads the home page's own description instead of the site-wide one, so it can't fall behind the hero. `scripts/hero-copy.mjs` pins the wording; `npm run check` fails the build if the headline, subheadline, description or llms.txt line drift, or if the old question comes back (it fails 6 ways on the old page). The site tagline and footer line ("AI tools for the work you already do") are unchanged. Layout and the dots finder are unchanged; the headline is shorter, so it takes two lines where the old one took three.

## 2026-12-22 · Calm is a feeling, never a word on the site
Jordan: "The word calm should not show up in our outward-facing material. That is very intentionally. Meant to be a feeling we bring, not an outward facing message".

1. **Copy**: the Workshops page's "How it should feel" line read "Calm, useful and a little fun." It now reads "Plain words, real work and a little fun." The rest of the line is unchanged. No other page, llms.txt or the release notes used the word.
2. **Check**: `scripts/check-legal.mjs` fails any page or llms.txt that uses calm in any form (calmly, calming, calmer, calmest, calmness). It reads visible text plus what people see elsewhere: meta and link-preview descriptions, alt text, titles, labels and form hints, and the text strings in the site's scripts (the home page's task finder draws copy). Class names, variable names and comments pass. Seven new tests; five fail on the old check, two guard against false flags. The same rule is brand-check L21 in the monorepo. The independent review asked for the descriptions, alt text and scripts; none of them used the word.

## 2026-12-22 · Products menu line
Jordan: "rework the statement in the products dropdown to something like: Practical tools for everyday work are on the way." The menu's statement read "Small tools for everyday work are on the way, each with its own name." It now reads "Practical tools for everyday work are on the way.", word for word. The "Coming to beta soon" label, the Building, Beta, Open steps and the link are unchanged. The menu lives in one header partial, so every page and the phone layout show the same line. llms.txt now carries the line too, after its sentence on the three forms of work, so AI assistants know the products aren't out yet. `scripts/products-teaser.mjs` pins the wording; `npm run check` fails if any page's menu drifts, shows it twice or loses it, if the old line comes back anywhere, or if llms.txt doesn't carry it exactly once. Eleven tests; on the old site the check fails on every page. The independent review found no High or Medium issues; its two Low notes (extra classes on the menu, a quote of the old line elsewhere on a page) are handled and tested.

## 2026-12-22 · No dot beside the Products menu label
Jordan: "i think the dot on this "Coming to beta soon" is too many dots because of the building, beta, open section underneath. lets remove the dot." The kit draws a dot before every label; `site.css` now turns it off inside the Products menu only. Every other label keeps its dot, and the kit copy is untouched, so a kit sync can't bring the dot back. `checkMenuLabelDot` in `scripts/products-teaser.mjs` fails the build if the rule is missing or only in a comment, if site.css loads before the kit's stylesheet, or if the menu label stops being the plain label the rule targets. Seven tests; on the old site the check fails. Independent review: no High or Medium; its Low note (the label search could run past the menu) is fixed with a test.


## 2026-12-23 · Dependabot: version updates, and its PRs can pass the preview check
Jordan: "can you also check to make sure the appropriate github security / dependabot settings are in place? and put together a plan for us to keep any issues addressed."
1. `.github/dependabot.yml` adds weekly grouped npm updates, monthly updates for the contact service's base image and for the workflow actions. Security updates stay a repo setting.
2. Dependabot's first PR (#17, domutils for two alerts) failed CI only on the preview check, because Dependabot writes its own description. For a PR Dependabot opened, a new `compare` job checks out main only, builds it, and compares it with the branch's built site; a `preview` job that installs no packages then runs the check. Identical output, with only dependency and workflow files changed, passes without a Preview section; any difference still needs one. The independent review found the first version could be fooled: a branch named `dependabot/...` from anyone passed, and the PR's own packages ran in the step that set the answer. Both are closed and tested. The exemption is about what a visitor sees, not whether a package can be trusted; the review of each update still reads it. Changes to the contact service never touch the built pages, so its updates get read on their own. Five new tests; on the old check, three of them fail. Merging stays Jordan's yes.
3. The plan for alerts, response times and the weekly look lives in the monorepo: `tools/monorepo/SECURITY.md`.
