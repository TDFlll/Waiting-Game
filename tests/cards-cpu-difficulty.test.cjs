const {test}=require('node:test'),assert=require('node:assert/strict');
const {game,putOnField,emptyHands}=require('./cards-harness.cjs');
const bonuses=mask=>({atk:!!(mask&1),ap:!!(mask&2),draw:!!(mask&4)});

test('all eight independent CPU bonus combinations affect only selected stats in both deck modes',async()=>{
 for(const mode of ['single','double'])for(let mask=0;mask<8;mask++){
  const selected=bonuses(mask),{api:a}=game(mode);a.setCpu(selected);a.state.firstTurn=false;a.state.turnNo=3;
  const cpu=a.card(8,1),human=a.card(8,0);putOnField(a,cpu,1);putOnField(a,human,0);
  assert.equal(a.cardAtk(cpu),cpu.atk+(selected.atk?1:0));assert.equal(a.cardAtk(human),human.atk);
  const before=a.state.players[1].hand.length,deck=a.deckFor(1).length;await a.startTurn(1,true);
  assert.equal(a.state.actions,selected.ap?3:2);assert.equal(a.state.players[1].hand.length-before,selected.draw?2:1);assert.equal(deck-a.deckFor(1).length,selected.draw?2:1);
  const humanBefore=a.state.players[0].hand.length;await a.startTurn(0,true);assert.equal(a.state.actions,2);assert.equal(a.state.players[0].hand.length-humanBefore,1);
 }
});

test('CPU opening bonuses combine with the separate first-turn AP and draw settings',async()=>{
 for(let mask=0;mask<8;mask++)for(const ap of [1,2])for(const draw of [false,true]){
  const selected=bonuses(mask),{api:a}=game();a.setCpu(selected);a.setOpening(ap,draw);a.state.starter=1;a.state.firstTurn=true;
  const before=a.state.players[1].hand.length;await a.startTurn(1,true);
  assert.equal(a.state.actions,ap+(selected.ap?1:0));assert.equal(a.state.players[1].hand.length-before,(draw?1:0)+(selected.draw?1:0));
 }
});

test('ATK bonus follows CPU hand and field ownership without changing base stats or grave cards',async()=>{
 const {api:a}=game();a.setCpu({atk:true});emptyHands(a);const card=a.card(8,1);a.state.players[1].hand.push(card);assert.equal(a.cardAtk(card),9);assert.equal(card.atk,8);assert.equal(card.atkMod,0);
 a.state.players[1].hand=[];putOnField(a,card,1);assert.equal(a.cardAtk(card),9);card.atkMod=3;card.halfCount=1;assert.equal(a.cardAtk(card),6);
 a.state.players[1].monster[0]=null;putOnField(a,card,0);assert.equal(a.cardAtk(card),5);
 await a.sendMonsterFromField(0,0,'test');assert.equal(a.cardAtk(card),8);assert.equal(card.atkMod,0);assert.equal(card.halfCount,0);
 a.state.players[0].hand.push(card);assert.equal(a.cardAtk(card),8);
});

test('each toggle is validated and independent, and a running match retains its own copied selection',()=>{
 const {api:a,node}=game();assert.equal(Object.values(a.configuredCpuBonuses).some(Boolean),false);a.setCpu({atk:true,draw:true});assert.equal(a.state.cpuBonuses.atk,true);assert.equal(a.state.cpuBonuses.ap,false);assert.equal(a.state.cpuBonuses.draw,true);
 a.setCpuBonus('ap',true);a.setCpuBonus('atk',false);assert.equal(a.configuredCpuBonuses.ap,true);assert.equal(a.configuredCpuBonuses.draw,true);assert.equal(a.configuredCpuBonuses.atk,false);assert.equal(a.state.cpuBonuses.ap,false);assert.equal(a.state.cpuBonuses.atk,true);
 for(const [key,value]of [['other',true],['ap',1],['draw',null]])a.setCpuBonus(key,value);assert.equal(a.configuredCpuBonuses.ap,true);assert.equal(a.configuredCpuBonuses.draw,true);assert.equal(a.newState().cpuBonuses.atk,false);
 a.setHuman();const state=a.newState();assert.equal(Object.values(state.cpuBonuses).some(Boolean),false);a.refreshTitleControls();assert.equal(node('cpuDifficultySection').hidden,true);
});

test('two-player mode ignores previously enabled CPU bonuses',async()=>{
 const {api:a}=game();a.setCpu(bonuses(7));a.setHuman();a.state.firstTurn=false;const cpu=a.card(8,1);putOnField(a,cpu,1);assert.equal(a.cardAtk(cpu),8);const before=a.state.players[1].hand.length;await a.startTurn(1,true);assert.equal(a.state.actions,2);assert.equal(a.state.players[1].hand.length-before,1);
});

test('extra draw never creates cards when the deck is empty or has only one card left',async()=>{
 for(const count of [0,1]){const {api:a}=game();a.setCpu({draw:true});a.state.firstTurn=false;const deck=a.deckFor(1);deck.splice(count);const before=a.state.players[1].hand.length;await a.startTurn(1,true);assert.equal(a.state.players[1].hand.length-before,count);assert.equal(deck.length,0)}
});
