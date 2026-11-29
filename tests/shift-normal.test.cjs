const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const html=fs.readFileSync(path.join(__dirname,'../games/shift.html'),'utf8'),code=html.match(/<script>([\s\S]*?)<\/script>/)[1];
const ctx=vm.createContext({});vm.runInContext(code.split('// UI state')[0]+';this.rules={moves,push,outcome,chooseCpuMove,normalPosition,normalBranches,shouldNormalMistake};',ctx);
const {moves,push,outcome,chooseCpuMove,normalPosition,normalBranches,shouldNormalMistake}=ctx.rules;
function rng(seed){return ()=>{seed=(1664525*seed+1013904223)>>>0;return seed/4294967296}}
const choose=(b,type='wall',mistake=false,seed=1)=>chooseCpuMove(b,2,type,rng(seed),{difficulty:'normal',mistake});
test('NOMAL respects all four rule combinations and leaves source boards intact',()=>{
 for(const type of ['wall','free'])for(const master of [false,true]){let b=Array(25).fill(0);if(master)b[12]=3;for(let turn=0;turn<4;turn++){const before=b.slice(),m=choose(b,type,false,turn+1);assert.ok(moves(b,2,type).some(x=>x.from===m.from&&x.to===m.to));assert.deepEqual(b,before);b=push(b,2,m);if(master)assert.equal(b.filter(x=>x===3).length,1);if(outcome(b,1,type))break;const human=moves(b,1,type)[turn];if(!human)break;b=push(b,1,human);if(outcome(b,2,type))break}}
});
test('NOMAL takes immediate wins except on its deliberate mistake',()=>{
 for(const type of ['wall','free']){const b=Array(25).fill(0);b.splice(0,5,0,2,2,2,2);b[2]=3;assert.equal(outcome(push(b,2,choose(b,type)),1,type).win,2);assert.notEqual(outcome(push(b,2,choose(b,type,true)),1,type)?.win,2)}
});
test('NOMAL blocks immediate human wins without the random EASY omissions',()=>{
 const b=Array(25).fill(0);b.splice(0,5,0,1,1,1,1);
 for(const type of ['wall','free'])for(let seed=1;seed<=4;seed++){const n=push(b,2,choose(b,type,false,seed));assert.notEqual(outcome(n,1,type)?.win,1);assert.equal(moves(n,1,type).some(m=>outcome(push(n,1,m),2,type)?.win===1),false)}
 const weak=push(b,2,choose(b,'wall',true));assert.ok(moves(weak,1).some(m=>outcome(push(weak,1,m),2)?.win===1));
});
test('NOMAL evaluates simultaneous master wins and no-selectable-piece draws as draws',()=>{
 const b=Array(25).fill(0);for(let i=0;i<5;i++){b[i]=1;b[20+i]=2}assert.equal(normalPosition(b,2,1,'wall').score,0);
 const full=Array.from({length:25},(_,i)=>(Math.floor(i/5)+2*(i%5))%4<2?1:2);assert.equal(normalPosition(full,2,1,'free').score,0);assert.equal(choose(full,'free'),null);
});
test('existing CPU calls and explicit EASY calls preserve the same random decisions',()=>{
 const b=Array(25).fill(0);for(let seed=1;seed<=5;seed++)assert.deepEqual(chooseCpuMove(b,2,'wall',rng(seed)),chooseCpuMove(b,2,'wall',rng(seed),{difficulty:'easy'}));
});
test('deliberate mistake is restricted to the first NOMAL CPU turn at/after global move 30',()=>{
 const state={cpu:true,difficulty:'normal',p:2,result:null,normalMistakeUsed:false,turn:30};
 for(const turn of [1,28,29])assert.equal(shouldNormalMistake({...state,turn}),false);
 for(const turn of [30,31])assert.equal(shouldNormalMistake({...state,turn}),true);
 for(const change of [{normalMistakeUsed:true},{difficulty:'easy'},{cpu:false},{p:1},{result:{win:2}}])assert.equal(shouldNormalMistake({...state,...change}),false);
});
