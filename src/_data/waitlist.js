// The Products menu's waitlist (lib/waitlist.js). Products aren't named in public until they're ready
// (AGENTS.md), so the site's waitlist is for wi11iamson's products as a whole: site.json waitlistProduct.
import { readFileSync } from "node:fs";
import { waitlistHref, subject, LABEL, NUDGE } from "../../lib/waitlist.js";

const site = JSON.parse(readFileSync(new URL("./site.json", import.meta.url)));

export default function () {
  const product = site.waitlistProduct;
  return { product, subject: subject(product), href: waitlistHref(site.contactEmail, product), label: LABEL, nudge: NUDGE };
}
