# Legal review (internal)

The privacy notice, terms of use and accessibility statement on wi11iamson.ai are drafts that no lawyer has read yet. The pages don't say so. Jordan (Dec 21, 2026): "can we also remove the public "draft for legal review" label and make an internal note that these are still pending review? i dont think thats a huge risk. we dont have paying clients yet."

Status: each page's front matter has `review: draft`. `npm run check` warns about them now and fails once `site.launched` is true. Set `review: reviewed` after the lawyer has read a page.

## Open points for the review
1. The legal name of the business, for the terms ("run by ... ").
2. Which courts handle disputes (the terms only name Minnesota law).
3. How long messages to hello@ are kept (the privacy notice says "as long as we need them ... then delete them").
4. Whether AI tools help sort or draft replies to messages, and under what terms; if so, the privacy notice should say it.

## When the contact form goes live
The privacy notice switches to the form wording on its own, and `contactFormHost` in `src/_data/site.json` must name who runs the receiver (backlog held-003).
