(function(){
  "use strict";

  var META_KEY = "waitingGamesOfflineMetaV1";
  var MANIFEST_URL = "offline-manifest.json";
  var els = {};
  var manifest = null;
  var swReady = false;
  var activeRequest = null;
  var renderGeneration = 0;
  var manifestRequest = null;

  function $(id){return document.getElementById(id)}
  function setStatus(text){if(els.status)els.status.textContent=text}
  function setProgress(done,total){
    var pct = total ? Math.round(done / total * 100) : 0;
    if(els.progress)els.progress.style.width = pct + "%";
  }
  function onlineText(){return navigator.onLine ? "ONLINE" : "OFFLINE"}
  function loadMeta(){try{return JSON.parse(localStorage.getItem(META_KEY)||"{}")||{}}catch(e){return {}}}
  function saveMeta(meta){try{localStorage.setItem(META_KEY,JSON.stringify(meta))}catch(e){}}
  function itemFiles(item){return [item.url].concat(item.files||[])}
  function allFiles(m){
    var files = (m.core||[]).slice();
    (m.items||[]).forEach(function(item){files = files.concat(itemFiles(item))});
    return unique(files);
  }
  function unique(list){return Array.from(new Set(list))}
  function absolute(path){return new URL(path, location.href).href}
  function normalizePath(path){
    var url = new URL(path, location.href);
    url.hash = "";
    return url.href;
  }
  async function cacheHas(path){
    if(!("caches" in window))return false;
    var key = normalizePath(path);
    var names = (await caches.keys()).filter(function(name){return name.startsWith("waiting-game-assets-")}).reverse();
    for(var i=0;i<names.length;i++){
      var response=await (await caches.open(names[i])).match(key);
      if(response && response.ok)return true;
    }
    return false;
  }
  async function itemSaved(item){
    var files = unique(itemFiles(item));
    for(var i=0;i<files.length;i++){
      if(!(await cacheHas(files[i])))return false;
    }
    return true;
  }
  function itemNeedsUpdate(item,record){
    return !record || record.version!==item.version || !item.revision || record.revision!==item.revision;
  }
  function syncButtons(){
    var disabled=!!activeRequest || !manifest || !swReady || !navigator.onLine;
    if(els.downloadAll)els.downloadAll.disabled=disabled;
    if(els.updateAll)els.updateAll.disabled=disabled;
    if(els.checkUpdates)els.checkUpdates.disabled=!!activeRequest || !navigator.onLine;
    if(els.refresh)els.refresh.disabled=!!activeRequest;
    if(els.list)Array.prototype.forEach.call(els.list.querySelectorAll("button"),function(btn){btn.disabled=disabled});
  }
  function updateOnlineState(){if(els.online)els.online.textContent=onlineText()}

  async function loadManifest(options){
    if(manifestRequest)return manifestRequest;
    manifestRequest=(async function(){
      var res=await fetch(MANIFEST_URL,{cache:options&&options.fresh?"no-store":"default"});
      if(!res.ok)throw new Error("offline-manifest.jsonを取得できませんでした");
      var next=await res.json();
      if(!next || !Array.isArray(next.items))throw new Error("オフライン情報が不正です");
      manifest=next;syncButtons();return manifest;
    })();
    try{return await manifestRequest}finally{manifestRequest=null}
  }
  // UPDATE and offline manager use exactly the same manifest.
  window.WGReleaseInfo={getManifest:async function(){return manifest||await loadManifest({fresh:navigator.onLine})}};

  async function inspectItems(m){
    var meta=loadMeta(),rows=[];
    for(var i=0;i<m.items.length;i++){
      var item=m.items[i],saved=await itemSaved(item),record=meta.items&&meta.items[item.id];
      rows.push({item:item,saved:saved,record:record,update:saved&&itemNeedsUpdate(item,record)});
    }
    return rows;
  }
  async function renderList(rows){
    if(!els.list || !manifest)return;
    var generation=++renderGeneration;
    rows=rows||await inspectItems(manifest);
    if(generation!==renderGeneration)return;
    var fragment=document.createDocumentFragment();
    rows.forEach(function(entry){
      var item=entry.item,saved=entry.saved,record=entry.record,update=entry.update;
      var row=document.createElement("div");
      row.className="offline-row "+(update?"update":saved?"saved":"");
      row.innerHTML='<div><div class="offline-name"></div><div class="offline-state"></div></div><button type="button"></button>';
      row.querySelector(".offline-name").textContent=item.title;
      row.querySelector(".offline-state").textContent=update?"更新推奨 / "+(record?record.version:"保存版不明")+" → "+item.version:saved?"保存済み / "+item.version:"未保存 / "+item.version;
      var btn=row.querySelector("button");btn.textContent=saved?"更新":"保存";
      btn.addEventListener("click",downloadItem.bind(null,item));
      fragment.appendChild(row);
    });
    els.list.replaceChildren(fragment);syncButtons();
  }

  function markDownloaded(items,downloadManifest){
    var meta = loadMeta();
    meta.manifestVersion = downloadManifest.version;
    meta.savedAt = new Date().toISOString();
    meta.items = meta.items || {};
    items.forEach(function(item){
      meta.items[item.id] = { version:item.version, revision:item.revision, savedAt:meta.savedAt };
    });
    saveMeta(meta);
  }

  function sendCacheRequest(urls){
    return new Promise(function(resolve,reject){
      if(!navigator.serviceWorker.controller){
        reject(new Error("Service Workerの準備がまだ完了していません。ページを再読み込みしてから再試行してください。"));
        return;
      }
      var requestId = "cache-" + Date.now() + "-" + Math.random().toString(16).slice(2);
      var timer=setTimeout(function(){reject(new Error("保存完了を確認できませんでした。状態更新または再読み込みしてから再試行してください。"))},180000);
      activeRequest={id:requestId,resolve:function(data){clearTimeout(timer);resolve(data)},reject:function(err){clearTimeout(timer);reject(err)}};
      try{navigator.serviceWorker.controller.postMessage({type:"CACHE_URLS",requestId:requestId,urls:urls.map(absolute)})}
      catch(error){activeRequest.reject(error)}
    });
  }

  async function downloadItems(items,label){
    if(activeRequest)return;
    if(!manifest){setStatus("更新情報を取得できません。状態更新をお試しください。");return}
    if(!navigator.onLine){
      setStatus("オフライン中です。新規保存・更新にはWi-Fi接続が必要です。");
      return;
    }
    if(!swReady){
      setStatus("Service Workerを準備中です。数秒後に再試行してください。");
      return;
    }
    var downloadManifest=manifest;
    var files=unique((downloadManifest.core||[]).concat(items.reduce(function(acc,item){return acc.concat(itemFiles(item))},[])));
    setProgress(0,files.length);
    setStatus((label||"保存") + "を開始します。0 / " + files.length);
    toggleButtons(true);
    try{
      await sendCacheRequest(files);
      markDownloaded(items,downloadManifest);
      setProgress(files.length,files.length);
      setStatus((label||"保存") + "が完了しました。保存済みファイル " + files.length + " / " + files.length);
      await renderList();
    }catch(error){
      setStatus("保存に失敗しました: " + (error.message || error));
    }finally{
      activeRequest = null;
      syncButtons();
    }
  }

  function toggleButtons(disabled){
    [els.downloadAll,els.checkUpdates,els.updateAll,els.refresh].forEach(function(btn){if(btn)btn.disabled=disabled});
    if(els.list)Array.prototype.forEach.call(els.list.querySelectorAll("button"),function(btn){btn.disabled=disabled});
  }

  function downloadAll(){if(manifest)downloadItems(manifest.items||[],"一括ダウンロード")}
  function downloadItem(item){downloadItems([item],item.title + "の保存")}

  async function checkUpdates(){
    if(!navigator.onLine){
      setStatus("オフライン中です。保存済みゲームは開けますが、更新確認はWi-Fi接続中に実行してください。");
      await renderList();
      return;
    }
    try{
      await loadManifest({fresh:true});
      var meta=loadMeta(),rows=await inspectItems(manifest);
      var updates=rows.filter(function(r){return r.update}).length,unsaved=rows.filter(function(r){return !r.saved}).length;
      var coreChanged=meta.manifestVersion!==manifest.version;
      setStatus(updates||coreChanged?"更新候補：ゲーム "+updates+" 件"+(coreChanged?"・共通ファイル":"")+"。未保存 "+unsaved+" 件。必要に応じて更新してください。":"保存済みゲームに更新はありません。未保存 "+unsaved+" 件。");
      await renderList(rows);
    }catch(error){
      setStatus("更新確認に失敗しました: " + (error.message || error));
    }
  }

  function updateAll(){if(manifest)downloadItems(manifest.items||[],"一括更新")}

  async function refresh(){
    updateOnlineState();syncButtons();
    if(activeRequest)return;
    if(!manifest){
      try{await loadManifest({fresh:navigator.onLine})}catch(e){try{await loadManifest()}catch(err){}}
    }
    await renderList();
    if(manifest&&swReady)setStatus(navigator.onLine ? "オンラインです。保存・更新を実行できます。" : "オフラインです。保存済みの項目を起動できます。");
  }

  async function interceptPlay(event){
    var btn = event.target.closest && event.target.closest(".play");
    if(!btn || navigator.onLine)return;
    var url = btn.getAttribute("data-url");
    if(!url)return;
    event.preventDefault();
    event.stopPropagation();
    var item=manifest&&manifest.items.find(function(i){return i.url===url});
    if(await (item?itemSaved(item):cacheHas(url))){
      location.href = url;
      return;
    }
    setStatus("この項目はまだオフライン保存されていません。Wi-Fi接続中にページ下部の「オフラインDL」から保存してください。");
    var modal = $("modal"), title = $("modalTitle"), text = $("modalText");
    if(modal && title && text){
      title.textContent = "オフライン未保存";
      text.textContent = "このゲームはまだ端末に保存されていません。Wi-Fiに接続してページ下部の「オフラインDL」から保存してください。";
      modal.classList.add("show");
    }
  }

  function bindMessages(){
    if(!("serviceWorker" in navigator))return;
    navigator.serviceWorker.addEventListener("message",function(event){
      var data = event.data || {};
      if(activeRequest && data.requestId===activeRequest.id && data.type === "CACHE_PROGRESS"){
        setProgress(data.done,data.total);
        setStatus("保存中: " + data.done + " / " + data.total);
      }
      if(activeRequest && data.requestId === activeRequest.id && data.type === "CACHE_DONE"){
        activeRequest.resolve(data);
      }
      if(activeRequest && data.requestId === activeRequest.id && data.type === "CACHE_ERROR"){
        activeRequest.reject(new Error(data.message || "保存に失敗しました"));
      }
    });
  }

  async function registerServiceWorker(){
    if(!("serviceWorker" in navigator)){
      setStatus("このブラウザはService Workerに対応していません。");
      return;
    }
    try{
      var registration = await navigator.serviceWorker.register("service-worker.js", { scope:"./" });
      await navigator.serviceWorker.ready;
      swReady = true;syncButtons();
      if(!navigator.serviceWorker.controller){
        setStatus("Service Workerを有効化しました。オフライン保存前に一度ページを再読み込みしてください。");
      }else{
        setStatus("Service Workerの準備が完了しました。");
      }
      if(registration.waiting){
        registration.waiting.postMessage({type:"SKIP_WAITING"});
      }
    }catch(error){
      setStatus("Service Workerの登録に失敗しました: " + (error.message || error));
    }
  }

  async function init(){
    els = {
      online:$("offlineOnlineState"),
      list:$("offlineList"),
      status:$("offlineStatus"),
      progress:$("offlineProgressBar"),
      downloadAll:$("offlineDownloadAll"),
      checkUpdates:$("offlineCheckUpdates"),
      updateAll:$("offlineUpdateAll"),
      refresh:$("offlineRefresh")
    };
    if(!els.status)return;
    updateOnlineState();syncButtons();
    window.addEventListener("online",refresh);
    window.addEventListener("offline",refresh);
    document.addEventListener("click",interceptPlay,true);
    bindMessages();
    els.downloadAll && els.downloadAll.addEventListener("click",downloadAll);
    els.checkUpdates && els.checkUpdates.addEventListener("click",checkUpdates);
    els.updateAll && els.updateAll.addEventListener("click",updateAll);
    els.refresh && els.refresh.addEventListener("click",refresh);
    try{
      await loadManifest({fresh:navigator.onLine});
      await renderList();
    }catch(error){
      setStatus("オフライン情報の読み込みに失敗しました: " + (error.message || error));
    }
    await registerServiceWorker();
    await refresh();syncButtons();
  }

  if(document.readyState === "loading")document.addEventListener("DOMContentLoaded",init);
  else init();
})();
