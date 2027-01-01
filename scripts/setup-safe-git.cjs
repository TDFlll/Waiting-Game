// Set up local-only Git identity and hook configuration for this checkout.
const fs = require('node:fs');
const path = require('node:path');
const {execFileSync} = require('node:child_process');
const root = path.resolve(__dirname,'..');
const git = (...args) => execFileSync('git',args,{cwd:root,encoding:'utf8',stdio:['ignore','pipe','pipe']}).trim();
try {
  if (fs.realpathSync(git('rev-parse','--show-toplevel')) !== fs.realpathSync(root)) throw Error('Unexpected repository root');
  const urls = git('remote','get-url','--push','--all','origin').split(/\r?\n/);
  if (urls.length !== 1 || urls[0] !== 'https://github.com/TDFlll/Waiting-Game.git') throw Error('Unexpected push destination');
  let hooksPath = '';
  try { hooksPath = git('config','--get','core.hooksPath'); } catch(e) { if(e.status!==1) throw e; }
  if (hooksPath && hooksPath !== '.githooks') throw Error('Existing hooks configuration; review manually');
  const oldHook = git('rev-parse','--git-path','hooks/pre-push');
  if (!hooksPath && fs.existsSync(path.resolve(root,oldHook))) throw Error('Existing pre-push hook; review manually');
  if (!fs.existsSync(path.join(root,'.githooks','pre-push'))) throw Error('Missing pre-push hook');
  git('config','--local','user.name','TDFlll');
  git('config','--local','user.email','289674266+TDFlll@users.noreply.github.com');
  git('config','--local','user.useConfigOnly','true');
  git('config','--local','core.hooksPath','.githooks');
  console.log('Repository-local identity and pre-push hook configured. No credentials were created.');
} catch(err) {
  console.error('Setup stopped: '+(err.status!==undefined ? 'Git configuration check failed' : err.message));
  process.exitCode = 1;
}
