# Legal review (internal)

The privacy notice, terms of use and accessibility statement on wi11iamson.ai are drafts that no lawyer has read yet. The pages don't say so. Jordan (Dec 21, 2026): "can we also remove the public "draft for legal review" label and make an internal note that these are still pending review? i dont think thats a huge risk. we dont have paying clients yet."

Status: each page's front matter has `review: draft`. The privacy notice's waitlist lines (point 5) are new and pending review like the rest. `npm run check` warns about them now and fails once `site.launched` is true. Set `review: reviewed` after the lawyer has read a page.

## Open points for the review
1. The legal name of the business, for the terms ("run by ... ").
2. Which courts handle disputes (the terms only name Minnesota law).
3. How long messages to hello@ are kept (the privacy notice says "as long as we need them ... then delete them").
4. Whether AI tools help sort or draft replies to messages, and under what terms; if so, the privacy notice should say it.
5. The waitlist (added Dec 22, 2026, at Jordan's word about teasers "with an option to join a waitlist"): joining is an email to hello@ with the subject "Waitlist: <product>". The privacy notice now says we keep the address and product name, use them only to say when that product opens, take people off on request, and keep the address until the product is open to everyone. For the lawyer: is that wording enough for a sign-up kept by email, and does a waitlist note count as marketing email (for example under CAN-SPAM, which needs an opt-out and a postal address in commercial messages)?

## When the contact form goes live
The privacy notice switches to the form wording on its own, and `contactFormHost` in `src/_data/site.json` must name who runs the receiver (backlog held-003).
