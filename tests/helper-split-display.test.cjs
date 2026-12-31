const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const root=path.resolve(__dirname,'..');
const read=name=>fs.readFileSync(path.join(root,'games',name),'utf8');

test('sand keeps its iframe unzoomed while each pane retains its own display scale',()=>{
  const html=read('helper.html'),start=html.indexOf('  const frameFits=new Map();'),end=html.indexOf('  function sizeWorkspace()',start);
  assert.ok(start>=0&&end>start);
  const makePage=id=>({id,clientWidth:380,clientHeight:350,firstElementChild:{style:{zoom:''}}});
  const pages=[makePage('score'),makePage('sand-clock')],frames=[['sand-clock',{}]],calls=[];
  const layout={mode:'vertical',scales:{score:'50','sand-clock':'90'}};
  const selects=[0,1].map(()=>({options:[{}]}));
  const ctx={layout,artObservation:false,visibleFeatures:()=>['score','sand-clock'],$$:()=>pages,frames,scaleSelects:selects,SCALE_TARGET:{score:[660,420],'sand-clock':[320,360]},frameMessage:(_,m)=>calls.push(m)};
  vm.runInNewContext(html.slice(start,end)+'\nthis.apply=applyPaneScales;',ctx);
  ctx.apply();
  assert.equal(pages[0].firstElementChild.style.zoom,'0.5');
  assert.equal(pages[1].firstElementChild.style.zoom,'');
  assert.equal(calls.at(-1).scale,.9);
  assert.equal(calls.at(-1).height,null);
  layout.scales['sand-clock']='80';ctx.apply();
  assert.equal(calls.at(-1).scale,.8); // send even when height is unchanged
  layout.scales['sand-clock']='auto';ctx.apply();
  assert.ok(calls.at(-1).height>=80);
  assert.ok(calls.at(-1).scale<=1);
  layout.mode='off';ctx.apply();
  assert.equal(pages[0].firstElementChild.style.zoom,'');
  assert.equal(calls.at(-1).scale,1);
  assert.equal(calls.at(-1).height,null);
});

for(const [file,id] of [['sand-monument.html','sand'],['sand-art.html','frame']]){
  test(file+' scales its inner content and reports the scaled height',()=>{
    const html=read(file),start=html.indexOf('function embeddedBridge('),end=html.indexOf('\n}',start)+2;
    const main={style:{},offsetHeight:200},visual={style:{},offsetHeight:100};
    const parent={},handlers={},calls=[],origin='https://example.invalid';
    parent.postMessage=m=>calls.push(m);
    const window={parent,addEventListener:(k,fn)=>handlers[k]=fn};
    const document={body:{classList:{add(){},contains:()=>false}},querySelector:()=>main,getElementById:k=>{assert.equal(k,id);return visual},addEventListener(){}};
    vm.runInNewContext(html.slice(start,end)+'\nembeddedBridge(()=>{});',{window,document,location:{origin},requestAnimationFrame:fn=>fn()});
    handlers.message({source:parent,origin,data:{type:'wg-sand-fit',height:260,scale:.9}});
    assert.equal(main.style.zoom,'0.9');assert.equal(calls.at(-1).height,182);
    handlers.message({source:parent,origin,data:{type:'wg-sand-fit',height:null,scale:1}});
    assert.equal(main.style.zoom,'');assert.equal(calls.at(-1).height,202);
    assert.match(html,/html\{background:#[0-9a-f]{6};color-scheme:dark/);
  });
}
