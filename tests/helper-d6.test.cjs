const {test}=require('node:test'),assert=require('node:assert/strict'),{helper}=require('./helper-d6-harness.cjs');
test('all six fixed outcomes point to the physical upper face',()=>{
 const {api:a}=helper(),normals={front:[0,0,1],back:[0,0,-1],right:[1,0,0],left:[-1,0,0],top:[0,-1,0],bottom:[0,1,0]};
 for(const [name,value]of a.D6_FACES){let [x,y,z]=normals[name];const [rx,ry]=a.D6_UP[value].map(v=>v*Math.PI/180);[x,z]=[x*Math.cos(ry)+z*Math.sin(ry),-x*Math.sin(ry)+z*Math.cos(ry)];[y,z]=[y*Math.cos(rx)-z*Math.sin(rx),y*Math.sin(rx)+z*Math.cos(rx)];assert.ok(Math.abs(x)<1e-9&&Math.abs(y+1)<1e-9&&Math.abs(z)<1e-9,name)}
});
test('each D6 gets independent v2 motion, axis-linked travel and the exact final orientation without using result randomness',()=>{
 const g=helper(),a=g.api,seen=new Set();for(let i=0;i<10;i++){const frames=a.d6Keyframes(4);seen.add(JSON.stringify(frames));assert.equal(frames.at(-1).offset,1);assert.match(frames.at(-1).transform,/translate3d\(0.00px,0.00px,0\) rotateX\(90deg\) rotateY\(90deg\)/);const ry=Number(frames[0].transform.match(/rotateY\(([-.\d]+)deg/)[1])-90;const tx=Number(frames[2].transform.match(/translate3d\(([-.\d]+)px/)[1]);assert.equal(Math.sign(ry),-Math.sign(tx))}assert.equal(seen.size,10);assert.equal(g.draws,0);
});
test('one through ten D6 finish at 1000ms, draw once per die and write exactly one matching history',async()=>{
 for(let count=1;count<=10;count++){const g=helper(),a=g.api;a.state.dice=Array.from({length:count},()=>({sides:6,value:null}));const done=a.rollAll();assert.equal(a.rolling,true);assert.equal(g.draws,count);assert.equal(g.animations.length,count);assert.ok(g.animations.every(x=>x.options.duration===1000));assert.equal(a.state.diceHistory.length,0);await g.advance(999);assert.equal(a.state.diceHistory.length,0);await g.advance(1);await done;assert.equal(a.rolling,false);assert.equal(a.state.diceHistory.length,1);assert.ok(a.state.dice.every(d=>d.value===2));assert.equal(a.state.diceHistory[0].total,2*count);assert.equal(a.state.diceHistory[0].results,Array(count).fill(2).join(', '));assert.equal(g.draws,count)}
});
test('repeat clicks and dice edits during D6 motion cannot create a second draw or alter its snapshot',async()=>{
 const g=helper(),a=g.api;a.state.dice=[{sides:6,value:null}];a.rollAll();await a.rollAll();a.addDie(20);a.removeDie(0);a.removeDieByKind('6');a.clearDice();assert.equal(a.state.dice.length,1);assert.equal(g.draws,1);await g.advance(1000);assert.equal(a.state.diceHistory.length,1);assert.equal(g.node('#rollAll').disabled,false);assert.equal(g.node('#clearDice').disabled,false);
});
test('interruption and a later completion callback keep the same result and history only once',async()=>{
 for(const cancel of ['animation','finish']){const g=helper(),a=g.api;a.state.dice=[{sides:6,value:null}];const done=a.rollAll(),run=a.run;if(cancel==='animation'){g.animations[0].cancel();await Promise.resolve()}else a.finishD6Batch(run);await done;a.finishD6Batch(run);await g.advance(2000);assert.equal(g.draws,1);assert.equal(a.state.dice[0].value,2);assert.equal(a.state.diceHistory.length,1);assert.equal(a.rolling,false);assert.equal(a.run,null)}
});
test('mixed dice retain existing generators and the 10-entry history schema',async()=>{
 const g=helper(),a=g.api;a.state.dice=[{sides:6,value:null},{sides:20,value:null},{type:'coin',value:null}];a.state.diceHistory=Array.from({length:10},()=>({config:'old',results:'1',total:1,createdAt:1}));a.rollAll();assert.equal(g.animations.length,1);await g.advance(1000);assert.equal(a.state.dice[0].value,2);assert.equal(a.state.dice[1].value,6);assert.equal(a.state.dice[2].value,0);assert.equal(a.state.diceHistory.length,10);assert.deepEqual(Object.keys(a.state.diceHistory[0]).sort(),['config','createdAt','results','total']);assert.equal(a.state.diceHistory[0].config,'COIN×1 + D6×1 + D20×1');assert.equal(a.state.diceHistory[0].total,8);assert.equal(JSON.parse(g.saved.get('boardGameHelper_v01')).diceHistory.length,10);
});
test('mixed non-D6 jitter and final results keep their original 55ms/720ms timing',async()=>{
 const g=helper(),a=g.api;a.state.dice=[{sides:6,value:null},{sides:20,value:null}];a.rollAll();assert.equal(g.draws,1);await g.advance(715);assert.equal(g.draws,14);assert.equal(a.run.results[1].value,null);assert.equal(a.state.diceHistory.length,0);await g.advance(55);assert.equal(g.draws,16);assert.equal(a.run.results[1].value,6);assert.equal(a.state.diceHistory.length,0);await g.advance(230);assert.equal(a.state.diceHistory.length,1);assert.equal(g.draws,16);
});
test('interrupting a mixed batch finalizes companions once and leaves other helper state intact',async()=>{
 const g=helper(),a=g.api;a.state.dice=[{sides:6,value:null},{sides:20,value:null},{type:'coin',value:null}];const other=JSON.stringify(Object.fromEntries(Object.entries(a.state).filter(([k])=>!['dice','diceHistory'].includes(k))));a.rollAll();await g.advance(100);a.finishD6Batch(a.run);const count=g.draws;await g.advance(2000);assert.equal(g.draws,count);assert.equal(a.state.diceHistory.length,1);assert.equal(a.state.diceHistory[0].total,8);assert.equal(JSON.stringify(Object.fromEntries(Object.entries(a.state).filter(([k])=>!['dice','diceHistory'].includes(k)))),other);
});
test('without D6, original number/coin animation completes on its original timer and no cube is animated',async()=>{
 const g=helper(),a=g.api;a.state.dice=[{sides:20,value:null},{type:'coin',value:null}];const done=a.rollAll();assert.equal(a.run,null);assert.equal(g.animations.length,0);await g.advance(715);assert.equal(a.state.diceHistory.length,0);await g.advance(55);await done;assert.equal(a.state.diceHistory.length,1);assert.equal(a.state.diceHistory[0].total,6);
});
test('reduced motion and missing Web Animations still settle after 1000ms without affecting the result',async()=>{
 for(const options of [{reduced:true},{animate:false},{motion:false}]){const g=helper(options),a=g.api;a.state.dice=[{sides:6,value:null}];a.rollAll();await g.advance(1000);assert.equal(a.state.dice[0].value,2);assert.equal(g.draws,1);assert.equal(a.state.diceHistory.length,1);assert.equal(a.rolling,false)}
});
