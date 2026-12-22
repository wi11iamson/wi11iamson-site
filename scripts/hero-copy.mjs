// The home page hero, in Jordan's words (Dec 22, 2026). Pinned so a later change can't quietly
// bring back the old question ("Where should your business start with AI?") or reword his lines.
// Changing these needs his say-so: update this file, the page and the release notes together.
export const HERO = {
  headline: "Practical AI for real work.",
  subheadline: "Get the most out of your AI solutions and tools—starting small, with your people in charge.",
};
export const OLD_HERO = ["Where should your business start with AI?", "Practical help for any business"];

const text = (s) => s.replace(/<[^>]+>/g, "").replace(/&mdash;|&#8212;/g, "—").replace(/&amp;/g, "&").replace(/\s+/g, " ").trim();

// home: the built home page's HTML; llms: the built llms.txt. Returns a list of failures.
export function checkHero(home, llms) {
  const fails = [];
  const h1 = home.match(/<h1\b[^>]*>([\s\S]*?)<\/h1>/);
  if (!h1 || text(h1[1]) !== HERO.headline) fails.push(`home page headline is "${h1 ? text(h1[1]) : "(none)"}", expected "${HERO.headline}"`);
  const lead = home.match(/<\/h1>\s*<p\b[^>]*>([\s\S]*?)<\/p>/);
  if (!lead || text(lead[1]) !== HERO.subheadline) fails.push(`home page subheadline is "${lead ? text(lead[1]) : "(none)"}", expected "${HERO.subheadline}"`);
  const desc = home.match(/<meta name="description" content="([^"]*)">/);
  if (!desc || !text(desc[1]).includes(HERO.subheadline)) fails.push("home page description doesn't carry the hero subheadline");
  for (const old of OLD_HERO) if (text(home).includes(old)) fails.push(`home page still says the old hero line "${old}"`);
  if (llms !== undefined && !llms.includes(HERO.subheadline)) fails.push("llms.txt's Home line doesn't carry the hero subheadline");
  return fails;
}
