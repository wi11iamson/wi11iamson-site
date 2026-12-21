import { HtmlBasePlugin } from "@11ty/eleventy";
import { dotField, dotMorph } from "./lib/dot-field.js";
import { dotGlyph } from "./lib/dot-glyphs.js";

// wi11iamson site. Plain HTML pages built from the wi11iamson design kit (src/assets/kit).
// PATH_PREFIX lets the same source deploy to a project Pages URL (/repo-name/) or a custom domain (/).
export default function (eleventyConfig) {
  eleventyConfig.addPlugin(HtmlBasePlugin);

  eleventyConfig.addPassthroughCopy({ "src/assets": "assets" });
  eleventyConfig.addPassthroughCopy({ "src/assets/marks/favicon.ico": "favicon.ico" });
  eleventyConfig.addPassthroughCopy({ "src/static": "/" });
  // IBM Plex, self-hosted so the site makes no third-party requests (Open Font License).
  for (const family of ["sans", "mono"]) {
    eleventyConfig.addPassthroughCopy({
      [`node_modules/@fontsource/ibm-plex-${family}/files/ibm-plex-${family}-latin-{300,400,500,600}-normal.woff2`]: "assets/fonts",
      [`node_modules/@fontsource/ibm-plex-${family}/LICENSE`]: `assets/fonts/LICENSE-ibm-plex-${family}.txt`,
    });
  }

  // The dot field, the site's signature visual (see lib/dot-field.js).
  eleventyConfig.addShortcode("dotField", (size = 9, w = true) => dotField({ size, w }));
  // A wide, faint field for blue bands: paper dots, the W lit in paper.
  eleventyConfig.addShortcode("dotBand", (rows = 7, cols = 15) => dotField({ size: rows, cols, cls: "w11-dot-field--band" }));
  // Dot glyphs: 5 by 5 pictures on the mark's grid (see lib/dot-glyphs.js).
  // A dot field that changes images (DOTS.md, "Changing images"); assets/dot-morph.js plays it.
  eleventyConfig.addShortcode("dotMorph", (frames, play = "story", size = 7, cls = "") =>
    dotMorph({ size, frames: String(frames).split(","), play, cls }));
  // A field drawn from whole-grid frames (src/_data/finder.json); assets/finder.js picks the frame.
  eleventyConfig.addShortcode("dotFrames", (sets, size = 9, id = "", cls = "") =>
    dotMorph({ size, sets, play: "pick", id, cls }));
  eleventyConfig.addShortcode("glyph", (name, label = "") => `<span class="w11-glyph-box">${dotGlyph(String(name), { label })}</span>`);

  // A short headline keeps its last two words together, so no word sits alone on the last line
  // (text-wrap: balance can't help when the two ways to break are equally ragged).
  eleventyConfig.addFilter("keepLast", (text) => {
    const words = String(text ?? "").trim().split(/ +/);
    return words.length < 3 ? words.join(" ") : words.slice(0, -1).join(" ") + "\u00a0" + words[words.length - 1];
  });

  // Release notes (RELEASE-NOTES.md): a readable date, and a note line with only **bold** and https links.
  const MONTHS = "Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec".split(" ");
  eleventyConfig.addFilter("niceDate", (iso) => {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso));
    return m ? `${MONTHS[+m[2] - 1]} ${+m[3]}, ${m[1]}` : String(iso);
  });
  eleventyConfig.addFilter("noteInline", (text) => String(text ?? "")
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;")
    .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
    .replace(/\[([^\]]+)\]\((https:\/\/[^\s)]+)\)/g, '<a href="$2">$1</a>'));

  // The wordmark, inline: lowercase, mono, only the two ones in wi11 blue.
  eleventyConfig.addShortcode("wm", () =>
    '<span class="w11-wordmark w11-inline"><span aria-hidden="true">wi<b>11</b>iamson</span><span class="w11-visually-hidden">williamson</span></span>');

  return {
    dir: { input: "src", includes: "_includes", data: "_data", output: "_site" },
    pathPrefix: process.env.PATH_PREFIX || "/",
    templateFormats: ["njk", "html"],
    htmlTemplateEngine: "njk",
  };
}
