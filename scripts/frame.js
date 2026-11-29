#!/usr/bin/env node
/* Panel frame generator.

   Cuts one border from the Kenney sheet (fantasy-ui-borders.svg) into the
   nine-slice pieces the panel frame uses, and writes them into panel.css
   between the "frame:generated" markers as CSS custom properties.

     npm run frame                                -> the site's frame (below)
     npm run frame -- panel_border_014            -> try another style
     npm run frame -- panel_border_031 --line 0.75  -> thinner or thicker lines
     npm run frame -- panel_border_031 --line source  -> the original blocky art

   Style names are the group ids in the sheet; docs/assets/ui-border-map.md
   says which is which. Only the panel_border_* styles (outline, no fill)
   suit the panel, because the panel paints its own translucent surface.

   Thin lines: the sheet draws every line one grid cell (2 source pixels)
   thick. By default the script redraws the same pattern as fine lines along
   the middle of each cell, so the ornament keeps its shape and spacing but
   reads as line work instead of chunky pixels. --line is the thickness in
   source pixels (one source pixel is --frame-px on screen).

   Why custom properties and not image files: the frame is a CSS mask, so it
   takes its colour from the panel and every tone retints it with no extra
   files. Data URIs keep it to zero extra requests, and because they live in
   panel.css the existing cache-busting hash covers them. */

"use strict";

const fs = require("fs");
const path = require("path");

const root = path.join(__dirname, "..");
const sheetFile = path.join(root, "fantasy-ui-borders.svg");
const cssFile = path.join(root, "src", "assets", "css", "panel.css");
const START = "/* frame:generated:start";
const END = "/* frame:generated:end */";

/* The site's frame. `npm run frame` with no arguments rebuilds this one. */
const DEFAULT_STYLE = "panel_border_031";
const DEFAULT_LINE = "1";

/* Extra detail on the long edges, in source pixels: a fine inner line this
   far inside the edge line, and a small diamond at the top and bottom
   centre (it echoes the diamond on the footer rule). --plain leaves both
   out. */
const INNER_GAP = 1.5;
const DIAMOND_RADIUS = 3;

let style = DEFAULT_STYLE;
let lineArg = DEFAULT_LINE;
let plain = false;
const args = process.argv.slice(2);
for (let i = 0; i < args.length; i++) {
  if (args[i] === "--line") lineArg = args[++i];
  else if (args[i] === "--plain") plain = true;
  else style = args[i];
}
if (!/^panel_border_\d{3}$/.test(style)) {
  fail(`"${style}" is not a panel_border_NNN style. See docs/assets/ui-border-map.md.`);
}
const thin = lineArg !== "source";
const thinLine = Number(lineArg);
if (thin && !(thinLine > 0)) fail(`--line takes a number of source pixels, or "source".`);
// The extras are drawn as thin lines, so they only go with the thin redraw.
const extras = thin && !plain;

const sheet = fs.readFileSync(sheetFile, "utf8");

/* The sheet places each named piece as:
     <g id="panel_border_008" transform="..."><g transform="matrix(1,0,0,1,0,0)">
       <use xlink:href="#Symbol_N_0_Layer0_0_FILL"/>
   and defines the shape once as <g id="Symbol_N_0_Layer0_0_FILL"><path d="..."/>. */
const placed = new RegExp(
  `<g id="${style}"[^>]*>\\s*<g transform="matrix\\(\\s*([^)]*)\\)\\s*">\\s*<use xlink:href="#([^"]+)"`
).exec(sheet);
if (!placed) fail(`No piece named ${style} in the sheet.`);
if (placed[1].replace(/\s+/g, "") !== "1,0,0,1,0,0") {
  fail(`${style} is transformed inside the sheet; this script expects it unrotated.`);
}

const symbol = new RegExp(`<g id="${placed[2]}">([\\s\\S]*?)</g>`).exec(sheet);
if (!symbol) fail(`Symbol ${placed[2]} for ${style} is missing.`);
const d = [...symbol[1].matchAll(/\bd="([^"]*)"/g)].map((m) => m[1]).join(" ");
const pathData = d.replace(/\s+/g, " ").trim();

/* --- Geometry -------------------------------------------------------------
   The paths are absolute M/L/Z polygons with non-zero fill, so a winding
   test per unit cell is enough to read the shape without a renderer. */

const polygons = [];
let current = null;
const tokens = pathData.match(/[MLZ]|-?\d+(?:\.\d+)?/g);
let command = null;
for (let i = 0; i < tokens.length; ) {
  const t = tokens[i];
  if (t === "M" || t === "L" || t === "Z") {
    command = t;
    i += 1;
    if (t === "Z") current = null;
    continue;
  }
  const point = [Number(t), Number(tokens[i + 1])];
  i += 2;
  if (command === "M" || !current) {
    current = [point];
    polygons.push(current);
    command = "L";
  } else {
    current.push(point);
  }
}

