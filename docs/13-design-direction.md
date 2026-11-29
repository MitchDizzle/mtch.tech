# Design direction and site family

Status: Proposed, November 20, 2026. Suggestions only. Nothing here is decided until
Mitch picks it; confirmed choices move into [12-design-flow.md](12-design-flow.md).

## Why this came up

A "What's new" dialog on another site (rezeroperfect.run) looked a lot like the
Mitchtopia panel, and both share a feel with the SnBxSharp UI that ChatGPT drafted.
When three unrelated projects look alike, the shared parts are usually the defaults
that AI tools and UI kits reach for. Those are the parts to replace.

## What the look-alikes have in common

| Shared trait | Where it is on mtch.tech |
| --- | --- |
| Cinzel for titles. It is the go-to "fantasy" Google font | `--font-display` in `landing.css`; every panel title, heading, card title |
| Small gold uppercase label above the title ("What's new this week") | `panel__banner` |
| Near-black warm card, thin light border, small radius | The plain 2px `--panel-border-*`, a placeholder for the fantasy border |
| Amber accent on dark | `--panel-accent` |
| Small outlined uppercase tags | Project card tags (GAMING, SOFTWARE) |
| Soft blurred colour blobs behind everything | `.bg__blob` placeholder background |
| Plain line icons | Home / About / Projects / Contact tabs |

Already its own: the Breathe Fire wordmark, the clip-path window opening, game UI
living in the DOM, and the planned galaxy/sunset sky. Every suggestion below builds on
those instead of adding more generic chrome.

## Suggestions: make the design its own

Ranked by how much each changes the first impression.

1. **Ship the real frame.** The plain border is the most generic part and it was
   always meant to be temporary (`fantasy-ui-borders.svg`, swap-in block at the end
   of `panel.css`). One ornate frame per page, thinner on phones, per
   [08-static-site.md](08-static-site.md). If the Kenney borders feel stock too,
   draw a small set of corner pieces in the wordmark's style instead.
   *Prototyped November 21, 2026:* `panel_border_008` on every panel, tinted per
   tone. *November 29, 2026:* Mitch picked `panel_border_031` and asked for
   thinner lines ("flair, not blocky"), so the frame is now 031 redrawn with 2px
   lines. Later the same day it gained a fine inner line along each edge and a
   centre diamond on the top and bottom, because the bare long edges made it read
   as a plain box. See [assets/ui-border-map.md](assets/ui-border-map.md) to try
   others.
2. **Retire Cinzel.** Keep a fantasy display face, just not the default one. Try
   panel titles in a few candidates side by side (for example Alegreya SC,
   IM Fell English SC, Almendra SC) and keep the wordmark as the only Breathe Fire.
   Body text stays a plain sans.
3. **Make the banner part of the window.** Instead of a floating gold eyebrow line,
   seat it on the frame: a plaque or tab that breaks the top border (the `plaque`
   style is most of the way there), or a LitRPG system line such as `[ System ]`.
4. **Give tags a meaning.** Replace outlined text tags with domain marks (software,
   games, motorcycles, baking), each a small icon with its own tint. This also
   answers the open `domain` field question in 08.
5. **Ship the sky.** Swap the blobs for the planned galaxy/sunset background
   ([09-background.md](09-background.md)). A few slow rising embers would tie it to
   the Breathe Fire wordmark and to mitchgardner.cv's fire lines. Keep within the
   existing performance rules (no blur filters, low-end tier stays static).
6. **Labels on the nav tabs.** Icon-only tabs are guesswork for new visitors.
   Expanding labels on hover and focus are already planned in
   [10-audit-follow-up.md](10-audit-follow-up.md). *Done on the homepage,
   November 29, 2026:* the tabs show their labels there (`tabLabels` in the panel
   macro). Inner pages still use icons.
7. **If a "What's new" ever appears**, make it in-world: a toast or a "Patch notes"
   window opened from the footer, not a modal with a close X and a
   "never show again" checkbox.

## Suggestions: make mtch.tech feel complete

1. **Write the About page.** `/site/` still says "Placeholder content." It is one of
   four nav tabs. Consider moving it to `/about/` with a redirect from `/site/`.
