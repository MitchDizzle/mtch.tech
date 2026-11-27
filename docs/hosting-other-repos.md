# Hosting other repos in folders of mtch.tech

Games and small apps live in their own repos and deploy themselves into a
folder here: `mtch.tech/itdungeon/`, `mtch.tech/conduit/`. This page is the
setup for a new one, and why the site's own deploy can't wipe them.

## Why every repo still has its own secrets

GitHub has no account-wide secrets for Actions. Organization secrets exist,
but on the free plan they don't reach private repos, and it would mean moving
the repos into an organization. Reusable workflows don't help either: the
secrets always come from the repo that runs them.

So each repo gets its own copy, and the copying is one command:

- The real values live in one file in your user profile, `~\.mtch\ftp.env`,
  never in a repo.
- `tools/connect-repo.ps1 <owner/repo>` sends that file to the repo as
  secrets (`gh secret set -f`). Nothing is printed.
- Which folder a repo deploys to isn't a secret. It's written in that repo's
  workflow, after the shared root: `server-dir: ${{ secrets.FTP_MTCH_DIR }}conduit/`.

After an FTP password change: update the file, then
`tools/connect-repo.ps1 -All` (every `hosted` repo in `src/_data/games.json`),
and update this repo's own `FTP_PASSWORD` secret.

| Secret | Value |
| --- | --- |
| `FTP_SERVER`, `FTP_USERNAME`, `FTP_PASSWORD` | The same login this repo uses |
| `FTP_MTCH_DIR` | mtch.tech's folder on the server, ending in `/` (this repo's `FTP_SERVER_DIR`) |

## Adding a new one

1. In the new repo, copy `.github/workflows/deploy.yml` from
   [MitchDizzle/Conduit](https://github.com/MitchDizzle/Conduit) and change
   `FOLDER` (and `local-dir` if the build lands somewhere else).
2. `.\tools\connect-repo.ps1 MitchDizzle/<repo>` from this repo.
3. Here: add the game to `src/_data/games.json` with `"hosted": "MitchDizzle/<repo>"`,
   and a `SetEnvIf Request_URI "^/<folder>/" HOSTED_GAME` line to `src/.htaccess`.
4. Push the new repo. Its own deploy uploads the folder.

## Why this site's deploy doesn't wipe the folders

The FTP upload (SamKirkland/FTP-Deploy-Action) keeps a list of what it
uploaded, `.ftp-deploy-sync-state.json`, in the folder it deploys to. Each
deploy compares the new build with that list: it uploads what changed and
deletes only files on the list that aren't in the build any more. Files it
never uploaded (another repo's folder) are never on its list. That's how
`/itdungeon/`, uploaded by hand on 2026-11-15, survived this site's deploys
after it.

Each hosted repo keeps its own list inside its own folder, so the repos don't
touch each other either.

Two ways it could still go wrong, and what stops them:

- **This site builds a page at a hosted folder's path.** The upload would
  then write over the game's files. `tools/check-hosted.js` runs after the
  build and stops the deploy if `_site/` has any hosted folder.
- **Someone turns on `dangerous-clean-slate`.** That option deletes
  everything under `server-dir`, all hosted folders included. Never set it
  in this repo's workflow.