function filled(x, y) {
  let winding = 0;
  for (const poly of polygons) {
    for (let i = 0; i < poly.length; i++) {
      const [x1, y1] = poly[i];
      const [x2, y2] = poly[(i + 1) % poly.length];
      if (y1 <= y) {
        if (y2 > y && cross(x1, y1, x2, y2, x, y) > 0) winding++;
      } else if (y2 <= y && cross(x1, y1, x2, y2, x, y) < 0) {
        winding--;
      }
    }
  }
  return winding !== 0;
}

function cross(x1, y1, x2, y2, x, y) {
  return (x2 - x1) * (y - y1) - (x - x1) * (y2 - y1);
}

const xs = polygons.flat().map((p) => p[0]);
const ys = polygons.flat().map((p) => p[1]);
const minX = Math.min(...xs);
const minY = Math.min(...ys);
const size = Math.max(...xs) - minX;
if (size !== Math.max(...ys) - minY || size % 3 !== 0) {
  fail(`${style} is ${size} units wide; expected a square that splits into thirds.`);
}
const slice = size / 3;

/* Edges are stretched, so every row of the top band (and every column of the
   left band) must be the same all the way along. A patterned edge would
   smear; refuse it rather than ship a distorted frame. */
for (let row = 0; row < slice; row++) {
  const y = minY + row + 0.5;
  const first = filled(minX + slice + 0.5, y);
  for (let col = slice; col < slice * 2; col++) {
    if (filled(minX + col + 0.5, y) !== first) {
      fail(`${style} has a patterned edge, which would distort when stretched.`);
    }
  }
}
for (let col = 0; col < slice; col++) {
  const x = minX + col + 0.5;
  const first = filled(x, minY + slice + 0.5);
  for (let row = slice; row < slice * 2; row++) {
    if (filled(x, minY + row + 0.5) !== first) {
      fail(`${style} has a patterned edge, which would distort when stretched.`);
    }
  }
}

/* How far the edges can tuck under the corners without changing the picture:
   the corner columns next to the edge that match the edge exactly. A small
   overlap hides the hairline seam that fractional sizes can leave where an
   edge meets a corner (125% and 150% display scaling, odd panel heights). */
function sameColumn(x1, x2, yFrom) {
  for (let row = 0; row < slice; row++) {
    const y = yFrom + row + 0.5;
    if (filled(x1 + 0.5, y) !== filled(x2 + 0.5, y)) return false;
  }
  return true;
}
function sameRow(y1, y2, xFrom) {
  for (let col = 0; col < slice; col++) {
    const x = xFrom + col + 0.5;
    if (filled(x, y1 + 0.5) !== filled(x, y2 + 0.5)) return false;
  }
  return true;
}
const MAX_OVERLAP = 1;
let overlap = MAX_OVERLAP;
for (let k = 1; k <= MAX_OVERLAP; k++) {
  const ok =
    sameColumn(minX + slice - k, minX + slice, minY) &&                 // top, left end
    sameColumn(minX + slice * 2 - 1 + k, minX + slice * 2 - 1, minY) && // top, right end
    sameColumn(minX + slice - k, minX + slice, minY + slice * 2) &&     // bottom, left end
    sameColumn(minX + slice * 2 - 1 + k, minX + slice * 2 - 1, minY + slice * 2) &&
    sameRow(minY + slice - k, minY + slice, minX) &&                    // left, top end
    sameRow(minY + slice * 2 - 1 + k, minY + slice * 2 - 1, minX) &&    // left, bottom end
    sameRow(minY + slice - k, minY + slice, minX + slice * 2) &&        // right, top end
    sameRow(minY + slice * 2 - 1 + k, minY + slice * 2 - 1, minX + slice * 2);
  if (!ok) {
    overlap = k - 1;
    break;
  }
}

/* Where the outermost edge line starts (outset) and how thick it is (line),
   measured down the middle of the top edge. The panel's surface starts at
   that line so nothing shows outside the frame. */
const midX = minX + size / 2 + 0.5;
let outset = 0;
while (outset < slice && !filled(midX, minY + outset + 0.5)) outset++;
let line = 0;
while (outset + line < slice && filled(midX, minY + outset + line + 0.5)) line++;
if (outset === slice) fail(`${style} has no edge line.`);

/* --- Cell grid -------------------------------------------------------------
   The art is drawn on a grid of cells: the largest step every coordinate is
   a multiple of (2 source pixels on this sheet). */

