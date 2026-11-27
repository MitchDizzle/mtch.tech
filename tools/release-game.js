// Points a hosted game at a commit of its repo: sets its "ref" in
// src/_data/games.json. Commit and push that, and the deploy uploads just that
// game (no site build). docs/hosting-other-repos.md has the setup.
//
//   node tools/release-game.js conduit           newest commit on the game's main branch
//   node tools/release-game.js conduit 1a2b3c4   a given commit (or tag)
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const [folder, wanted = 'HEAD'] = process.argv.slice(2);
if (!folder) stop('Name the game by its folder: node tools/release-game.js conduit');

const file = path.join(__dirname, '../src/_data/games.json');
const data = JSON.parse(fs.readFileSync(file, 'utf8'));
const game = data.games.find((g) => g.url.replace(/^\/|\/$/g, '') === folder);
if (!game || !game.hosted || !game.deploy) stop(`No game at /${folder}/ with "hosted" and "deploy" in games.json`);

let commit;
try {
  commit = JSON.parse(execFileSync('gh', ['api', `repos/${game.hosted}/commits/${wanted}`,
    '--jq', '{sha: .sha, msg: (.commit.message | split("\\n")[0])}'], { encoding: 'utf8' }));
} catch (e) {
  stop(`Couldn't find ${wanted} in ${game.hosted}`);
}

if (game.ref === commit.sha) {
  console.log(`/${folder}/ is already at ${commit.sha.slice(0, 7)} (${commit.msg})`);
  process.exit(0);
}
const was = game.ref ? game.ref.slice(0, 7) : 'nothing';
game.ref = commit.sha;
// Same layout as the file: two-space indent, a blank line after _comment.
fs.writeFileSync(file, JSON.stringify(data, null, 2).replace(/^ {2}"games"/m, '\n  "games"') + '\n');
console.log(`/${folder}/: ${was} -> ${commit.sha.slice(0, 7)} (${commit.msg})`);
console.log(`Commit and push, e.g.: git commit -am "Release ${game.title} ${commit.sha.slice(0, 7)}: ${commit.msg}"`);

function stop(msg) { console.error(msg); process.exit(1); }
