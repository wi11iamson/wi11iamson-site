import { GLYPHS } from "./dot-glyphs.js";
// The dot field: the mark's five by five W, set in the middle of a larger grid of dots.
// The field's dots fade in from the center out, then the W's dots light in wi11 blue, once.
// Styles and the reduced-motion rule live in the design kit (.w11-dot-field).
const W = [ // the mark's W, row by row (1 = lit)
  [1, 0, 0, 0, 1],
  [1, 0, 0, 0, 1],
  [1, 0, 1, 0, 1],
  [1, 1, 0, 1, 1],
  [1, 0, 0, 0, 1],
];

export function dotField({ size = 9, pitch = 40, label = "", w = true, cols = size, cls = "" } = {}) {
  const off = Math.round(pitch * 0.23 * 10) / 10;
  const on = Math.round(pitch * 0.38 * 10) / 10;
  const start = (size - 5) / 2;
  const cstart = (cols - 5) / 2;
  const mid = (size - 1) / 2;
  const cmid = (cols - 1) / 2;
  const vw = cols * pitch, vh = size * pitch;
  const dots = [];
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < cols; c++) {
      const wr = r - start, wc = c - cstart;
      const lit = w && wr >= 0 && wr < 5 && wc >= 0 && wc < 5 && W[wr][wc] === 1;
      const ring = Math.max(Math.abs(r - mid), Math.abs(c - cmid));
      const d = lit ? 8 + (4 - wr) : ring;
      const cx = c * pitch + pitch / 2, cy = r * pitch + pitch / 2;
      dots.push(`<circle class="${lit ? "on" : "off"}" cx="${cx}" cy="${cy}" r="${lit ? on : off}" style="--d:${d}"/>`);
    }
  }
  const a11y = label ? `role="img" aria-label="${label}"` : 'aria-hidden="true" focusable="false"';
  return `<svg class="w11-dot-field${cls ? " " + cls : ""}" viewBox="0 0 ${vw} ${vh}" ${a11y}>${dots.join("")}</svg>`;
}

// A morphing dot field: one grid whose dots switch on and off to change from one image to
// the next (DOTS.md, "Changing images"). Every dot is drawn at the lit size; unlit dots are
// scaled down by CSS, so a change only touches transform and fill. frames are glyph names
// from dot-glyphs.js (or "off"), each set in the middle of the grid. A story is drawn on its
// last frame and a pointing field on its first, so either reads without JavaScript;
// js/dot-morph.js plays the rest.

// sets, when given, are the frames as lists of lit dot numbers (row by row from the top left),
// for pictures drawn on the whole grid rather than one glyph in the middle.
export function dotMorph({ size = 7, cols = size, pitch = 40, frames = ["w"], sets: given = null, play = "story", label = "", cls = "", id = "" } = {}) {
  const on = Math.round(pitch * 0.38 * 10) / 10;
  const start = (size - 5) / 2, cstart = (cols - 5) / 2;
  const sets = given || frames.map((name) => {
    if (name === "off") return [];
    const rows = GLYPHS[name];
    if (!rows) throw new Error(`no dot glyph named ${name}`);
    const lit = [];
    for (let r = 0; r < size; r++) for (let c = 0; c < cols; c++) {
      const gr = r - start, gc = c - cstart;
      if (gr >= 0 && gr < 5 && gc >= 0 && gc < 5 && rows[gr][gc] === "1") lit.push(r * cols + c);
    }
    return lit;
  });
  const startAt = play === "story" ? sets.length - 1 : 0;
  const first = new Set(sets[startAt]);
  const dots = [];
  for (let r = 0; r < size; r++) for (let c = 0; c < cols; c++) {
    const i = r * cols + c;
    dots.push(`<circle class="${first.has(i) ? "on" : "off"}" cx="${c * pitch + pitch / 2}" cy="${r * pitch + pitch / 2}" r="${on}"/>`);
  }
  const a11y = label ? `role="img" aria-label="${label}"` : 'aria-hidden="true" focusable="false"';
  return `<svg${id ? ` id="${id}"` : ""} class="w11-dot-field w11-dot-morph${cls ? " " + cls : ""}" viewBox="0 0 ${cols * pitch} ${size * pitch}" data-frames='${JSON.stringify(sets)}' data-play="${play}" data-frame="${startAt}" ${a11y}>${dots.join("")}</svg>`;
}
