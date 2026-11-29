const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const html=fs.readFileSync(path.join(__dirname,'../games/helper.html'),'utf8');
function fixture(counters=[]){
 let saves=0,renders=0;const state={counters},node={focus(){},querySelector(){return {focus(){}}},querySelectorAll(){return Array.from({length:20},()=>({focus(){}}))}};
 const ctx=vm.createContext({state,$:()=>node,save(){saves++},renderCounters(){renders++}});
 const code=html.slice(html.indexOf('  function nextCounterName'),html.indexOf('  function requestDeleteCounter'))+html.slice(html.indexOf('  // ---------- COUNTER COPY'),html.indexOf('  function renderCounters()'));
 vm.runInContext(code+';this.api={cloneSelectedCounters,beginCounterCopy,toggleCounterCopy,cancelCounterCopy,copySelectedCounters,get selecting(){return counterCopySelecting},get selected(){return Array.from(counterCopySelected)}};',ctx);
 return {state,api:ctx.api,get saves(){return saves},get renders(){return renders}};
}
test('selected counters copy values and statuses in display order with each source name advanced',()=>{
 const counters=[{name:'自分',value:-1.2,statuses:['poison','burn']},{name:'B',value:5,statuses:[]},{name:'敵Z',value:9.5,statuses:['sleep']}],g=fixture(counters),a=g.api;
 a.beginCounterCopy();a.toggleCounterCopy(2);a.toggleCounterCopy(0);assert.equal(g.saves,0);assert.equal(g.state.counters.length,3);assert.equal(a.copySelectedCounters(),2);assert.equal(g.state.counters.length,5);assert.equal(g.state.counters[3].name,'A');assert.equal(g.state.counters[3].value,-1.2);assert.equal(g.state.counters[4].name,'敵AA');assert.equal(g.saves,1);assert.equal(a.selecting,false);
});
test('copies have independent objects and status arrays',()=>{
 const original={name:'A',value:4,statuses:['poison']},g=fixture([original]),a=g.api;a.beginCounterCopy();a.toggleCounterCopy(0);a.copySelectedCounters();const copy=g.state.counters[1];assert.notEqual(copy,original);assert.notEqual(copy.statuses,original.statuses);copy.statuses.push('freeze');copy.name='copy';copy.value=99;assert.deepEqual(original,{name:'A',value:4,statuses:['poison']});
});
test('cancelling selection and deselecting items do not save or change counters',()=>{
 const counters=[{name:'A',value:3,statuses:['burn']}],g=fixture(counters),a=g.api;const before=JSON.stringify(counters);a.beginCounterCopy();a.toggleCounterCopy(0);a.toggleCounterCopy(0);assert.equal(a.copySelectedCounters(),0);assert.equal(g.saves,0);a.toggleCounterCopy(0);a.cancelCounterCopy();assert.equal(JSON.stringify(counters),before);assert.equal(g.saves,0);assert.equal(a.selected.length,0);assert.equal(a.selecting,false);
});
test('first copy-button press only begins selection and an empty list cannot enter selection mode',()=>{
 const g=fixture([{name:'A',value:0,statuses:[]}]),a=g.api;assert.equal(a.copySelectedCounters(),0);assert.equal(a.selecting,true);assert.equal(g.state.counters.length,1);assert.equal(a.copySelectedCounters(),0);assert.equal(g.saves,0);const empty=fixture();empty.api.beginCounterCopy();assert.equal(empty.api.selecting,false);
});
test('out-of-range selections are ignored and result snapshots are taken when copying',()=>{
 const g=fixture([{name:'A',value:1,statuses:[]}]),a=g.api;a.beginCounterCopy();for(const index of [-1,1,999,NaN])a.toggleCounterCopy(index);assert.equal(a.selected.length,0);a.toggleCounterCopy(0);g.state.counters[0].value=7.5;g.state.counters[0].statuses.push('sleep');a.copySelectedCounters();assert.equal(g.state.counters[1].value,7.5);assert.equal(g.state.counters[1].statuses[0],'sleep');
});
test('repeated copy activation does not duplicate the completed selection',()=>{
 const g=fixture([{name:'A',value:1,statuses:[]}]),a=g.api;a.beginCounterCopy();a.toggleCounterCopy(0);a.copySelectedCounters();a.copySelectedCounters();assert.equal(g.state.counters.length,2);assert.equal(g.saves,1);assert.equal(a.selected.length,0);
});
test('each source uses the reset and carry rules; the list tail does not affect copy names',()=>{
 for(const [source,expected]of [['A','B'],['自分','A'],['Z','AA'],['敵AZ','敵BA']]){const g=fixture([{name:source,value:1,statuses:[]},{name:'末尾Z',value:2,statuses:[]}]),a=g.api;a.beginCounterCopy();a.toggleCounterCopy(0);a.copySelectedCounters();assert.equal(g.state.counters[2].name,expected)}
 const g=fixture([{name:'A',value:1,statuses:[]},{name:'B',value:2,statuses:[]},{name:'C',value:3,statuses:[]}]);g.api.beginCounterCopy();g.api.toggleCounterCopy(0);g.api.toggleCounterCopy(1);g.api.copySelectedCounters();assert.deepEqual(Array.from(g.state.counters,c=>c.name),['A','B','C','B','C']);
});
