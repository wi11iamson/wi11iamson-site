// The waitlist: one email, nothing else. Jordan (Dec 22): "we should start thinking of teasing something
// exciting to drive a little bit of fomo, with an option to join a waitlist", and contact stays an email link
// until hosting is chosen ("leave it as the email option"). So joining is a mailto with the product's name in
// the subject: no form, no service, nothing stored by the site. The same pattern ships in the monorepo's
// product-bootstrap kit (launch/waitlist.html), so every spin-off brand starts with it.
export const SUBJECT_PREFIX = "Waitlist: ";
export const LABEL = "Join the waitlist";
// Caring urgency, not hype (Jordan, Dec 21: "Not pushy, but a kind of caring urgency to ensure they dont get
// left behind"). The one line under the teaser; no countdowns, no "spots left".
export const NUDGE = "Be first to try them with your team.";

export const subject = (product) => `${SUBJECT_PREFIX}${product}`;
export const body = (product) => `Please add me to the waitlist for ${product}.`;

// mailto:address?subject=...&body=... with every part percent-encoded (spaces as %20, never "+", which mail
// apps show as a plus sign).
export function waitlistHref(address, product) {
  if (!/^[^\s@<>"]+@[^\s@<>"]+\.[a-z]{2,}$/i.test(String(address || ""))) throw new Error(`waitlist needs an email address, got "${address}"`);
  if (!String(product || "").trim()) throw new Error("waitlist needs a product name");
  const p = String(product).trim();
  return `mailto:${address}?subject=${encodeURIComponent(subject(p))}&body=${encodeURIComponent(body(p))}`;
}
