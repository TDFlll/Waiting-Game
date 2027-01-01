const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),{execFileSync}=require('node:child_process');
const root=path.resolve(__dirname,'..'),source=fs.readFileSync(path.join(root,'shared/game-navigation.html'),'utf8');
const script=source.match(/<script data-wg-navigation>([\s\S]*?)<\/script>/)[1];
function run(name,zoom=1,withRules=true){
 const el=()=>({dataset:{},style:{},children:[],attributes:{},append(...c){this.children.push(...c)},setAttribute(k,v){this.attributes[k]=v}});
 const home=el(),duplicate=el(),options=el(),rules=el(),body=el(),head=el(),docRoot=el(),events={};body.prepend=(...c)=>body.children.unshift(...c);
 const props={};docRoot.style={zoom:String(zoom),setProperty(k,v){props[k]=v}};
 const original=()=>true;home.onclick=original;options.onclick=original;
 const document={documentElement:docRoot,body,head,querySelectorAll:()=>[home,duplicate],getElementById:id=>id==='wgGameOptionsButton'?options:withRules?rules:null,createElement:el};
 vm.runInNewContext(script,{document,location:{pathname:'/games/'+name+'.html'},window:{addEventListener(k,fn){events[k]=fn}}});
 return {nav:body.children[0],home,duplicate,options,rules,original,docRoot,props,events};
}
test('all launcher titles contain the exact canonical shared navigation',()=>{execFileSync(process.execPath,['scripts/sync-game-navigation.cjs','--check'],{cwd:root,stdio:'pipe'});});
test('navigation moves existing controls without replacing their event handlers; duplicates are hidden',()=>{
 const x=run('memory-line');assert.equal(x.nav.id,'wgGameNavigation');assert.deepEqual(x.nav.children,[x.home,x.rules,x.options]);assert.equal(x.home.textContent,'← GAME');assert.equal(x.home.onclick,x.original);assert.equal(x.options.onclick,x.original);assert.equal(x.duplicate.hidden,true);
});
test('navigation stays independently sized as game display zoom changes and supports titles without separate rules',()=>{
 const x=run('new-game',1.5,false);assert.deepEqual(x.nav.children,[x.home,x.options]);assert.equal(x.docRoot.dataset.wgNavigationDefault,'');assert.equal(x.props['--wg-nav-inverse'],String(1/1.5));assert.match(x.props['--wg-nav-space'],/\/ 1.5\)/);x.docRoot.style.zoom='0.75';x.events.wgdisplaychange();assert.equal(x.props['--wg-nav-inverse'],String(1/.75));
});
