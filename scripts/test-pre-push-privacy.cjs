// Disposable Git fixture; no GitHub writes or authentication.
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const assert = require('node:assert/strict');
const {execFileSync, spawnSync} = require('node:child_process');
const dir = fs.mkdtempSync(path.join(os.tmpdir(),'waiting-game-guard-'));
const url = 'https://github.com/TDFlll/Waiting-Game.git';
const email = '289674266+TDFlll@users.noreply.github.com';
const env = {...process.env};
for(const key of Object.keys(env)) if (/^GIT_(AUTHOR|COMMITTER|CONFIG|DIR|WORK_TREE|INDEX_FILE)/.test(key)) delete env[key];
const git = (...args) => execFileSync('git',args,{cwd:dir,env,encoding:'utf8',stdio:['ignore','pipe','pipe']}).trim();
const commit = (label,overrides={}) => execFileSync('git',['-c','commit.gpgsign=false','commit','--allow-empty','-qm',label],{cwd:dir,env:{...env,...overrides},stdio:'pipe'});
const head = () => git('rev-parse','HEAD');
let count = 0;
function check(label,base,tip,expected,{remote='origin',target=url,ref='refs/heads/main'}={}) {
  const result = spawnSync(process.execPath,[path.join(dir,'scripts/pre-push-privacy.cjs'),remote,target],{cwd:dir,env,input:'refs/heads/main '+tip+' '+ref+' '+base+'\n',encoding:'utf8'});
  assert.equal(result.status===0,expected,label+'\n'+result.stderr);
  console.log('PASS: '+label); count++;
}
try {
  git('init','-q','-b','main');
  git('config','user.name','TDFlll'); git('config','user.email',email);
  fs.mkdirSync(path.join(dir,'scripts'));
  for(const file of ['check-privacy.cjs','pre-push-privacy.cjs']) fs.copyFileSync(path.join(__dirname,file),path.join(dir,'scripts',file));
  git('add','scripts'); commit('baseline'); const base=head();
  commit('anonymous'); const good=head();
  check('both anonymous',base,good,true);
  check('unchanged ref',good,good,true);
  commit('wrong author',{GIT_AUTHOR_EMAIL:'author@example.invalid'});
  check('incorrect author',base,head(),false);
  git('reset','--hard',good);
  commit('wrong committer',{GIT_COMMITTER_EMAIL:'committer@example.invalid'});
  check('incorrect committer',base,head(),false);
  commit('anonymous latest');
  check('incorrect earlier commit despite clean latest',base,head(),false);
  git('reset','--hard',good);
  commit('other anonymous address',{GIT_AUTHOR_EMAIL:'123+other@users.noreply.github.com'});
  check('wrong noreply address',base,head(),false);
  git('reset','--hard',good);
  commit('wrong name',{GIT_COMMITTER_NAME:'Unexpected'});
  check('incorrect committer name',base,head(),false);
  check('different remote',base,good,false,{target:'https://github.com/example/other.git'});
  check('different ref',base,good,false,{ref:'refs/heads/testing'});
  check('non-fast-forward',good,base,false);
  check('new branch', '0'.repeat(40),good,false);
  check('branch deletion',good,'0'.repeat(40),false);
  git('reset','--hard',good);
  // Construct a synthetic prohibited address at runtime, not in this file.
  fs.writeFileSync(path.join(dir,'fixture.txt'),'contact: test@'+'synthetic.'+'invalid\n');
  git('add','fixture.txt'); commit('synthetic prohibited contact');
  check('prohibited content',base,head(),false);
  console.log(count+' privacy guard tests passed; no remote used.');
} finally { fs.rmSync(dir,{recursive:true,force:true}); }