2. **Fix stale links and labels.** The 404 page's "Simplified site" button goes to
   `/site/`, which is now About. (The homepage "Welcome" title is gone as of
   November 29, 2026, matching 10's note that the panel has no visible title.)
3. **Decide on the blog.** `/blog/` is on the old theme, not in the nav, and has one
   February post describing the old rebuild. Move it onto the panel layout as
   "Writing" with a first real post, or take it down until there is one.
4. **Hide or label the game.** `/play/` is the greybox prototype the docs say to
   replan. Put a short "being rebuilt" panel there until the new plan exists.
5. **Cover the hobbies the homepage promises.** Motorcycles and baking have no
   entries yet. One project or post each is enough; baking can point to mitch.cafe.
6. **Match the experience wording.** "Software engineer of ten years" (homepage and
   About) breaks the rule mitchgardner.cv follows: never one total. Use the
   CareerWork wording, or leave the years out on this site.
7. **Footer and contact.** Two GitHub icons (profile and site source) look like a
   duplicate; label the source link or move it to Credits. Add the "Portfolio" link
   to mitchgardner.cv from its plan, and mitch.cafe once it is live.
8. **Feeds and previews.** An RSS or Atom feed for projects and posts, plus the
   social preview image from 10.

## The site family

| Site | Job | Feel |
| --- | --- | --- |
| mtch.tech (Mitchtopia) | Games, hobbies, stream tools, the game | Night, embers, fantasy windows |
| mitchgardner.cv | Résumé and case studies for employers | Daylight paper, plain, fire lines as accent |
| mitch.cafe | Small sub-site pointed off mtch.tech; baked-goods labels point here | 16-bit fantasy: pixel art, warm, easy to read on a phone |

### Keep the same on all three

- Eleventy 3 and Nunjucks, NFO hosting, GitHub Actions FTP deploy, the same
  `.htaccess` hardening.
- Project entry format and `npm run sync` for shared entries.
- Writing rules: plain words, no em or en dashes, straight quotes, the CareerWork
  experience wording.
- One warm accent family: the amber accent and the fire gradient tokens
  (`--fire-1` to `--fire-5`) from mitchgardner.cv.
- One body typeface. mitchgardner.cv uses Source Sans 3; mtch.tech could use it
  for body text too, so only the display faces differ.
- Footer links each site to the others once. Each site has its own `contact@`.
- Reduced-motion respected everywhere; mitchgardner.cv also has a motion toggle.

### Keep different

- Display face and surface: Mitchtopia keeps the fantasy panel, mitchgardner.cv stays
  plain serif on paper, mitch.cafe goes fully 16-bit.
- The Breathe Fire wordmark stays on mtch.tech only.

## mitch.cafe notes

Mitch's direction, November 21, 2026: a 16-bit fantasy theme. A small site, not
much content; labels on cookies and other baked goods will point to it.

- Domain is owned and empty (CareerWork FACTS.md, November 11, 2026). Same hosting
  pattern as the others.
- **Labels come first.** Whatever a label links to (a QR code or a typed address)
  has to be a stable URL that loads fast on a phone in a kitchen or at a table:
  what it is, ingredients, allergens, when it was baked. Pick the URL pattern before
  printing labels, since printed links can't be changed (for example
  `mitch.cafe/cookies/brown-butter/`).
- **Shares the pixel frame with mtch.tech.** The Kenney borders are CC0, so they
  are fine on a site connected to selling. To keep the two apart: mitch.cafe can go
  further into 16-bit (filled `panel_*` styles, a pixel font for headings, small
  sprites for each bake, a cream or parchment surface), while mtch.tech keeps smooth
  type and night colours with only the frame in pixels.
- **Readability still wins.** Ingredients and allergens stay in a plain body face
  at a comfortable size; pixel type is for headings and labels only.
- **Licence:** Breathe Fire III is non-commercial. Labels on baked goods that are
  sold count as commercial use, so mitch.cafe needs a commercial licence or a
  different wordmark. The same check applies to any pixel font picked for it.
- The bakery ordering system in [00-vision.md](00-vision.md) could live here later;
  not planned for now.

## Open questions

- Is mitch.cafe a folder of mtch.tech (same repo and deploy) or a separate repo
  like mitchgardner.cv?
- What does a label link to: one page per bake, or one menu page?
- Which display face replaces Cinzel on mtch.tech, if any?
