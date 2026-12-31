// Select existing Node test suites from the actual Git diff; default to full on uncertainty.
const fs = require('node:fs');
const path = require('node:path');
const {execFileSync, spawnSync} = require('node:child_process');
const root = path.resolve(__dirname, '..');
const git = (...args) => execFileSync('git', args, {cwd:root, encoding:'utf8', maxBuffer:32*1024*1024});
const groups = ['memory-line','aquarium','auction','cards','derby','dice','draw','escape','helper','line','music','robots','shapes','shift','toybox','words'];
const aliases = {'sand-art':'helper','sand-monument':'helper'};
const group = name => groups.find(g => name === g || name.startsWith(g+'-'));
const gameGroup = file => {
  const m = /^games\/([a-z0-9-]+)\.html$/.exec(file);
  return m && (aliases[m[1]] || (groups.includes(m[1]) ? m[1] : null));
};
const testGroup = file => group(path.basename(file).replace(/\.(?:test\.)?cjs$/, ''));
const canonical = o => o && typeof o === 'object'
  ? Array.isArray(o) ? o.map(canonical) : Object.fromEntries(Object.keys(o).sort().map(k=>[k,canonical(o[k])]))
  : o;
const same = (a,b) => JSON.stringify(canonical(a)) === JSON.stringify(canonical(b));
const omit = (o, keys) => Object.fromEntries(Object.entries(o).filter(([k])=>!keys.includes(k)));
function manifestChanges(before, after) {
  const a=JSON.parse(before), b=JSON.parse(after);
  if (!same(omit(a,['version','generatedAt','items']),omit(b,['version','generatedAt','items']))) return null;
  if (!Array.isArray(a.items)||!Array.isArray(b.items)||!same(a.items.map(i=>i.id),b.items.map(i=>i.id))) return null;
  const changed=[];
  for (let i=0;i<a.items.length;i++) {
    const x=a.items[i],y=b.items[i];
    const strip = v => ({...omit(v,['version','notes','revision','files']),files:v.files.map(f=>f.split('?')[0])});
    if (!same(strip(x),strip(y))) return null; // structural metadata / file dependency changes
    if (!same(x,y)) {
      const g=gameGroup(y.url);
      if (!g) return null;
      changed.push(g);
    }
  }
  return changed;
}
function versionOnly(before, after) {
  const re=/^const SW_VERSION = "[^"\r\n]+";$/m;
  return re.test(before)&&re.test(after)&&before.replace(re,'const SW_VERSION = "";')===after.replace(re,'const SW_VERSION = "";');
}
function select(changed, read, suiteFiles) {
  const affected=new Set();
  const full = reason => ({mode:'full',reason,groups:[],files:suiteFiles});
  try {
    for(const file of changed) {
      const g=gameGroup(file);
      if(g) {affected.add(g);continue;}
      if(file==='offline-manifest.json') {
        const targets=manifestChanges(read(file,'base'),read(file,'head'));
        if(targets===null)return full('Shared offline manifest structure changed');
        targets.forEach(x=>affected.add(x));continue;
      }
      if(file==='service-worker.js') {
        if(!versionOnly(read(file,'base'),read(file,'head')))return full('Service worker logic changed');
        continue;
      }
      if(/^(?:README\.md|AGENTS\.md|LICENSE|\.gitignore|Waiting_Music_THIRD_PARTY_NOTICES\.md)$/.test(file))continue;
      if(/^assets\/(?:lolo-takuen-banner|waiting-game-banner)\.png$/.test(file)||/^icons\/(?:icon(?:-192|-512)?\.(?:svg|png)|maskable\.svg|apple-touch-icon\.png)$/.test(file))continue;
      const testTarget=/^tests\/(?:browser\/|fixtures\/)?[^/]+$/.test(file)&&testGroup(file);
      if(testTarget){affected.add(testTarget);continue;}
      return full('Shared or unclassified change: '+file);
    }
    // Unclassified tests are common checks and run for every change.
    const files=suiteFiles.filter(f=>!testGroup(f)||affected.has(testGroup(f)));
    return {mode:'targeted',reason:'Only release metadata, documentation, assets or affected game suites changed',groups:[...affected].sort(),files};
  } catch {return full('Unable to classify changes safely');}
}
function main() {
  const files=fs.readdirSync(path.join(root,'tests')).filter(f=>f.endsWith('.test.cjs')).sort().map(f=>'tests/'+f);
  const [base,head]=process.argv.slice(2).filter(a=>!a.startsWith('--'));
  let plan={mode:'full',reason:'Manual run or missing base/head',groups:[],files};
  if (!process.argv.includes('--full') && /^[0-9a-f]{40}$/i.test(base||'') && /^[0-9a-f]{40}$/i.test(head||'') && !/^0+$/.test(base)) {
    try {
      const changed=git('diff','--no-renames','--name-only','-z',base,head).split('\0').filter(Boolean);
      plan=select(changed,(file,side)=>git('show',(side==='base'?base:head)+':'+file),files);
    } catch {plan.reason='Git diff unavailable; full test fallback';}
  }
  console.log('Test scope: '+plan.mode+' — '+plan.reason);
  console.log('Affected game groups: '+(plan.groups.join(', ')||'(none / full)'));
  console.log('Node test files ('+plan.files.length+'/'+files.length+'): '+plan.files.join(', '));
  if(process.argv.includes('--list'))return;
  if(!plan.files.length)throw Error('No test suites found');
  const run=spawnSync(process.execPath,['--test',...plan.files],{cwd:root,stdio:'inherit'});
  if(run.error)throw run.error;
  process.exitCode=run.status??1;
}
if(require.main===module)main();
module.exports={select,manifestChanges,versionOnly,gameGroup,testGroup};
