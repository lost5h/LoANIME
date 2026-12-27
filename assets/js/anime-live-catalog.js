(()=>{'use strict';
const grid=document.getElementById('grid'),search=document.getElementById('search'),filters=document.getElementById('filters');if(!grid||!search||!filters)return;
const API='https://graphql.anilist.co',PAGE_SIZE=50,CACHE_KEY='loanime_anilist_titles_v3',TTL=30*24*60*60*1000,CATALOG_CACHE='loanime_catalog_page_v3',CATALOG_TTL=6*60*60*1000;
const style=document.createElement('style');style.textContent='.live-catalog-tools{display:flex;gap:9px;align-items:center;flex-wrap:wrap;margin:0 0 18px;padding:10px 0}.live-catalog-tools label{display:flex;gap:7px;align-items:center;color:#b9ad99;font-size:11px}.live-catalog-tools select{background:#121212;color:#e9dfca;border:1px solid #51442d;padding:9px 12px;font:inherit;font-size:11px}.live-catalog-tools .live-status{color:#d8b56d;font-size:11px;flex:1;min-width:180px}.live-catalog-card .poster{position:relative}.live-score{position:absolute;left:9px;top:9px;background:#090909e8;border:1px solid #b89658;color:#f0d69c;padding:3px 7px;font-size:10px}.live-source{font-size:9px;color:#a99b80;margin-top:7px}.live-catalog-card .body h2{direction:rtl}.live-catalog-card .body .en{direction:ltr}.catalog-sentinel{height:2px;grid-column:1/-1}';document.head.append(style);
const tools=document.createElement('div');tools.className='live-catalog-tools';tools.innerHTML='<label>ترتيب الأنمي <select id="liveAnimeMode"><option value="popular">الأكثر شعبية</option><option value="trending">الأكثر رواجاً</option><option value="score">الأعلى تقييماً</option><option value="airing">يعرض حالياً</option><option value="upcoming">قادم قريباً</option></select></label><span class="live-status" id="liveAnimeStatus" hidden></span>';grid.before(tools);
const status=tools.querySelector('#liveAnimeStatus'),mode=tools.querySelector('#liveAnimeMode'),sentinel=document.createElement('div');sentinel.className='catalog-sentinel';sentinel.setAttribute('aria-hidden','true');grid.after(sentinel);
let page=1,busy=false,query='',timer=0,searchSeq=0,seen=new Set(),active=false,requestNo=0,hasNext=true,retryTimer=0,controller=null;
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function readCache(){try{return JSON.parse(localStorage.getItem(CACHE_KEY)||'{}')}catch{return{}}}
function readCatalogCache(){try{return JSON.parse(localStorage.getItem(CATALOG_CACHE)||'{}')}catch{return{}}}
function writeCatalogCache(key,value){try{const all=readCatalogCache();all[key]=value;localStorage.setItem(CATALOG_CACHE,JSON.stringify(all))}catch{}}
const titleCache=readCache();function saveCache(){try{localStorage.setItem(CACHE_KEY,JSON.stringify(titleCache))}catch{}}
function queryFor(kind){
 const sort={popular:'POPULARITY_DESC',trending:'TRENDING_DESC',score:'SCORE_DESC',airing:'POPULARITY_DESC',upcoming:'START_DATE'}[kind]||'POPULARITY_DESC';
 const state=kind==='airing'?', status: RELEASING':kind==='upcoming'?', status: NOT_YET_RELEASED':'';
 return 'query ($page: Int, $search: String) { Page(page: $page, perPage: '+PAGE_SIZE+') { pageInfo { currentPage hasNextPage total } media(type: ANIME, isAdult: false, search: $search, sort: '+sort+state+') { id idMal title { romaji english native } coverImage { extraLarge large } averageScore popularity episodes format status seasonYear genres relations { edges { relationType node { id type } } } } } }';
}
function card(a){
 const key=(a.title.romaji||a.title.english||'').toLowerCase(),cached=titleCache[key],arabic=cached&&Date.now()-cached.time<TTL?cached.value:(a.title.english||a.title.romaji||a.title.native||''),title=a.title.english||a.title.romaji||'Anime',genres=(a.genres||[]).slice(0,3);
 return '<a class="card live-catalog-card" data-anilist-id="'+a.id+'" href="anime.html?anilist='+a.id+'"><div class="poster"><img loading="lazy" src="'+esc(a.coverImage?.extraLarge||a.coverImage?.large||'')+'" alt="'+esc(title)+'"><span class="tag">أنمي</span><span class="live-score">★ '+(a.averageScore?(a.averageScore/10).toFixed(1):'—')+'</span></div><div class="body"><div class="en">'+esc(title)+'</div><h2 class="live-ar-title">'+esc(arabic)+'</h2><div class="genres">'+genres.map(g=>'<span>'+esc(g)+'</span>').join('')+'</div><div class="live-source">'+esc([a.seasonYear,a.format,a.episodes?a.episodes+' حلقة':'',a.status==='RELEASING'?'يعرض حالياً':''].filter(Boolean).join(' · '))+'</div><span class="more">التفاصيل والحلقات المتاحة ←</span></div></a>';
}
async function translateVisible(items,current){
 const missing=items.filter(x=>{const k=(x.title.romaji||x.title.english||'').toLowerCase(),v=titleCache[k];return !v||Date.now()-v.time>TTL});
 for(let start=0;start<missing.length;start+=40){
  const chunk=missing.slice(start,start+40);
  try{const r=await fetch('/api/translate',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({texts:chunk.map(x=>x.title.english||x.title.romaji)})});if(!r.ok)throw Error('DeepL '+r.status);const data=await r.json();if(!Array.isArray(data.translations))throw Error('Invalid translation response');chunk.forEach((x,i)=>{const value=data.translations[i]?.text;if(value)titleCache[(x.title.romaji||x.title.english||'').toLowerCase()]={value,time:Date.now()}});saveCache()}catch(e){console.warn('LOANIME title translation:',e)}
 }
 items.forEach(x=>{const key=(x.title.romaji||x.title.english||'').toLowerCase(),value=titleCache[key]?.value,el=grid.querySelector('[data-anilist-id="'+x.id+'"] .live-ar-title');if(value&&el)el.textContent=value});
}
async function load(reset=false){
 if(!active)return;
 if(reset){if(controller)controller.abort();busy=false;requestNo++;page=1;seen.clear();hasNext=true;grid.querySelectorAll('.live-catalog-card,.catalog-empty').forEach(n=>n.remove());}
 if(busy||!hasNext)return;
 busy=true;const current=++requestNo;controller=new AbortController();clearTimeout(retryTimer);
 try{
  const response=await fetch(API,{method:'POST',headers:{'Content-Type':'application/json','Accept':'application/json'},body:JSON.stringify({query:queryFor(mode.value),variables:{page,search:query||null}}),signal:controller.signal});
  if(!response.ok)throw Error('AniList HTTP '+response.status);
  const payload=await response.json();if(payload.errors?.length)throw Error(payload.errors[0].message||'AniList query failed');
  const result=payload.data?.Page;if(!result)throw Error('No catalog data');
  if(current!==requestNo)return;
  const fresh=(result.media||[]).filter(a=>!seen.has(a.id)&&!a.relations?.edges?.some(edge=>edge.relationType==='PREQUEL'&&edge.node?.type==='ANIME'));fresh.forEach(a=>seen.add(a.id));
  if(fresh.length)grid.insertAdjacentHTML('beforeend',fresh.map(card).join(''));
  hasNext=!!result.pageInfo?.hasNextPage;page++;
  if(page===2&&!query)writeCatalogCache(mode.value,{time:Date.now(),media:result.media||[],hasNext});
  status.hidden=false;status.textContent=query?(seen.size?seen.size.toLocaleString('ar')+' نتيجة بحث':'جارٍ البحث في AniList…'):seen.size.toLocaleString('ar')+' أنمي في المكتبة';
  if(fresh.length)translateVisible(fresh,current);
  if(!fresh.length&&hasNext)retryTimer=setTimeout(()=>load(),500);
  if(!hasNext){status.textContent=query?(seen.size?seen.size.toLocaleString('ar')+' نتيجة بحث':'لا توجد نتائج مطابقة في AniList. جرّب اسماً آخر.') :seen.size.toLocaleString('ar')+' أنمي متاح';if(query&&!seen.size)grid.insertAdjacentHTML('beforeend','<div class="empty catalog-empty">لم نعثر على هذا الأنمي في AniList. جرّب الاسم الإنجليزي أو الياباني.</div>');}
 }catch(e){
  if(e.name==='AbortError')return;
  console.warn('LOANIME AniList catalog error:',e);status.hidden=false;status.textContent='تعذر تحديث المكتبة مؤقتاً؛ ستتم إعادة المحاولة تلقائياً.';retryTimer=setTimeout(()=>{if(active)load()},4000);
 }finally{if(current===requestNo)busy=false}
}
async function refreshFirstPage(){
 try{
  const response=await fetch(API,{method:'POST',headers:{'Content-Type':'application/json','Accept':'application/json'},body:JSON.stringify({query:queryFor(mode.value),variables:{page:1,search:null}}),signal:AbortSignal.timeout(18000)});
  if(!response.ok)throw Error('AniList refresh HTTP '+response.status);
  const payload=await response.json(),result=payload.data?.Page;if(!result)return;
  if(!active||query)return;
  const fresh=(result.media||[]).filter(a=>!seen.has(a.id)&&!a.relations?.edges?.some(edge=>edge.relationType==='PREQUEL'&&edge.node?.type==='ANIME'));fresh.forEach(a=>seen.add(a.id));
  if(fresh.length)grid.insertAdjacentHTML('afterbegin',fresh.map(card).join(''));
  writeCatalogCache(mode.value,{time:Date.now(),media:result.media||[],hasNext:!!result.pageInfo?.hasNextPage});
  if(fresh.length)translateVisible(fresh,requestNo);
  status.textContent=seen.size.toLocaleString('ar')+' أنمي في المكتبة';
 }catch(e){console.warn('LOANIME catalog refresh:',e)}
}
function start(){if(active)return;active=true;if(seen.size===0){
  const cached=!query?readCatalogCache()[mode.value]:null;
  if(cached&&Date.now()-cached.time<CATALOG_TTL&&Array.isArray(cached.media)&&cached.media.length){
   const fresh=cached.media.filter(a=>!a.relations?.edges?.some(edge=>edge.relationType==='PREQUEL'&&edge.node?.type==='ANIME'));fresh.forEach(a=>seen.add(a.id));grid.insertAdjacentHTML('beforeend',fresh.map(card).join(''));page=2;hasNext=!!cached.hasNext;status.hidden=false;status.textContent=seen.size.toLocaleString('ar')+' أنمي في المكتبة';translateVisible(fresh,requestNo);
   if(hasNext)load();refreshFirstPage();
  }else load(true);
 }else if(hasNext&&!busy)load()}
const observer=new IntersectionObserver(entries=>{if(entries.some(e=>e.isIntersecting)&&active&&hasNext&&!busy)load()},{rootMargin:'1200px 0px'});observer.observe(sentinel);
let scrollTick=0;window.addEventListener('scroll',()=>{if(scrollTick)return;scrollTick=1;requestAnimationFrame(()=>{scrollTick=0;if(active&&hasNext&&!busy&&sentinel.getBoundingClientRect().top<window.innerHeight+1000)load()})},{passive:true});
filters.addEventListener('click',e=>{const b=e.target.closest('[data-type]');if(!b)return;const showLive=b.dataset.type==='anime';grid.querySelectorAll('.live-catalog-card').forEach(n=>{n.hidden=!showLive});if(showLive){start();status.hidden=false}else{active=false;if(controller)controller.abort();clearTimeout(retryTimer);status.hidden=true}});
mode.addEventListener('change',()=>{if(active){query='';search.value='';load(true)}});
search.addEventListener('input',()=>{clearTimeout(timer);const raw=search.value.trim(),seq=++searchSeq;timer=setTimeout(async()=>{if(!active)return;let normalized=raw;if(raw.split('').some(ch=>{const n=ch.charCodeAt(0);return n>=1536&&n<=1791;})){try{const translated=await fetch('/api/translate',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({texts:[raw],targetLang:'EN'})});if(translated.ok){const data=await translated.json();normalized=data.translations?.[0]?.text||raw;}}catch(e){console.warn('LOANIME search translation:',e)}}if(seq!==searchSeq)return;query=normalized;load(true)},400)});
const initialType=new URLSearchParams(location.search).get('type')||'all';if(initialType==='anime')start();
})();