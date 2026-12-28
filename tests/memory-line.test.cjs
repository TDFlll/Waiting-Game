const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');

function memory(){
  const nodes=new Map();
  function element(){return {children:[],style:{},events:{},open:false,classList:{add(){},remove(){},toggle(){}},append(...items){this.children.push(...items)},replaceChildren(){this.children=[]},setAttribute(){},addEventListener(name,fn){this.events[name]=fn},showModal(){this.open=true},close(){this.open=false},focus(){}};}
  const document={getElementById(id){if(!nodes.has(id))nodes.set(id,element());return nodes.get(id)},createElement:element,addEventListener(){},querySelector(){return [...nodes.values()].find(n=>n.open)||null}};
  const context=vm.createContext({document,localStorage:{getItem(){return JSON.stringify(['花子<img>','太郎'])}},window:{wgChooseStarter:async()=>({index:0})},console,setTimeout:fn=>{fn()}});
  const html=fs.readFileSync(path.join(__dirname,'../games/memory-line.html'),'utf8');
  const script=html.match(/<script>([\s\S]*?)<\/script>/)[1];
  vm.runInContext(script.replace(/\}\)\(\);\s*$/,`window.api={start,place,undo,legal,openResultMenu,completedByLast,createsDoubleThree,render,settings,
    state:()=>({board,turn,first,moves,hands,selected,history,ended,result,winlines}),
    set(values){if(values.board)board=values.board;if(values.turn)turn=values.turn;if(values.first)first=values.first;if(values.moves!==undefined)moves=values.moves;if(values.next){if(game.advanced)hands[turn][selected]=values.next;else next=values.next;}},
    options:game};})();`),context);
  const api=context.window.api;
  return {api,node:id=>document.getElementById(id),begin(options={}){Object.assign(api.settings,options);api.start(1);}};
}
const piece=(owner=1,color=0,shape=0)=>({owner,color,shape});
const blank=()=>Array(81).fill(null);
test('selected P2 opening owns the first placed piece and undo retains that opening player',()=>{
 const {api}=memory();api.start(2);assert.equal(api.state().first,2);assert.equal(api.state().turn,2);api.place(40);assert.equal(api.state().board[40].owner,2);api.undo();assert.equal(api.state().first,2);assert.equal(api.state().turn,2);assert.equal(api.state().moves,0);
});

test('first move is unrestricted, normal adjacency and undo preserve pieces and turn',()=>{
  const m=memory();m.begin();const {api}=m;
  assert.equal(Array.from({length:81},(_,i)=>api.legal(i)).filter(Boolean).length,81);
  const turn=api.state().turn;api.place(40);
  assert.equal(api.legal(30),true);assert.equal(api.legal(20),false);assert.equal(api.legal(40),false);
  api.undo();assert.equal(api.state().moves,0);assert.equal(api.state().turn,turn);
});
test('advanced mode permits distance two and replenishes a hand only on its owner next turn',()=>{
  const m=memory();m.begin({advanced:true});const {api}=m;
  const first=api.state().turn;api.place(40);
  assert.equal(api.state().hands[first][0],null);assert.equal(api.legal(20),true);assert.equal(api.legal(10),false);
  api.place(39);assert.ok(api.state().hands[first][0]);
});
test('normal owner line wins automatically and undo hides ownership again',()=>{
  const m=memory();m.begin();const {api}=m,b=blank();
  for(let i=36;i<40;i++)b[i]=piece(1);
  api.set({board:b,turn:1,moves:4});api.place(40);
  assert.equal(api.state().result,'1');assert.equal(api.state().ended,true);
  api.undo();assert.equal(api.state().ended,false);assert.equal(api.state().board[40],null);
});
test('advanced mixed-owner five colors and five shapes are independent wins',()=>{
  const m=memory();m.begin({advanced:true});const {api}=m;
  for(const kind of ['color','shape']){
    const b=blank();for(let i=0;i<5;i++){b[36+i]=piece(i%2+1);b[36+i][kind]=i;}
    api.set({board:b});assert.ok(api.completedByLast(40,2));
  }
});
test('double-three rejects only the first player and consumes no move or hand',()=>{
  const m=memory();m.begin({advanced:true,doubleThree:true});const {api}=m,b=blank();
  for(const i of [39,41,31,49])b[i]=piece(1);
  api.set({board:b,turn:1,first:1,moves:4});const hand=JSON.stringify(api.state().hands);
  api.place(40);assert.equal(api.state().board[40],null);assert.equal(api.state().moves,4);
  assert.equal(JSON.stringify(api.state().hands),hand);assert.equal(api.state().history.length,0);
  b[40]=piece(2);api.set({board:b});assert.equal(api.createsDoubleThree(40,2),false);
});
test('edge and opponent-blocked threes do not count as open threes',()=>{
  const m=memory();m.begin({doubleThree:true});const {api}=m,b=blank();
  for(const i of [0,1,2,9,18])b[i]=piece(1);
  api.set({board:b,first:1});assert.equal(api.createsDoubleThree(0,1),false);
  const c=blank();for(const i of [39,40,41,31,49])c[i]=piece(1);c[38]=piece(2);
  api.set({board:c});assert.equal(api.createsDoubleThree(40,1),false);
});

