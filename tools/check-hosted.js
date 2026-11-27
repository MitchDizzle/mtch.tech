// Guards the games' folders (mtch.tech/<folder>/).
//
// Every game in src/_data/games.json with a "hosted" repo lives in its own
// folder that this site's deploy must never touch. The FTP upload only
// deletes files it uploaded itself, so a sibling folder is safe unless this
// site starts building a page at the same path. This fails the build if it
// does, and if a hosted folder is missing from HOSTED_GAME in src/.htaccess
// (returning players would keep an old build for a year).
//
// Run after the build: node tools/check-hosted.js (docs/hosting-other-repos.md)
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const { games } = JSON.parse(fs.readFileSync(path.join(root, 'src/_data/games.json'), 'utf8'));
const htaccess = fs.readFileSync(path.join(root, 'src/.htaccess'), 'utf8');
const site = path.join(root, '_site');

let problems = 0;
for (const game of games.filter((g) => g.hosted)) {
  const folder = game.url.replace(/^\/|\/$/g, '');
  if (!/^[a-z0-9-]+$/.test(folder)) {
    console.error(`${game.title}: url "${game.url}" should be one folder, like /conduit/`);
    problems++;
    continue;
  }
  if (fs.existsSync(path.join(site, folder))) {
    console.error(`${game.title}: this site builds _site/${folder}/, which is ${game.hosted}'s folder. Move the page.`);
    problems++;
  }
  if (!htaccess.includes(`SetEnvIf Request_URI "^/${folder}/" HOSTED_GAME`)) {
    console.error(`${game.title}: add  SetEnvIf Request_URI "^/${folder}/" HOSTED_GAME  to src/.htaccess`);
    problems++;
  }
}
if (problems) process.exit(1);
console.log(`Hosted folders ok: ${games.filter((g) => g.hosted).map((g) => g.url).join(' ')}`);
