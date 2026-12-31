const {test}=require('node:test');
const assert=require('node:assert/strict');
const {select}=require('../scripts/run-release-tests.cjs');
const suites=['tests/cards-effects.test.cjs','tests/helper-d6.test.cjs','tests/helper-split-display.test.cjs','tests/memory-line.test.cjs','tests/line-cpu.test.cjs','tests/privacy-check.test.cjs','tests/offline-release.test.cjs','tests/display-settings.test.cjs'];
const manifest={version:'old',generatedAt:'old',core:['index.html'],items:[{id:'helper',url:'games/helper.html',files:['games/helper.html','games/sand-art.html?v=109'],version:'v1.09',revision:'old',notes:'old'}]};
const next=structuredClone(manifest);
next.version='new';next.items[0].version='v1.10';next.items[0].revision='new';next.items[0].files[1]='games/sand-art.html?v=110';
const oldWorker='const SW_VERSION = "old";\nconst logic=true;';
const newWorker='const SW_VERSION = "new";\nconst logic=true;';
const read=(file,side)=>file==='offline-manifest.json'?JSON.stringify(side==='base'?manifest:next):side==='base'?oldWorker:newWorker;
test('helper and sand update with routine version bumps selects only helper and common suites',()=>{
  const p=select(['games/helper.html','games/sand-art.html','games/sand-monument.html','README.md','offline-manifest.json','service-worker.js'],read,suites);
  assert.equal(p.mode,'targeted');assert.deepEqual(p.groups,['helper']);assert.deepEqual(p.files,suites.filter(f=>/helper-|privacy-|offline-|display-/.test(f)));
});
test('multiple games and harness changes select their own suites, not similarly named games',()=>{
  const p=select(['games/memory-line.html','tests/cards-harness.cjs'],read,suites);
  assert.deepEqual(p.groups,['cards','memory-line']);assert.ok(p.files.includes('tests/memory-line.test.cjs'));assert.ok(!p.files.includes('tests/line-cpu.test.cjs'));
});
test('shared changes and unclassified paths trigger the full suite',()=>{
  for(const f of ['index.html','content/game-descriptions.json','offline-manager.js','scripts/run-release-tests.cjs','.github/workflows/release-check.yml','games/new-game.html','tests/new-shared.test.cjs'])assert.equal(select([f],read,suites).mode,'full');
});
test('nontrivial worker and manifest structure changes, unreadable comparison, all trigger full',()=>{
  assert.equal(select(['service-worker.js'],(_,side)=>side==='base'?oldWorker:newWorker.replace('true','false'),suites).mode,'full');
  assert.equal(select(['offline-manifest.json'],(_,side)=>JSON.stringify(side==='base'?manifest:{...next,core:['new.html']}),suites).mode,'full');
  assert.equal(select(['offline-manifest.json'],()=>{throw Error('missing')},suites).mode,'full');
});
test('docs and known banner assets only run common tests; existing game without a suite still runs common tests',()=>{
  for(const paths of [['README.md','assets/lolo-takuen-banner.png'],['games/aquarium.html']]){
    const p=select(paths,read,suites);assert.equal(p.mode,'targeted');assert.deepEqual(p.files,suites.filter(f=>/privacy-|offline-|display-/.test(f)));
  }
});
