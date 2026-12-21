// Dot glyphs: small 5 by 5 pictures drawn on the mark's grid, so numbers and ideas
// speak the same dot language as the W. Lit dots take the ink of their surface
// (wi11 blue on paper, paper on blue); unlit dots stay faint. Styles: .w11-glyph in the kit.
export const GLYPHS = {
  // digits for steps
  1: ["00100", "01100", "00100", "00100", "01110"],
  2: ["01110", "10001", "00110", "01000", "11111"],
  3: ["11110", "00001", "01110", "00001", "11110"],
  4: ["00010", "00110", "01010", "11111", "00010"],
  5: ["11111", "10000", "11110", "00001", "11110"],
  // pictures
  shop: ["00100", "01010", "11111", "10001", "10101"],       // a roof and a door: shops in the trades
  plant: ["10100", "11010", "11101", "11111", "11111"],      // a sawtooth roof: industrial firms
  group: ["01010", "00000", "10001", "00000", "01110"],      // people around a table: community groups
  build: ["00000", "00001", "00011", "00111", "01111"],      // steps up: advisory
  learn: ["11111", "00000", "10101", "00000", "10101"],      // a board and a room: workshops
  soon: ["10000", "11000", "11100", "11000", "10000"],       // a play mark: coming soon
  shield: ["11111", "10001", "10101", "01010", "00100"],     // trust
  mail: ["11111", "11011", "10101", "10001", "11111"],      // an envelope: following up
  week: ["11111", "00000", "11011", "00000", "11011"],      // a page of lines: the week on one page
  ask: ["11111", "10001", "11111", "01000", "10000"],       // a speech bubble: the usual questions
  look: ["00000", "01110", "11011", "01110", "00000"],      // an eye: show, then tell
  gear: ["01010", "11111", "11011", "11111", "01010"],      // a gear: the tools you already have
  bars: ["00001", "00101", "00101", "10101", "10101"],      // rising bars: the economics
  pin: ["01110", "11011", "11111", "01110", "00100"],       // a map pin: the best place to start
  check: ["00000", "00001", "00010", "10100", "01000"],     // a tick: the keep-or-stop scorecard
  sun: ["00100", "10101", "01110", "10101", "00100"],       // a small sun: a habit for the next morning
  ones: ["10001", "10001", "10001", "10001", "10001"],     // the two ones, both switched on
  w: ["10001", "10001", "10101", "11011", "10001"],          // the mark's W
};

export function dotGlyph(name, { label = "" } = {}) {
  const rows = GLYPHS[name];
  if (!rows) throw new Error(`no dot glyph named ${name}`);
  const p = 12, dots = [];
  rows.forEach((row, r) => [...row].forEach((v, c) => {
    const lit = v === "1";
    dots.push(`<circle class="${lit ? "on" : "off"}" cx="${c * p + p / 2}" cy="${r * p + p / 2}" r="${lit ? 4.4 : 2.6}"/>`);
  }));
  const a11y = label ? `role="img" aria-label="${label}"` : 'aria-hidden="true" focusable="false"';
  return `<svg class="w11-glyph" viewBox="0 0 60 60" ${a11y}>${dots.join("")}</svg>`;
}
