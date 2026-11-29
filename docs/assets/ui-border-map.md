# UI border map

Source: `fantasy-ui-borders.svg` in the repo root, Kenney's Fantasy UI Borders
(CC0, credited on /credits/). The sheet is not shipped; `npm run frame` cuts the
one style in use into `panel.css`.

![All 32 outline styles, numbered](ui-borders-preview.png)

## What is on the sheet

Every piece is a group with a readable id. Each panel is 48 x 48 source pixels and
splits into 16-pixel thirds for nine-slice use.

| Ids | What |
| --- | --- |
| `panel_border_000` to `_031` | Outline only (top right block). **These suit the site's panels** |
| `panel_000` to `_031` | The same 32 shapes, filled solid (top left block) |
| `panel_transparent_*` | The same shapes with a half-transparent fill or edge (bottom blocks) |
| `divider_000` to `_005` | Horizontal rules with an end cap |
| `divider_fade_000` to `_005` | The same rules fading out at one end |

Within each block, numbering runs right to left and bottom to top. The preview
above shows the outline styles in number order.

## In use

- **Panels:** `panel_border_031`, a small square knot on each corner with a key
  turn where the edge lines meet it, plus a stud inside each corner.
- **Thin lines:** the sheet draws every line 2 source pixels thick, which reads
  as blocky. `npm run frame` redraws the same pattern with 1-source-pixel lines
  through the middle of each cell, so the shape and spacing match the sheet
  but it reads as line work. Lone pixels become small square studs.
- **Size:** 2 CSS pixels per source pixel (`--frame-px`). The corner is 32px,
  the lines are 2px and land on whole pixels, so they stay crisp on normal and
  high-density screens.
- **Long edges:** a fine 1px inner line runs 3px inside each edge line, from
  one corner turn to the next, and a small diamond with a dot sits at the top
  and bottom centre (it matches the diamond on the footer rule). Both edge
  lines stop short of the diamond. Without these the corners were the only
  detail, and on a wide panel the frame read as a plain box with specks.
- **Colour:** `--panel-frame-color`, warm bronze; each tone uses its own accent.
- **Clearance:** the script reports how far the ornament reaches into the panel
  (`--frame-reach`), and panel side padding never drops below that plus 0.5rem,
  so titles, banners and buttons never touch the corners. Toasts also keep
  their last line clear of the bottom diamond (`--frame-mid-depth`).

## Trying another style

```powershell
npm run frame -- panel_border_003
```

```powershell
npm run frame -- panel_border_031 --line 0.75
```

```powershell
npm run frame -- panel_border_008 --line source
```

- `--line` sets the thickness in source pixels. Below 1 the lines get finer
  but go soft on normal-density screens. `--line source` keeps the original
  pixel art.
- `--plain` leaves out the inner line and centre diamonds (they are always
  left out with `--line source`).
- Considered and not taken (November 29, 2026): corners 1.5 times bigger. It
  read well on desktop but pushed text about 11px further in on every side.
- The script refuses styles whose edges are patterned (020, 025), since edges
  stretch, and refuses thin lines for 013, which has solid blocks.
- Where the outer corner steps inward (002, 006, 014, 018, 019, 021, 022, 023)
  the panel's square surface shows past the step. The rest fit as they are.
- Running `npm run frame` with no arguments rebuilds the frame in use.