const gcd = (p, q) => (q ? gcd(q, p % q) : p);
const cell = polygons
  .flat()
  .flatMap(([x, y]) => [x - minX, y - minY])
  .reduce((g, v) => gcd(g, Math.abs(v)), 0);
const n = size / cell;
const grid = [];
for (let r = 0; r < n; r++) {
  grid.push([]);
  for (let c = 0; c < n; c++) {
    grid[r].push(filled(minX + (c + 0.5) * cell, minY + (r + 0.5) * cell));
  }
}

/* How far the corner ornament reaches into the panel, from the frame's
   outer edge: the innermost filled cell of the top-left corner, leaving out
   the edge lines themselves. Panel content keeps clear of it. */
const edgeCell = Math.floor(outset / cell);
let reachCell = -1;
for (let r = 0; r < n / 3; r++) {
  for (let c = 0; c < n / 3; c++) {
    if (grid[r][c] && r !== edgeCell && c !== edgeCell) reachCell = Math.max(reachCell, c, r);
  }
}
let reach = (reachCell + 1) * cell;

/* --- Thin lines ----------------------------------------------------------
   Draw each straight run of filled cells as a thin bar through the cell
   centres. Bars overlap at joins, so corners stay square. A cell that is not
   part of any run is a lone dot; it becomes a small square stud, a little
   heavier than the line so it still reads. */

let drawData = pathData;
let rendering = "crispEdges";
let gap = 0;
let midDepth = 0;
let midTop = "";
let midBottom = "";
if (thin) {
  if (thinLine >= cell) fail(`--line ${thinLine} is not thinner than the ${cell}-pixel source line.`);
  for (let r = 0; r + 1 < n; r++) {
    for (let c = 0; c + 1 < n; c++) {
      if (grid[r][c] && grid[r][c + 1] && grid[r + 1][c] && grid[r + 1][c + 1]) {
        fail(`${style} has solid blocks, so it can't be redrawn as thin lines. Use --line source.`);
      }
    }
  }

  const round = (v) => Math.round(v * 1000) / 1000;
  const centre = (i) => i * cell + cell / 2;
  const rects = [];
  const rect = (x0, y0, x1, y1) =>
    rects.push(
      `M${round(minX + x0)} ${round(minY + y0)}L${round(minX + x1)} ${round(minY + y0)}` +
        `L${round(minX + x1)} ${round(minY + y1)}L${round(minX + x0)} ${round(minY + y1)}Z`
    );
  const inRun = grid.map((row) => row.map(() => false));
  const half = thinLine / 2;

  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      if (!grid[r][c] || (c > 0 && grid[r][c - 1])) continue;
      let end = c;
      while (end + 1 < n && grid[r][end + 1]) end++;
      if (end === c) continue;
      for (let k = c; k <= end; k++) inRun[r][k] = true;
      rect(centre(c) - half, centre(r) - half, centre(end) + half, centre(r) + half);
    }
  }
  for (let c = 0; c < n; c++) {
    for (let r = 0; r < n; r++) {
      if (!grid[r][c] || (r > 0 && grid[r - 1][c])) continue;
      let end = r;
      while (end + 1 < n && grid[end + 1][c]) end++;
      if (end === r) continue;
      for (let k = r; k <= end; k++) inRun[k][c] = true;
      rect(centre(c) - half, centre(r) - half, centre(c) + half, centre(end) + half);
    }
  }
  const stud = Math.min(cell, thinLine * 2) / 2;
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      if (grid[r][c] && !inRun[r][c]) {
        rect(centre(c) - stud, centre(r) - stud, centre(c) + stud, centre(r) + stud);
      }
    }
  }

  /* Fine inner line, half the weight of the edge line, running parallel to
     each edge between the points where the edge line meets the corner
     ornament. It gives the long edges some body without making them heavy. */
  if (extras) {
    const er = edgeCell;
    let startC = n >> 1;
    while (startC > 0 && grid[er][startC - 1]) startC--;
    let startR = n >> 1;
    while (startR > 0 && grid[startR - 1][er]) startR--;
    const t = thinLine / 2;
    const at = centre(er) + half + INNER_GAP;
    const x0 = centre(startC) - half;
    const y0 = centre(startR) - half;
    rect(x0, at, size - x0, at + t);
    rect(x0, size - at - t, size - x0, size - at);
    rect(at, y0, at + t, size - y0);
    rect(size - at - t, y0, size - at, size - y0);

    /* Centre diamond, drawn on its own so it is never stretched. It sits
       across both lines, which stop short of it (see --frame-gap). */
    const dc = centre(er) + 2;
    const r = DIAMOND_RADIUS;
    const k = thinLine * 0.75 * Math.SQRT2; // outline weight, along the diagonal
    const dot = thinLine * 0.75;
    const diamond = (cy) => {
      const p = (pts) => "M" + pts.map(([x, y]) => `${round(x)} ${round(y)}`).join("L") + "Z";
      return (
        p([[0, cy - r], [r, cy], [0, cy + r], [-r, cy]]) +
        p([[0, cy - r + k], [-r + k, cy], [0, cy + r - k], [r - k, cy]]) +
        p([[0, cy - dot], [dot, cy], [0, cy + dot], [-dot, cy]])
      );
    };
    gap = r + 1;
    midDepth = dc + r;
    midTop = diamond(dc);
    midBottom = diamond(slice - dc);
  }

  drawData = rects.join("");
  rendering = "geometricPrecision";
  // The edge line now runs through the middle of its cell.
  outset = round(outset + (cell - thinLine) / 2);
  line = thinLine;
  // Thin lines are anti-aliased, so where an edge tucked under a corner its
  // soft pixels would be painted twice and show as a bright tick. Butt the
  // pieces together instead; at whole-pixel corner sizes they meet cleanly.
  overlap = 0;
  if (reachCell >= 0) reach = round(centre(reachCell) + Math.max(half, stud));
}

