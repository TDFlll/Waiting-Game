const fs=require('fs'),vm=require('vm'),path=require('path');
function helper({motion=true,animate=true,reduced=false,random=()=>.25}={}){
 const nodes=new Map(),timers=new Map(),events={},saved=new Map(),animations=[];let now=0,nextId=0,draws=0,seed=7;
 function element(tag='div'){
  const e={tagName:tag.toUpperCase(),children:[],dataset:{},style:{},disabled:false,textContent:'',attributes:{},className:'',parentElement:null,setAttribute(k,v){this.attributes[k]=String(v)},addEventListener(){},appendChild(c){c.parentElement=this;this.children.push(c);return c},append(...cs){cs.forEach(c=>this.appendChild(c))}};
  e.classList={add(...xs){e.className=[...new Set(e.className.split(/\s+/).concat(xs))].join(' ')},remove(...xs){e.className=e.className.split(/\s+/).filter(x=>!xs.includes(x)).join(' ')},contains(x){return e.className.split(/\s+/).includes(x)}};
  e.querySelectorAll=s=>{const out=[];function visit(n){for(const c of n.children){if(s.startsWith('.')?c.classList.contains(s.slice(1)):c.tagName===s.toUpperCase())out.push(c);visit(c)}}visit(e);return out};e.querySelector=s=>e.querySelectorAll(s)[0]||null;
  Object.defineProperty(e,'innerHTML',{set(){e.children=[]},get(){return ''}});
  if(animate)e.animate=(frames,options)=>{let reject;const a={frames,options,finished:new Promise((_,r)=>reject=r),cancel(){reject(Error('cancelled'))}};animations.push(a);return a};
  return e;
 }
 function node(s){if(!nodes.has(s))nodes.set(s,element(s.includes('rollAll')?'button':'div'));return nodes.get(s)}
 const roll=node('#rollAll'),clear=node('#clearDice');clear.tagName='BUTTON';
 function setTimer(fn,delay,interval=false){const id=++nextId;timers.set(id,{fn,due:now+delay,delay,interval});return id}
 const math=Object.create(Math);math.random=()=>{draws++;return random()};
 const crypto=motion?{getRandomValues(a){seed=(1664525*seed+1013904223)>>>0;a[0]=seed;return a}}:undefined;
 const document={hidden:false,querySelector:node,querySelectorAll(s){if(s==='.die-card'||s==='#diceList .die-card')return node('#diceList').children;if(s==='#dice button')return [roll,clear,...node('#diceList').querySelectorAll('button')];return []},createElement:element,addEventListener(k,fn){events[k]=fn}};
 const window={matchMedia:()=>({matches:reduced}),addEventListener(k,fn){events[k]=fn}};
 const context=vm.createContext({document,window,crypto,Math:math,Uint32Array,Date,performance:{now:()=>now},localStorage:{getItem:k=>saved.get(k)||null,setItem:(k,v)=>saved.set(k,v)},setTimeout:(fn,d)=>setTimer(fn,d),setInterval:(fn,d)=>setTimer(fn,d,true),clearTimeout:id=>timers.delete(id),clearInterval:id=>timers.delete(id),alert(){},console});
 let source=fs.readFileSync(path.join(__dirname,'../games/helper.html'),'utf8').match(/<script>([\s\S]*?)<\/script>/)[1];
 source=source.slice(0,source.indexOf('  function normalizeScoreState'))+`window.api={state,rollAll,renderDice,addDie,removeDie,removeDieByKind,clearDice,d6Keyframes,d6Pose,D6_UP,D6_FACES,makeD6Cube,finishD6Batch:finishDice3DBatch,polyModel,polyAngles,polyUpAngles,polyBasis,makePolyDie,polyPose,diceMotionKeyframes,get rolling(){return rolling},get run(){return dice3DRun}};})();`;
 vm.runInContext(source,context);
 return {api:window.api,node,animations,events,document,saved,get draws(){return draws},get now(){return now},async advance(ms){const target=now+ms;while(true){const next=[...timers.entries()].filter(([,t])=>t.due<=target).sort((a,b)=>a[1].due-b[1].due||a[0]-b[0])[0];if(!next)break;const [id,t]=next;now=t.due;if(t.interval)t.due+=t.delay;else timers.delete(id);t.fn();await Promise.resolve()}now=target;await Promise.resolve()}};
}
module.exports={helper};
