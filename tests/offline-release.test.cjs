const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const path=require('node:path');
const scope='https://test.example/Waiting-Game/';
const root=path.resolve(__dirname,'..');
function cacheStorage() {
  const maps=new Map();
  const key=x=>typeof x==='string'?x:x.url;
  return {
    keys:async()=>[...maps.keys()],
    delete:async name=>maps.delete(name),
    open:async name=>{
      if(!maps.has(name))maps.set(name,new Map());
      const map=maps.get(name);
      return {match:async x=>map.get(key(x))?.clone(),put:async(x,r)=>map.set(key(x),r.clone()),keys:async()=>[...map.keys()].map(x=>new Request(x))};
    }
  };
}
const items=['a','b'].map(id=>({id,title:id,version:'v2',revision:'new-'+id,url:'games/'+id+'.html',files:[]}));
const manifest={version:'v2',items};
test('individual download does not hide other pending updates',async()=>{
  const caches=cacheStorage(),cache=await caches.open('waiting-game-assets-old');
  for(const item of items)await cache.put(scope+item.url,new Response('saved'));
  let stored=JSON.stringify({manifestVersion:'v1',items:{a:{version:'v1',revision:'old-a'},b:{version:'v1',revision:'old-b'}}});
  const ctx={window:{caches},caches,location:{href:scope},navigator:{onLine:true},localStorage:{getItem:()=>stored,setItem:(k,v)=>stored=v},document:{readyState:'loading',addEventListener(){}},fetch:async()=>new Response(JSON.stringify(manifest)),URL};
  const js=fs.readFileSync(path.join(root,'offline-manager.js'),'utf8').replace('if(document.readyState === "loading")','globalThis.api={els,checkUpdates,markDownloaded,itemNeedsUpdate}; if(document.readyState === "loading")');
  vm.runInNewContext(js,ctx);
  ctx.api.els.status={};
  await ctx.api.checkUpdates();
  assert.match(ctx.api.els.status.textContent,/ゲーム 2 件/);
  ctx.api.markDownloaded([items[0]],manifest);
  await ctx.api.checkUpdates();
  assert.match(ctx.api.els.status.textContent,/ゲーム 1 件/);
  assert.equal(ctx.api.itemNeedsUpdate(items[1],{version:'v2'}),true);
  ctx.api.markDownloaded([items[1]],manifest);
  await ctx.api.checkUpdates();
  assert.match(ctx.api.els.status.textContent,/更新はありません/);
});
async function worker(){
  const caches=cacheStorage(),handlers={};
  const ctx={caches,URL,Request,Response,console,self:{registration:{scope},addEventListener:(type,fn)=>handlers[type]=fn},fetch:async()=>new Response('not found',{status:404})};
  vm.runInNewContext(fs.readFileSync(path.join(root,'service-worker.js'),'utf8')+'\nglobalThis.api={ACTIVE_CACHE,migrateLegacyCaches,cachedResponse,cacheAllAtomically};',ctx);
  const active=await caches.open(ctx.api.ACTIVE_CACHE);
  await active.put(scope+'offline-manifest.json',new Response(JSON.stringify(manifest)));
  return {ctx,caches,active,handlers};
}
test('migration keeps newest legacy game and does not overwrite current core',async()=>{
  const {ctx,caches,active}=await worker();
  await active.put(scope+'index.html',new Response('current'));
  for(const [name,body] of [['old','old'],['newer','newer']]){
    const c=await caches.open('waiting-game-assets-'+name);
    await c.put(scope+items[0].url,new Response(body));
    await c.put(scope+'index.html',new Response(body));
  }
  await ctx.api.migrateLegacyCaches();
  assert.equal(await (await active.match(scope+items[0].url)).text(),'newer');
  assert.equal(await (await active.match(scope+'index.html')).text(),'current');
  assert.deepEqual(await caches.keys(),[ctx.api.ACTIVE_CACHE]);
});
test('network 404 does not overwrite a cached game',async()=>{
  const {active,handlers}=await worker();
  await active.put(scope+items[0].url,new Response('saved'));
  let result;handlers.fetch({request:new Request(scope+items[0].url),respondWith:p=>result=p});
  assert.equal(await (await result).text(),'saved');
  assert.equal(await (await active.match(scope+items[0].url)).text(),'saved');
});
test('failed download leaves saved game intact and removes temporary cache',async()=>{
  const {ctx,caches,active}=await worker();
  await active.put(scope+items[0].url,new Response('saved'));
  ctx.fetch=async url=>url.endsWith('a.html')?new Response('fresh'):new Response('missing',{status:404});
  await assert.rejects(ctx.api.cacheAllAtomically(items.map(i=>i.url),null,'test'),/404/);
  assert.equal(await (await active.match(scope+items[0].url)).text(),'saved');
  assert.deepEqual(await caches.keys(),[ctx.api.ACTIVE_CACHE]);
});
