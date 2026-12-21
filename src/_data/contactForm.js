// The contact form's settings. The form posts to our own receiver (services/contact), set in
// site.json contactEndpoint once it's running in Azure. Until then the Contact page shows the plain
// email link only, so merging sends nothing anywhere. A preview build (CONTACT_FORM_PREVIEW=1) draws
// the form with no action and its button off, so it can't send even without JavaScript.
import { readFileSync } from "node:fs";

const site = JSON.parse(readFileSync(new URL("./site.json", import.meta.url)));

export default function () {
  const endpoint = String(site.contactEndpoint || "").trim();
  const preview = process.env.CONTACT_FORM_PREVIEW === "1" && !endpoint;
  return { endpoint, preview, on: Boolean(endpoint) || preview };
}