test('all four advanced patterns win only with three owned pieces in plus mode, in every direction',()=>{
 const cases=[
  [[0,0,0,0,0],[0,1,2,2,3]],
  [[0,1,2,2,3],[0,0,0,0,0]],
  [[0,1,2,3,4],[0,1,2,2,3]],
  [[0,1,2,2,3],[0,1,2,3,4]]
 ];
 for(const [colors,shapes] of cases)for(const d of [1,9,10,8])for(const own of [1,2,3,4,5])for(const plus of [false,true]){
  const m=memory();m.begin({advanced:true,advancedPlus:plus});const {api}=m,b=blank(),origin=d===8?4:0;
  for(let k=0;k<4;k++)b[origin+k*d]=piece(k<own-1?1:2,colors[k],shapes[k]);
  api.set({board:b,turn:1,moves:4,next:piece(1,colors[4],shapes[4])});api.place(origin+4*d);
  assert.equal(api.state().ended,!plus||own>=3);
  if(api.state().ended){assert.equal(api.state().result,'1');assert.equal(api.state().winlines.length,5)}
 }
});
test('plus permits continued play when mover owns two, then opponent wins by extending the line',()=>{
 const m=memory();m.begin({advanced:true,advancedPlus:true});const {api}=m,b=blank();
 [2,1,2,2].forEach((owner,k)=>b[36+k]=piece(owner,0,k));
 api.set({board:b,turn:1,moves:4,next:piece(1,0,2)});api.place(40);assert.equal(api.state().ended,false);
 api.set({next:piece(2,0,2)});api.place(41);assert.equal(api.state().result,'2');assert.ok(api.state().winlines.includes(41));
 api.undo();assert.equal(api.state().ended,false);api.set({next:piece(2,0,2)});api.place(49);assert.equal(api.state().ended,false);
});
test('full board with no owner line ends in a draw',()=>{
 const m=memory();m.begin();const {api}=m,b=Array.from({length:81},(_,i)=>piece((Math.floor(i/9)+2*(i%9))%4<2?1:2));
 const owner=b[80].owner;b[80]=null;api.set({board:b,turn:owner,moves:80});api.place(80);
 assert.equal(api.state().ended,true);assert.equal(api.state().result,'');
});
test('plus checkbox follows advanced and ended menu can be reopened without changing the board',()=>{
 const m=memory();const {api}=m;
 assert.equal(m.node('advancedPlusOption').disabled,true);
 m.node('advancedOption').events.change({target:{checked:true}});
 m.node('advancedPlusOption').events.change({target:{checked:true}});
 assert.equal(api.settings.advancedPlus,true);
 m.node('advancedOption').events.change({target:{checked:false}});
 assert.equal(api.settings.advancedPlus,false);
 api.start(1);const b=blank();for(let i=36;i<40;i++)b[i]=piece(1);
 api.set({board:b,turn:1,moves:4});api.place(40);
 const before=JSON.stringify(api.state().board);
 api.openResultMenu();assert.equal(m.node('resultMenu').open,true);
 m.node('resultBoard').events.click();assert.equal(m.node('resultMenu').open,false);
 api.openResultMenu();assert.equal(m.node('resultMenu').open,true);assert.equal(JSON.stringify(api.state().board),before);
 m.node('resultTitle').events.click();assert.equal(api.state().ended,false);
});
