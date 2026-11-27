// Decides what a deploy uploads, so a push only pays for what it changed.
// Runs first in .github/workflows/deploy.yml; writes two outputs:
//
//   site   "true" if the site needs building and uploading
//   games  the games to upload: [{ repo, folder, dir, ref }]
//
// A push compares with the commit before it:
//   - a game goes up when its entry in src/_data/games.json changed (a new
//     "ref" is the usual one: that's how a game is released);
//   - the site is built only when something else changed. A push that only
//     moves a game's ref skips the site build altogether.
// Run workflow (by hand): game empty = the site and every game; game set =
// that game only. If the comparison can't be made, everything goes up.
//
// docs/hosting-other-repos.md has the whole setup.
const fs = require('fs');
const { execFileSync } = require('child_process');

const { EVENT, BEFORE, AFTER, ONLY = '', REPO, GITHUB_OUTPUT } = process.env;
const FILE = 'src/_data/games.json';
// The same as paths-ignore in the workflow: changes here don't touch the site.
const NOT_SITE = [/^\.claude\//, /^[^/]+\.md$/, /^docs\//, /^stream-control\//, /^tools\/(plan-deploy|release-game)\.js$/];

const gh = (...args) => execFileSync('gh', args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
const deployable = (games) => games.filter((g) => g.hosted && g.deploy);
const folderOf = (g) => g.url.replace(/^\/|\/$/g, '');
const shape = (g) => ({ repo: g.hosted, folder: folderOf(g), dir: g.deploy, ref: g.ref || '' });
const withoutRefs = (games) => JSON.stringify(games.map(({ ref, ...rest }) => rest));

const now = JSON.parse(fs.readFileSync(FILE, 'utf8')).games;
let site = true;
let games = deployable(now);

if (EVENT === 'workflow_dispatch' && ONLY) {
  site = false;
  games = games.filter((g) => folderOf(g) === ONLY);
  if (!games.length) fail(`No game with folder "${ONLY}" and a deploy entry in ${FILE}`);
} else if (EVENT === 'push' && BEFORE && !/^0+$/.test(BEFORE)) {
  try {
    const files = JSON.parse(gh('api', `repos/${REPO}/compare/${BEFORE}...${AFTER}`, '--jq', '[.files[].filename]'));
    let before = [];
    try {
      before = JSON.parse(Buffer.from(gh('api', `repos/${REPO}/contents/${FILE}?ref=${BEFORE}`, '--jq', '.content'), 'base64').toString('utf8')).games;
    } catch (e) { /* no games.json then: every game is new */ }

    const otherFiles = files.filter((f) => f !== FILE && !NOT_SITE.some((re) => re.test(f)));
    site = otherFiles.length > 0 || withoutRefs(before) !== withoutRefs(now);
    const old = new Map(deployable(before).map((g) => [g.url, JSON.stringify(shape(g))]));
    games = games.filter((g) => old.get(g.url) !== JSON.stringify(shape(g)));
    console.log(`Changed: ${files.join(', ') || 'nothing'}`);
  } catch (e) {
    console.log(`::notice::Couldn't compare with ${BEFORE}, so everything goes up.`);
  }
}

// A game needs a ref to know which version to serve, and a public repo:
// this workflow's token can't read private ones.
games = games.filter((g) => {
  if (!g.ref) return note(`${g.title} has no "ref" in ${FILE}, so it wasn't uploaded.`);
  try { gh('api', `repos/${g.hosted}`, '--silent'); return true; }
  catch (e) { return note(`${g.hosted} is private (or missing), so it wasn't uploaded. Make it public to deploy it from here.`); }
}).map(shape);

console.log(`Site: ${site ? 'build and upload' : 'unchanged, skipped'}`);
console.log(`Games: ${games.map((g) => `/${g.folder}/ at ${g.ref.slice(0, 7)}`).join(', ') || 'none'}`);
fs.appendFileSync(GITHUB_OUTPUT, `site=${site}\ngames=${JSON.stringify(games)}\n`);

function note(msg) { console.log(`::notice::${msg}`); return false; }
function fail(msg) { console.log(`::error::${msg}`); process.exit(1); }
