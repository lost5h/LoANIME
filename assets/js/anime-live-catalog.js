(()=>{'use strict';
const grid=document.getElementById('grid'),search=document.getElementById('search'),filters=document.getElementById('filters');if(!grid||!search||!filters)return;
const API='/api/anime-catalog',PAGE_SIZE=50,CACHE_KEY='loanime_anilist_titles_v2',TTL=30*24*60*60*1000;
const style=document.createElement('style');style.textContent='.live-catalog-tools{display:flex;gap:9px;align-items:center;flex-wrap:wrap;margin:0 0 18px;padding:13px;background:#111;border:1px solid #302b22}.live-catalog-tools label{display:flex;gap:7px;align-items:center;color:#b9ad99;font-size:11px}.live-catalog-tools select{background:#121212;color:#e9dfca;border:1px solid #51442d;padding:9px 12px;font:inherit;font-size:11px}.live-catalog-tools .live-status{color:#d8b56d;font-size:11px;flex:1;min-width:180px}.live-catalog-card .poster{position:relative}.live-score{position:absolute;left:9px;top:9px;background:#090909e8;border:1px solid #b89658;color:#f0d69c;padding:3px 7px;font-size:10px}.live-source{font-size:9px;color:#a99b80;margin-top:7px}.live-catalog-card .body h2{direction:rtl}.live-catalog-card .body .en{direction:ltr}.catalog-sentinel{height:2px;grid-column:1/-1}';document.head.append(style);
const tools=document.createElement('div');tools.className='live-catalog-tools';tools.innerHTML='<label>ترتيب الأنمي <select id="liveAnimeMode"><option value="popular">الأكثر شعبية</option><option value="trending">الأكثر رواجاً</option><option value="score">الأعلى تقييماً</option><option value="airing">يعرض حالياً</option><option value="upcoming">قادم قريباً</option></select></label><span class="live-status" id="liveAnimeStatus">جارٍ تجهيز مكتبة الأنمي تلقائياً...</span>';grid.before(tools);
const status=tools.querySelector('#liveAnimeStatus'),mode=tools.querySelector('#liveAnimeMode');
const sentinel=document.createElement('div');sentinel.className='catalog-sentinel';sentinel.setAttribute('aria-hidden','true');grid.after(sentinel);
let page=1,busy=false,query='',timer=0,seen=new Set(),active=false,requestNo=0,hasNext=true;
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function readCache(){try{return JSON.parse(localStorage.getItem(CACHE_KEY)||'{}')}catch{return{}}}
const titleCache=readCache();function saveCache(){try{localStorage.setItem(CACHE_KEY,JSON.stringify(titleCache))}catch{}}
async function translateTitles(items){
 const values=items.map(x=>x.title.english||x.title.romaji||x.title.native||'Anime');
 for(let start=0;start<items.length;start+=40){
  const chunk=items.slice(start,start+40),missing=chunk.filter(x=>{const v=titleCache[x.title.romaji.toLowerCase()];return !v||Date.now()-v.time>TTL});
  if(!missing.length)continue;
  try{
   const r=await fetch('/api/translate',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({texts:missing.map(x=>x.title.english||x.title.romaji)})});
   if(!r.ok)throw Error('DeepL '+r.status);const data=await r.json();if(!Array.isArray(data.translations))throw Error('Invalid translation response');
   missing.forEach((x,i)=>{const value=data.translations[i]?.text;if(value)titleCache[x.title.romaji.toLowerCase()]={value,time:Date.now()}});
   saveCache();
  }catch(e){console.warn('LOANIME anime title translation unavailable',e)}
 }
 return items.map((x,i)=>titleCache[x.title.romaji.toLowerCase()]?.value||values[i]);
}
function card(a,arabic){
 const title=a.title.english||a.title.romaji||'Anime',genres=(a.genres||[]).slice(0,3);
 return '<a class="card live-catalog-card" href="anime.html?anilist='+a.id+'"><div class="poster"><img loading="lazy" src="'+esc(a.coverImage?.extraLarge||a.coverImage?.large||'')+'" alt="'+esc(title)+'"><span class="tag">أنمي</span><span class="live-score">★ '+(a.averageScore?(a.averageScore/10).toFixed(1):'—')+'</span></div><div class="body"><div class="en">'+esc(title)+'</div><h2>'+esc(arabic)+'</h2><div class="genres">'+genres.map(g=>'<span>'+esc(g)+'</span>').join('')+'</div><div class="live-source">'+esc([a.seasonYear,a.format,a.episodes?a.episodes+' حلقة':'',a.status==='RELEASING'?'يعرض حالياً':''].filter(Boolean).join(' · '))+'</div><span class="more">التفاصيل والحلقات المتاحة ←</span></div></a>';
}
function queryFor(kind){
 const sort={popular:'POPULARITY_DESC',trending:'TRENDING_DESC',score:'SCORE_DESC',airing:'POPULARITY_DESC',upcoming:'START_DATE'}[kind]||'POPULARITY_DESC';
 const state=kind==='airing'?', status: RELEASING':kind==='upcoming'?', status: NOT_YET_RELEASED':'';
 return 'query ($page: Int, $search: String) { Page(page: $page, perPage: '+PAGE_SIZE+') { pageInfo { currentPage hasNextPage total } media(type: ANIME, isAdult: false, search: $search, sort: '+sort+state+') { id idMal title { romaji english native } coverImage { extraLarge large } averageScore popularity episodes format status seasonYear genres } } }';
}
async function load(reset=false){
 if(busy||(!hasNext&&!reset))return;
 busy=true;active=true;const current=++requestNo;
 if(reset){page=1;seen.clear();hasNext=true;grid.querySelectorAll('.live-catalog-card').forEach(n=>n.remove())}
 status.textContent=reset?'جارٍ جلب الأنميات وإضافتها إلى المكتبة...':'جارٍ تحميل المزيد من الأنميات تلقائياً...';
 try{
  const response=await fetch(API,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({page,search:query||null,sort:mode.value})});
  if(!response.ok)throw Error('Catalog HTTP '+response.status);
  const payload=await response.json();if(payload.errors?.length)throw Error(payload.errors[0].message||'AniList query failed');
  const result=payload.data?.Page;if(!result)throw Error('لا توجد بيانات من المصدر');
  const fresh=(result.media||[]).filter(a=>!seen.has(a.id));fresh.forEach(a=>seen.add(a.id));
  const arabic=await translateTitles(fresh);if(current!==requestNo)return;
  fresh.forEach((a,i)=>grid.insertAdjacentHTML('beforeend',card(a,arabic[i])));
  hasNext=!!result.pageInfo?.hasNextPage;page++;
  status.textContent='المكتبة جاهزة: '+seen.size.toLocaleString('ar')+' أنمي محمّل. يستمر جلب بقية الأعمال تلقائياً أثناء التصفح.';
  if(!fresh.length&&hasNext){status.textContent='جارٍ تجاوز النتائج المكررة...';if(page<result.pageInfo.total+1)setTimeout(()=>load(),100)}
  if(!hasNext)status.textContent='اكتمل تحميل جميع النتائج المتاحة لهذا الترتيب ('+seen.size.toLocaleString('ar')+' أنمي).';
 }catch(e){status.textContent='تعذر تحديث المكتبة الآن؛ أعد تحميل الصفحة للمحاولة.';console.warn('LOANIME catalog error',e)}
 finally{busy=false}
}
const observer=new IntersectionObserver(entries=>{if(entries.some(e=>e.isIntersecting)&&active&&hasNext&&!busy)load()},{rootMargin:'1000px 0px'});
observer.observe(sentinel);
function start(){if(active)return;active=true;load(true)}
filters.addEventListener('click',e=>{const b=e.target.closest('[data-type]');if(!b)return;if(b.dataset.type==='anime'){start()}else{active=false;requestNo++;hasNext=false;grid.querySelectorAll('.live-catalog-card').forEach(n=>n.remove());status.textContent='تُحمّل مكتبة الأنمي تلقائياً عند اختيار قسم الأنمي.'}});
mode.addEventListener('change',()=>{if(active){query='';search.value='';load(true)}});
search.addEventListener('input',()=>{clearTimeout(timer);timer=setTimeout(()=>{if(active){query=search.value.trim();load(true)}},500)});
if(new URLSearchParams(location.search).get('type')==='anime')start();
})();