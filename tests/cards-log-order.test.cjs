const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('fs'),path=require('path');
const {game,putOnField,emptyHands}=require('./cards-harness.cjs');

test('normal game log is only at the bottom and renders the whole retained history oldest first',()=>{
 const html=fs.readFileSync(path.join(__dirname,'../games/cards.html'),'utf8');assert.doesNotMatch(html,/id="turnDigestBar"|showDigestBanners|clearDigestBanners/);assert.equal((html.match(/id="log"/g)||[]).length,1);assert.ok(html.indexOf('id="log"')>html.indexOf('class="handWrap"'));
 const {api:a,node}=game();for(let i=0;i<85;i++)a.realLog('イベント'+i);a.realRenderLog();assert.equal(a.state.log.length,80);assert.equal(a.state.log[0],'イベント5');assert.equal(a.state.log.at(-1),'イベント84');assert.ok(node('log').innerHTML.includes('イベント5</div>'));assert.ok(node('log').innerHTML.indexOf('イベント5</div>')<node('log').innerHTML.indexOf('イベント84</div>'));
});

test('handoff summary preserves nonconsecutive repeats and groups only adjacent repeated events',()=>{
 const {api:a}=game();const text=a.summarizeTurn(['P1 のターン開始','ドロー','場に出した','ドロー','ドロー','攻撃'],0);assert.ok(text.indexOf('・ドロー\n')<text.indexOf('場に出した'));assert.ok(text.indexOf('場に出した')<text.indexOf('ドロー（2回）'));assert.ok(text.indexOf('ドロー（2回）')<text.indexOf('攻撃'));assert.doesNotMatch(text,/ドロー（3回）|のターン開始/);
});

test('successful instant magic logs activation before its effects and retains the same public order',async()=>{
 for(const retained of [0,80]){const {api:a}=game();emptyHands(a);for(let i=0;i<retained;i++)a.realLog('既存'+i);const book=a.card(108,0),monster=a.card(8,0);putOnField(a,monster);a.state.players[0].hand=[book];a.pick({p:0,l:0,zone:'monster'});await a.activateInstant(book,0,0);const logs=a.state.log,events=a.state.turnEvents;assert.ok(logs.indexOf('P1 が 強化の書 を発動')<logs.findIndex(t=>t.includes('ATK+3')));assert.ok(events.indexOf('P1 が 強化の書 を発動')<events.findIndex(t=>t.includes('ATK+3')));assert.equal(a.cardAtk(monster),11);assert.ok(logs.length<=80)}
});

test('cancelled instant magic does not create an activation log or reorder earlier events',async()=>{
 const {api:a}=game();emptyHands(a);const book=a.card(108,0),monster=a.card(8,0);putOnField(a,monster);a.state.players[0].hand=[book];a.realLog('前のイベント');a.pick(null);assert.equal(await a.activateInstant(book,0,0),false);assert.deepEqual(Array.from(a.state.log),['前のイベント']);assert.equal(a.cardAtk(monster),8);assert.equal(a.state.players[0].hand[0],book);
});

test('field entry is logged before its resulting faith or hatred',async()=>{
 const {api:a}=game();emptyHands(a);const angel=a.card(12,0);angel.summonCount=1;await a.summon(angel,0,0,false,true);const logs=a.state.log;const entered=logs.findIndex(t=>t.includes('腐天使 を左列の場に出した'));assert.ok(entered>=0);assert.ok(entered<logs.findIndex(t=>t.includes('信仰')));assert.ok(entered<logs.findIndex(t=>t.includes('憎悪が発動')));
});

test('breakthrough cause precedes the resulting draw and next-turn draws remain after turn start',async()=>{
 const {api:a}=game();emptyHands(a);putOnField(a,a.card(7,0));putOnField(a,a.card(9,1),1);await a.monsterBattle(0,0);assert.ok(a.state.log.indexOf('反魔の死人：踏破 → 1ドロー')<a.state.log.indexOf('P1 が 1枚ドロー'));a.state.firstTurn=false;await a.startTurn(1,true);assert.ok(a.state.log.indexOf('P2 のターン開始')<a.state.log.indexOf('P2 が 1枚ドロー'));
});
