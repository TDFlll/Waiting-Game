const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const html=fs.readFileSync(path.join(__dirname,'../games/helper.html'),'utf8');
function fixture(counters=[],selecting=false){
 let confirmation=null,saves=0,renders=0;const state={counters,nextCounterNumber:999};
 const ctx=vm.createContext({state,counterCopySelecting:selecting,showConfirm(title,message,confirm){confirmation={title,message,confirm}},save(){saves++},renderCounters(){renders++}});
 const code=html.slice(html.indexOf('  function nextCounterName'),html.indexOf('  function escapeHtml'))+html.slice(html.indexOf('  function addCounter()'),html.indexOf('  // ---------- CONFIRM DIALOG'));
 vm.runInContext(code+';this.api={nextCounterName,requestDeleteCounter,addCounter};',ctx);
 return {api:ctx.api,state,get confirmation(){return confirmation},get saves(){return saves},get renders(){return renders}};
}
test('displayed uppercase suffix advances with carry and preserves a custom prefix',()=>{
 const {api:a}=fixture();for(const [before,after]of [['A','B'],['B','C'],['Z','AA'],['AA','AB'],['AZ','BA'],['ZZ','AAA'],['敵A','敵B'],['敵Z','敵AA'],['TEAM Z','TEAM AA'],['A ','B']])assert.equal(a.nextCounterName(before),after);
});
test('non-uppercase endings and an empty counter list restart at A',()=>{
 const {api:a}=fixture();for(const name of ['自分','敵1','a','ABC1','Ａ','',null,undefined])assert.equal(a.nextCounterName(name),'A');
});
test('new names use the current last displayed name rather than the persisted sequence',()=>{
 const g=fixture([{name:'A',value:5,statuses:[]}]);g.api.addCounter();assert.equal(g.state.counters.at(-1).name,'B');g.state.counters.at(-1).name='自分';g.api.addCounter();assert.equal(g.state.counters.at(-1).name,'A');assert.equal(g.state.nextCounterNumber,999);assert.equal(g.state.counters.at(-1).value,0);assert.equal(g.state.counters.at(-1).statuses.length,0);
});
test('delete request changes nothing until confirmation, then removes only the selected object',()=>{
 const first={name:'A',value:4,statuses:['poison']},second={name:'B',value:9,statuses:[]},g=fixture([first,second]);g.api.requestDeleteCounter(0);assert.equal(g.state.counters.length,2);assert.equal(g.saves,0);assert.match(g.confirmation.message,/「A」/);g.confirmation.confirm();assert.equal(g.state.counters.length,1);assert.equal(g.state.counters[0],second);assert.equal(g.saves,1);assert.equal(g.renders,1);g.confirmation.confirm();assert.equal(g.state.counters.length,1);assert.equal(g.saves,1);
});
test('deleting the tail restores naming from the remaining tail; deleting everything restarts at A',()=>{
 const g=fixture([{name:'A',value:0,statuses:[]},{name:'B',value:0,statuses:[]}]);g.api.requestDeleteCounter(1);g.confirmation.confirm();g.api.addCounter();assert.equal(g.state.counters.at(-1).name,'B');g.state.counters=[];g.api.addCounter();assert.equal(g.state.counters[0].name,'A');
});
test('duplicate names, shifted indices and stale callbacks never delete the wrong counter',()=>{
 const a={name:'A'},b={name:'A'},g=fixture([a,b]);g.api.requestDeleteCounter(1);g.state.counters.unshift({name:'new'});g.confirmation.confirm();assert.equal(g.state.counters.includes(a),true);assert.equal(g.state.counters.includes(b),false);g.api.requestDeleteCounter(1);g.state.counters[1]={name:'replacement'};const before=g.saves;g.confirmation.confirm();assert.equal(g.state.counters[1].name,'replacement');assert.equal(g.saves,before);
});
test('selection mode prevents new entries or deletion from shifting copy targets',()=>{
 const g=fixture([{name:'A',value:5,statuses:['burn']}],true);g.api.addCounter();g.api.requestDeleteCounter(0);assert.equal(g.state.counters.length,1);assert.equal(g.confirmation,null);assert.equal(g.saves,0);
});
