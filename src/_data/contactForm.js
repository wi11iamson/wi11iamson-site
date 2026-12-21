// The contact form's settings, from site.json, with one switch for private previews.
// The form shows only when an endpoint is set (Jordan's step: sign up with the provider and
// paste the form's address into site.json contactForm.endpoint), or in a preview build
// (CONTACT_FORM_PREVIEW=1), where the form is drawn but never sends anything.
// Until then the Contact page keeps the plain email link, so merging this sends nothing.
import { readFileSync } from "node:fs";

const site = JSON.parse(readFileSync(new URL("./site.json", import.meta.url)));

export default function () {
  const cfg = site.contactForm || {};
  const endpoint = String(cfg.endpoint || "").trim();
  const preview = process.env.CONTACT_FORM_PREVIEW === "1" && !endpoint;
  return {
    provider: cfg.provider || "",
    providerUrl: cfg.providerUrl || "",
    endpoint: preview ? "#preview" : endpoint,
    preview,
    on: Boolean(endpoint) || preview,
  };
}
