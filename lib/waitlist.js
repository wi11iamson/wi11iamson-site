// The waitlist: one email, nothing else. Joining is a mailto with the product's name in the subject: no form,
// no service, nothing stored by the site.
export const SUBJECT_PREFIX = "Waitlist: ";
export const LABEL = "Join the waitlist";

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
