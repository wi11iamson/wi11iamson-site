# Contact receiver

**On hold (Dec 21).** Jordan: "leave it as the email option, and we'll address this when we get hosting setup." No host is chosen yet (Azure, Google Cloud, Cloudflare and Namecheap hosting were weighed). The steps below are written for Azure; on another host only the mail sender (`acsSend`) and these steps change. Until `contactEndpoint` is set, the site shows the email link only.

Receives the contact form on wi11iamson.ai and emails each note to hello@wi11iamson.ai, with a reply-to the visitor. It keeps nothing: no database, no files, and no form contents in its logs. No form service and no dependencies.

## What it checks
- Only https://wi11iamson.ai may post (browser Origin), and the preflight answers that site only.
- A hidden spam trap: a filled one is told "sent" and nothing goes out.
- Five notes per address per ten minutes; bodies over 20 KB are cut off.
- Required name, a real-looking email, a message; interest must be one of the form's choices; lengths capped; control characters and line breaks stripped from one-line fields.

`npm test` runs the tests (each promise above has one).

## Settings
| Variable | Meaning |
|---|---|
| `ALLOWED_ORIGINS` | Sites that may post, comma-separated. Default `https://wi11iamson.ai` |
| `SITE_URL` | Where the thanks page lives. Default `https://wi11iamson.ai` |
| `MAIL_TO` | Default `hello@wi11iamson.ai` |
| `MAIL_FROM` | A sender on the domain verified in Azure Communication Services, e.g. `DoNotReply@mail.wi11iamson.ai` |
| `ACS_ENDPOINT` | `https://<name>.communication.azure.com` |

Mail goes through Azure Communication Services Email, signed in with the container app's managed identity, so there is no key to store.

## Deploying (Jordan's steps, in his Azure)
1. A resource group of its own, e.g. `rg-wi11iamson-forms`.
2. Azure Communication Services with an Email Communication Service; add the domain (a subdomain such as `mail.wi11iamson.ai` keeps it apart from hello@'s own mail) and add the DNS records it gives at Namecheap; connect the domain to the Communication Services resource.
3. A Container App from this folder (`az containerapp up --source .`), ingress external, port 8080, scale 0 to 1, with a system-assigned managed identity given a role on the Communication Services resource that allows sending email (check Azure's docs for the narrowest one).
4. A custom domain `forms.wi11iamson.ai` on the container app (a CNAME and TXT record at Namecheap, free managed certificate).
5. Set `contactEndpoint` in the site's `src/_data/site.json` to `https://forms.wi11iamson.ai/contact`, then merge. Until then the site shows the email link only.

Cost: not checked yet. The container app can scale to zero and email is billed per message; check Azure's pricing pages before you set it up.
