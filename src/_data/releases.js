// Release log data: the site's own RELEASE-NOTES.md, then any public product notes in releases/.
import { readFileSync, readdirSync, existsSync } from "node:fs";
import { parse, toProduct } from "../../lib/release-notes.js";

export default function () {
  const root = new URL("../../", import.meta.url);
  const pkg = JSON.parse(readFileSync(new URL("package.json", root)));
  const notes = new URL("RELEASE-NOTES.md", root);
  // A missing file is reported by npm run check; the build itself carries on with an empty log.
  const text = existsSync(notes) ? readFileSync(notes, "utf8") : "# wi11iamson.ai release notes\n";
  const products = [toProduct("website", parse(text), { current: pkg.version })];
  const dir = new URL("releases/", root);
  if (existsSync(dir)) for (const f of readdirSync(dir).filter((f) => f.endsWith(".md") && f !== "README.md").sort()) {
    products.push(toProduct(f.replace(/\.md$/, ""), parse(readFileSync(new URL(f, dir), "utf8"))));
  }
  const order = new Map(products.map((p, i) => [p.id, i]));
  const entries = products.flatMap((p) => p.releases.map((r) => ({ product: p, ...r })))
    .sort((a, b) => (b.date.localeCompare(a.date)) || (order.get(a.product.id) - order.get(b.product.id)));
  return { products, entries, sections: ["New", "Improved", "Fixed", "Heads up"] };
}
