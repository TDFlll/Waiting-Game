const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const html=fs.readFileSync(path.join(__dirname,'../games/dice.html'),'utf8');
function game(savedNames=null){const nodes=new Map();let chosen=null;function node(id){if(!nodes.has(id))nodes.set(id,{innerHTML:'',onclick:null,addEventListener(){},focus(){}});return nodes.get(id)}
 const window={wgChooseStarter:async()=>chosen,matchMedia:()=>({matches:true})};let code=html.match(/<script>([\s\S]*?)<\/script>/)[1];code=code.replace('  showMatchSetup();',`  window.api={state,dieHtml,diePipsHtml,roundOutcomeText,roundActionOutcome,matchRoundHistoryHtml,resetMatch,requestMatchStart,setupRound,resolveDoubt,resolveChallenge,finishRound,renderPrivateRoll,renderMatchEnd,prepareHandoff,renderMatchOptions,canCheat,openCheat,confirmCheat,animateRoll};showMatchSetup();`);
 const ctx=vm.createContext({window,document:{getElementById:node},localStorage:{getItem:()=>savedNames&&JSON.stringify(savedNames)},setTimeout(){},setInterval(){},clearInterval(){},alert(){},confirm:()=>true,console});vm.runInContext(code,ctx);return {a:window.api,node,choose(value){chosen=value}};
}
test('all six faces use full-size pips and accessible numeric labels instead of miniature die glyphs',()=>{
 const {a}=game();for(let n=1;n<=6;n++){const output=a.dieHtml(n);assert.equal((output.match(/class="die-pip"/g)||[]).length,n);assert.match(output,new RegExp('aria-label="出目 '+n+'"'));assert.doesNotMatch(output,/[⚀⚁⚂⚃⚄⚅]/)}
});
test('DOUBT success and failure identify actor, target, declared/actual values and the winning player',()=>{
 for(const [declared,winner,label]of [[9,1,'成功'],[6,0,'失敗']]){const {a}=game();a.state.phase='countdown';a.state.dice=[[6],[2]];a.resolveDoubt(1,0,declared);const record=a.state.roundResults[0],text=a.roundOutcomeText(record);assert.equal(record.actor,1);assert.equal(record.opponent,0);assert.equal(record.winner,winner);assert.match(text,/P2 が P1 に DOUBT/);assert.match(text,new RegExp('宣言 '+declared));assert.match(text,/実際の合計 6/);assert.match(text,new RegExp('DOUBT'+label));assert.match(text,new RegExp('P'+(winner+1)+' が勝利'));assert.equal(a.state.score[winner],1)}
});
test('CHALLENGE compares actual totals correctly, including a challenger loss on a tie',()=>{
 for(const [dice,winner,tied]of [[[[6,6,2],[6,6]],0,false],[[[2],[6]],1,false],[[[3],[3]],1,true]]){const {a}=game();a.state.phase='countdown';a.state.dice=dice;a.resolveChallenge(0,1);const r=a.state.roundResults[0],text=a.roundOutcomeText(r);assert.equal(r.winner,winner);assert.match(text,/P1 が P2 に CHALLENGE/);assert.match(text,new RegExp('P'+(winner+1)+' が1ポイント獲得'));if(tied)assert.match(text,/同点.*P1 の敗北/)}
});
test('round history preserves immutable details and scores across rounds, with one record per resolution',()=>{
 const {a,node}=game();a.state.phase='countdown';a.state.dice=[[6],[2]];a.resolveChallenge(0,1);const r=a.state.roundResults[0];a.finishRound(0);assert.equal(a.state.roundResults.length,1);assert.equal(a.state.score[0],1);a.state.resultData.challengerTotal=999;a.state.score[0]=2;assert.equal(r.details.challengerTotal,6);assert.equal(r.score[0],1);node('nextRound').onclick();assert.equal(a.state.roundResults.length,1);assert.equal(a.state.round,2);assert.equal(a.state.dice[0].length,0);
});
test('the three-point screen includes every round, actors, actions, outcomes and running score',()=>{
 const {a,node}=game();for(const winner of [0,1,0,1,0]){a.state.phase='countdown';a.state.dice=winner===0?[[6],[2]]:[[2],[6]];a.resolveChallenge(0,1);if(a.state.phase!=='matchEnd')node('nextRound').onclick()}
 assert.equal(a.state.roundResults.length,5);assert.equal(a.state.phase,'matchEnd');assert.deepEqual(Array.from(a.state.score),[3,2]);const rendered=node('app').innerHTML;assert.match(rendered,/ラウンド結果/);assert.equal((rendered.match(/class="round-history-item"/g)||[]).length,5);assert.match(rendered,/ROUND 5/);assert.match(rendered,/P1 WIN/);assert.match(rendered,/P2 WIN/);assert.match(rendered,/CHALLENGE（敗北）/);assert.match(rendered,/累計：P1 3 − P2 2/);
});
test('cancelling a new match preserves history while starting one resets it; handoff does not reveal stored results',async()=>{
 const g=game(),a=g.a;a.state.phase='countdown';a.state.dice=[[6],[2]];a.resolveDoubt(1,0,8);await a.requestMatchStart();assert.equal(a.state.roundResults.length,1);a.prepareHandoff(0,'privateRoll');assert.doesNotMatch(g.node('app').innerHTML,/round-history-item|round-explanation|die-pip/);g.choose({index:1});await a.requestMatchStart();assert.equal(a.state.roundResults.length,0);assert.deepEqual(Array.from(a.state.score),[0,0]);assert.equal(a.state.starter,1);
});
test('custom player names remain escaped in new explanation/history content',()=>{
 const {a,node}=game(['<script>x</script>','太郎&花子']);a.state.phase='countdown';a.state.dice=[[6],[2]];a.resolveChallenge(0,1);const output=node('app').innerHTML;assert.match(output,/&lt;script&gt;/);assert.match(output,/太郎&amp;花子/);assert.doesNotMatch(output,/<script>x/);
});

