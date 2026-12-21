// Makes a copy of the built site whose links are all relative, so it can be opened
// from any folder or private preview host (no server, no custom domain).
// Usage: node scripts/make-preview.mjs _site _preview
import { cpSync, rmSync, readdirSync, statSync, readFileSync, writeFileSync } from "node:fs";
import { join, dirname, relative, resolve, posix } from "node:path";

const [src, out] = [resolve(process.argv[2] || "_site"), resolve(process.argv[3] || "_preview")];
rmSync(out, { recursive: true, force: true });
cpSync(src, out, { recursive: true });
const prefix = (process.env.PATH_PREFIX || "/").replace(/\/?$/, "/");
const pages = [];
(function walk(d) { for (const f of readdirSync(d)) { const p = join(d, f); statSync(p).isDirectory() ? walk(p) : p.endsWith(".html") && pages.push(p); } })(out);

for (const page of pages) {
  const fromDir = relative(out, dirname(page)).split("\\").join("/");
  let html = readFileSync(page, "utf8").replace(/(\s(?:href|src)=")\/(?!\/)([^"]*)"/g, (_, attr, path) => {
    if (prefix !== "/" && ("/" + path).startsWith(prefix)) path = ("/" + path).slice(prefix.length);
    let [p, hash] = path.split("#");
    if (p === "" || p.endsWith("/")) p += "index.html";
    let rel = posix.relative(fromDir || ".", p) || "index.html";
    return `${attr}${rel}${hash !== undefined ? "#" + hash : ""}"`;
  });
  html = html.replace(/<link rel="canonical"[^>]*>\n?/, "");
  writeFileSync(page, html);
}
console.log(`preview written to ${relative(process.cwd(), out)} (${pages.length} pages)`);