/* --- Pieces --------------------------------------------------------------
   Each piece is the whole shape with a cropped viewBox. preserveAspectRatio
   none lets the edge pieces stretch; corners are always drawn square. */

const a = minX;
const b = minX + slice;
const c = minX + slice * 2;
const s = slice;
const pieces = {
  tl: [a, a, s, s],
  tr: [c, a, s, s],
  bl: [a, c, s, s],
  br: [c, c, s, s],
  top: [b, a, s, s],
  bottom: [b, c, s, s],
  left: [a, b, s, s],
  right: [c, b, s, s],
};

/* The frame's bars overlap at joins, so it fills nonzero (overlaps stay
   solid). The diamond is an outline with a dot in it, so it fills evenodd. */
function dataUri(box, d = drawData, rule = "nonzero") {
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${box.join(" ")}" ` +
    `preserveAspectRatio="none" shape-rendering="${rendering}">` +
    (d ? `<path fill-rule="${rule}" d="${d}"/>` : "") +
    `</svg>`;
  const encoded = svg
    .replace(/"/g, "'")
    .replace(/%/g, "%25")
    .replace(/#/g, "%23")
    .replace(/</g, "%3C")
    .replace(/>/g, "%3E");
  return `url("data:image/svg+xml,${encoded}")`;
}

const lines = [
  `${START} -- written by scripts/frame.js (npm run frame). Do not edit by hand.`,
  `   Style: ${style} from fantasy-ui-borders.svg (Kenney, CC0), ` +
    (thin ? `redrawn with ${line}-source-pixel lines. */` : `original pixel art. */`),
  ":root {",
  `  --frame-slice: ${slice};    /* corner size, in source pixels */`,
  `  --frame-outset: ${outset};   /* source pixels outside the edge line */`,
  `  --frame-line: ${line};     /* edge line thickness, in source pixels */`,
  `  --frame-overlap: ${overlap};  /* source pixels each edge tucks under a corner */`,
  `  --frame-reach: ${reach};   /* source pixels the corner ornament reaches in */`,
  `  --frame-gap: ${gap};     /* source pixels from the centre to where the long edges stop */`,
  `  --frame-mid-depth: ${midDepth}; /* source pixels the centre diamonds reach in */`,
  ...Object.entries(pieces).map(([name, box]) => `  --frame-${name}: ${dataUri(box)};`),
  `  --frame-mid-top: ${dataUri([-gap, 0, gap * 2 || 1, slice], midTop, "evenodd")};`,
  `  --frame-mid-bottom: ${dataUri([-gap, 0, gap * 2 || 1, slice], midBottom, "evenodd")};`,
  "}",
  END,
];

const css = fs.readFileSync(cssFile, "utf8");
const from = css.indexOf(START);
const to = css.indexOf(END);
if (from === -1 || to === -1 || to < from) {
  fail(`Markers not found in ${path.relative(root, cssFile)}. Add "${START} */" and "${END}" first.`);
}
const next = css.slice(0, from) + lines.join("\n") + css.slice(to + END.length);
fs.writeFileSync(cssFile, next);

console.log(`Frame set to ${style}${thin ? " (thin lines)" : ""}: slice ${slice}, outset ${outset}, line ${line}, overlap ${overlap}, reach ${reach}${extras ? ", inner line and centre diamonds" : ""}.`);

function fail(message) {
  console.error(`frame: ${message}`);
  process.exit(1);
}
