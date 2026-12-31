const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.join(__dirname,'..'),entries=JSON.parse(fs.readFileSync(path.join(root,'content/game-descriptions.json'),'utf8'));
const decode=s=>s.replace(/&#10;/g,'\n').replace(/&quot;/g,'"').replace(/&#39;/g,"'").replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&amp;/g,'&');
test('all sixteen TOP descriptions and info dialogs preserve the edited text and line breaks',()=>{
 const html=fs.readFileSync(path.join(root,'index.html'),'utf8'),cards=[...html.matchAll(/<article class="game-card"[^>]*>[\s\S]*?<\/article>/g)].map(m=>m[0]);assert.equal(entries.length,16);
 for(const e of entries){const card=cards.find(h=>h.includes('data-url="games/'+e.id+'.html"'));assert.ok(card,e.id);assert.equal(decode(card.match(/<div class="desc">([\s\S]*?)<\/div>/)[1].replace(/<br>/g,'\n')),e.overview);assert.equal(decode(card.match(/data-info="([^"]*)"/)[1]),e.name.replace(/^waiting /i,'')+'|'+e.summary)}
});
test('every standalone game embeds four matching rule sections without an external rules dependency',()=>{
 for(const e of entries){const html=fs.readFileSync(path.join(root,'games',e.id+'.html'),'utf8'),code=html.match(/<script data-wg-rule-sections>([\s\S]*?)<\/script>/)[1];new vm.Script(code);const config=JSON.parse(code.match(/const content=(.*);/)[1]);assert.deepEqual(config.sections,e.sections);assert.deepEqual(config.sections.map(s=>s.heading),['目的','勝利条件','進行手順','攻略のポイント']);assert.match(html,/#wgTextRules p\{[^}]*white-space:pre-wrap/);assert.match(code,/text.textContent=item.text/);assert.match(code,/event.stopImmediatePropagation/)}
 const card=entries.find(e=>e.id==='cards');assert.match(card.sections[2].text,/初手は5枚/);assert.match(card.sections[2].text,/手札の上限は5枚/);
});
test('Derby random opening pauses for the rule viewer and all offline items advertise release metadata',()=>{
 const derby=fs.readFileSync(path.join(root,'games/derby.html'),'utf8');assert.match(derby,/!window.WGTextRules\?\.isOpen/);assert.match(derby,/addEventListener\('wgruleschange',syncRandomOpen\)/);const m=JSON.parse(fs.readFileSync(path.join(root,'offline-manifest.json'),'utf8'));for(const e of entries){const item=m.items.find(i=>i.id===e.id);assert.ok(item.version);assert.ok(item.notes);assert.match(item.revision,/^[0-9a-f]{64}$/);}
});
