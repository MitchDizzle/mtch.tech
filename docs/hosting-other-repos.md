# Hosting other repos in folders of mtch.tech

Games and small apps live in their own repos and are played from a folder
here: `mtch.tech/itdungeon/`, `mtch.tech/conduit/`. This page is how they get
uploaded, how to add one, and why the site's own deploy can't wipe them.

## The FTP keys stay in this repo only

GitHub has no account-wide secrets for Actions, and organization secrets
don't reach private repos on the free plan. So rather than copy the keys into
every game repo, this repo uploads the games itself. Its workflow already has
the keys; the game repos have none.

Each game is one entry in `src/_data/games.json`:

```json
{
  "title": "Conduit",
  "url": "/conduit/",
  "hosted": "MitchDizzle/Conduit",
  "deploy": "public/",
  "ref": "ab3a0d0357dd996d968cade61124b6c9514d6373"
}
```

- `url` is the folder here.
- `hosted` is the game's repo. It has to be public: this workflow can't read
  private repos, and skips them with a notice.
- `deploy` is the folder in that repo that gets uploaded, ending in `/`. Only
  files are copied; nothing from the game repo runs here. A game without
  `deploy` (IT Dungeon) is uploaded some other way.
- `ref` is the game's commit that's live. Nothing else in the game repo
  matters until `ref` moves to it.

## Releasing a game

Push the game's repo, then point mtch.tech at it:

```powershell
node tools/release-game.js conduit            # newest commit on the game's main
node tools/release-game.js conduit 1a2b3c4    # or a given commit or tag
git commit -am "Release Conduit 1a2b3c4: <what changed>"
git push
```

That's the whole release, and a cheap one. The deploy starts with a short
`plan` job (`tools/plan-deploy.js`) that compares the push with the commit
before it:

| The push changed | Site build | Games uploaded |
| --- | --- | --- |
| Only a game's `ref` | skipped | that game |
| Site files (and no `ref`) | yes | none |
| Both | yes | the games whose `ref` moved |
| Only docs, `*.md`, `.claude/` | no run at all | none |

A game upload fetches one commit of its repo and sends only the files that
changed, so it takes seconds.

By hand: the Actions tab, "Build and Deploy", Run workflow. Type a game's
folder (`conduit`) to upload just that game at its `ref`; leave it empty for
the site and every game.

A push to a game repo uploads nothing by itself, and that's on purpose: the
game repo has no keys, and what's live only changes when mtch.tech says so.

## Adding a new one

1. Make the game's repo public, with the playable files in one folder.
2. Add its entry to `src/_data/games.json`, as above, then
   `node tools/release-game.js <folder>` to fill in `ref`.
3. Add a `SetEnvIf Request_URI "^/<folder>/" HOSTED_GAME` line to
   `src/.htaccess`, so returning players get new uploads instead of a
   year-old cache.
4. Push. The deploy uploads the site and the new game.

`tools/check-hosted.js` stops the deploy if step 3 is missing.

## Why this site's deploy doesn't wipe the folders

The FTP upload (SamKirkland/FTP-Deploy-Action) keeps a list of what it
uploaded, `.ftp-deploy-sync-state.json`, in the folder it deploys to. Each
deploy compares the new build with that list: it uploads what changed and
deletes only files on the list that aren't in the build any more. Files it
never uploaded (a game's folder) are never on its list. That's how
`/itdungeon/`, uploaded by hand on 2026-11-15, survived this site's deploys
after it.

Each game is uploaded into its own folder with its own list, so the games
don't touch each other or the site either.

Two ways it could still go wrong, and what stops them:

- **The site builds a page at a game's path.** The site upload would then
  write over the game's files. `tools/check-hosted.js` runs after the build
  and stops the deploy if `_site/` has any hosted folder.
- **Someone turns on `dangerous-clean-slate`.** That option deletes
  everything under `server-dir`, every game folder included. Never set it in
  this repo's workflow.