test('both result types reveal identical per-player actual, cumulative and declared values with four explanation lines',()=>{
 for(const type of ['DOUBT','CHALLENGE']){const {a,node}=game();a.state.dice=[[3,6],[4,2,5]];a.state.declarations=[[5,10],[4,9,12]];a.state.phase='countdown';if(type==='DOUBT')a.resolveDoubt(0,1,12);else a.resolveChallenge(0,1);const output=node('app').innerHTML;assert.equal((output.match(/class="result-player p/g)||[]).length,2);assert.equal((output.match(/class="outcome-line"/g)||[]).length,4);assert.equal((output.match(/class="throw-declaration"/g)||[]).length,5);assert.match(output,/class="throw-total">9/);assert.match(output,/class="throw-total">11/);assert.match(output,/class="throw-declaration">10/);assert.match(output,/class="throw-declaration">12/);const record=a.state.roundResults[0];a.state.dice[0][0]=1;a.state.declarations[0][0]=99;assert.equal(record.dice[0][0],3);assert.equal(record.declarations[0][0],5)}
});

test('CHEAT chooses each exact face once per player per match, with cancellation and no public usage data',()=>{
 for(let face=1;face<=6;face++){const {a,node}=game();a.resetMatch();a.state.phase='privateRoll';assert.equal(a.canCheat(),false);a.openCheat();assert.equal(a.state.cheatSelecting,false);a.renderMatchOptions();node('cheatStart').onchange({target:{checked:true}});a.resetMatch();a.state.phase='privateRoll';a.openCheat();a.confirmCheat();assert.equal(a.state.dice[0].length,0);node('cancelCheat').onclick();assert.equal(a.state.cheatPoints[0],1);a.openCheat();node('cheatFace'+face).onclick();a.animateRoll();assert.equal(a.state.dice[0].length,0);a.confirmCheat();a.confirmCheat();assert.deepEqual(Array.from(a.state.dice[0]),[face]);assert.equal(a.state._rolledThisTurn,true);assert.equal(a.state.cheatPoints[0],0);a.setupRound();a.state.phase='privateRoll';assert.equal(a.canCheat(),false);a.state.current=1;assert.equal(a.canCheat(),true);a.prepareHandoff(1,'privateRoll');assert.doesNotMatch(node('app').innerHTML,/CHEAT|使用済み/);a.resolveChallenge(0,1);assert.doesNotMatch(node('app').innerHTML,/CHEAT|使用済み/);assert.doesNotMatch(JSON.stringify(a.state.roundResults),/cheat/i);a.resetMatch();assert.deepEqual(Array.from(a.state.cheatPoints),[1,1])}
});

test('pinzoro defaults ON, applies only to three ones, and is consistent in both resolutions and result tables',()=>{
 for(const enabled of [true,false]){const {a,node}=game();a.renderMatchOptions();node(enabled?'pinzoroOn':'pinzoroOff').onclick();a.resetMatch();assert.equal(a.state.pinzoroEnabled,enabled);a.state.dice=[[1,1,1],[6,6,6]];a.state.declarations=[[1,2,20],[6,12,18]];a.resolveChallenge(0,1);assert.equal(a.state.winner,enabled?0:1);assert.equal(a.state.resultData.challengerTotal,enabled?20:3);assert.match(node('app').innerHTML,new RegExp('class="throw-total">'+(enabled?20:3)));const snapshot=a.state.roundResults[0];a.state.pinzoroEnabled=!enabled;assert.equal(snapshot.pinzoroEnabled,enabled);a.resetMatch();a.state.dice=[[1,1,1],[6]];a.resolveDoubt(1,0,20);assert.equal(a.state.winner,enabled?0:1);assert.equal(a.state.resultData.actual,enabled?20:3)}
 const {a}=game();a.resetMatch();assert.equal(a.state.pinzoroEnabled,true);for(const dice of [[1],[1,1],[1,1,2],[1,2,1],[2,1,1],[2,2,2]]){a.resetMatch();a.state.dice=[dice,[6]];a.resolveChallenge(0,1);assert.equal(a.state.resultData.challengerTotal,dice.reduce((s,n)=>s+n,0))}
});

test('CHEAT starting and loss points are independent, carry over and are granted only once per round',()=>{
 for(const start of [false,true])for(const loss of [false,true]){
  const {a,node}=game();a.renderMatchOptions();node('cheatStart').onchange({target:{checked:start}});node('cheatLoss').onchange({target:{checked:loss}});a.resetMatch();assert.deepEqual(Array.from(a.state.cheatPoints),[+start,+start]);
  a.state.phase='privateRoll';assert.equal(a.canCheat(),start);a.state.dice=[[6],[2]];a.resolveChallenge(0,1);a.finishRound(0);assert.deepEqual(Array.from(a.state.cheatPoints),[+start,+start+ +loss]);node('nextRound').onclick();assert.deepEqual(Array.from(a.state.cheatPoints),[+start,+start+ +loss]);
 }
 const {a}=game({cheat:true});a.resetMatch();assert.deepEqual(Array.from(a.state.cheatPoints),[1,1]);assert.equal(a.state.cheatLossEnabled,false);
});
