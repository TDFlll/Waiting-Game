const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

function check(root, {refresh=false, knownBlobs={}}={}) {
  const read = p => fs.readFileSync(path.join(root,p));
  const manifest = JSON.parse(read('offline-manifest.json'));
  const index = read('index.html').toString();
  const worker = read('service-worker.js').toString();
  const app = JSON.parse(read('manifest.webmanifest'));
  const errors = [];
  const assert = (condition,message) => { if(!condition) errors.push(message); };
  const file = p => p === './' ? 'index.html' : p.split('?')[0];
  function blob(p) {
    p=file(p);
    if (!fs.existsSync(path.join(root,p))) {
      if (knownBlobs[p]) return knownBlobs[p];
      errors.push('Missing file: '+p); return '';
    }
    const bytes=read(p);
    return crypto.createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex');
  }
  const cards = [...index.matchAll(/<article class="game-card"[^>]*>[\s\S]*?<\/article>/g)];
  const ids=new Set(),urls=new Set();
  for(const item of manifest.items) {
    assert(!ids.has(item.id),'Duplicate ID: '+item.id);ids.add(item.id);
    assert(!urls.has(item.url),'Duplicate URL: '+item.url);urls.add(item.url);
    const card=cards.find(c=>c[0].includes('data-url="'+item.url+'"'));
    assert(card,'Missing launcher card: '+item.url);
    if(card) {
      assert(card[0].includes('class="game-name">'+item.title+'</div>'),'Title mismatch: '+item.id);
      const tags=card[0].match(/data-tags="([^"]*)"/)?.[1].split(/\s+/)||[];
      const time=card[0].match(/<dt>1プレイ時間<\/dt><dd>([^<]+)<\/dd>/)?.[1]||'';
      const min=Number(time.match(/^\s*(\d+)/)?.[1]||0);
      assert(min===item.minMinutes,'Time mismatch: '+item.id);
      for(const [tag,limit] of [['short',5],['mid',10],['long',20]]) assert(tags.includes(tag)===(min<=limit),'Time filter '+tag+': '+item.id);
    }
    const files=[...new Set([item.url,...item.files])].sort();
    const revision=crypto.createHash('sha256').update(files.map(p=>p+'\0'+blob(p)+'\n').join('')).digest('hex');
    if(refresh) item.revision=revision;
    else assert(item.revision===revision,'Stale revision: '+item.id+' (review version, then run --refresh)');
  }
  for(const card of cards) {
    const url=card[0].match(/data-url="([^"]+)"/)?.[1];
    assert(urls.has(url),'Missing offline listing: '+url);
  }
  for(const p of manifest.core) { blob(p);assert(worker.includes('"'+p+'"'),'Missing worker core: '+p); }
  for(const icon of app.icons) assert(manifest.core.includes(icon.src),'Missing core icon: '+icon.src);
  assert(index.includes('LAUNCHER '+manifest.launcherVersion),'Launcher version mismatch');
  assert(worker.includes('SW_VERSION = "'+manifest.version+'"'),'Worker release mismatch');
  for(const id of ['dice','aquarium']) {
    const item=manifest.items.find(i=>i.id===id);
    assert(item && read(item.url).toString().includes(item.version),'Game version mismatch: '+id);
  }
  if(errors.length) throw Error(errors.join('\n'));
  if(refresh) fs.writeFileSync(path.join(root,'offline-manifest.json'),JSON.stringify(manifest,null,2)+'\n');
  console.log('Release check passed: '+manifest.items.length+' titles, '+manifest.core.length+' core paths');
}
module.exports={check};
if(require.main===module) {
  try { check(path.resolve(__dirname,'..'),{refresh:process.argv.includes('--refresh')}); }
  catch(e) { console.error(e.message);process.exitCode=1; }
}
