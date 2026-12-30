(()=>{'use strict';
const $=(s,r=document)=>r.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const read=(k,f=[])=>{try{const x=JSON.parse(localStorage.getItem(k)||'null');return Array.isArray(x)?x:f}catch{return f}};
const save=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch{}};
const loadData=()=>new Promise(resolve=>{if(window.LOANIME_WORKS||window.LOANIME_ARTICLES)return resolve();const s=document.createElement('script');s.src='data.js';s.onload=resolve;s.onerror=resolve;document.head.append(s)});
function restoreScroll(){const key='loanime-scroll:'+location.pathname+location.search;try{const y=sessionStorage.getItem(key);if(y!==null){sessionStorage.removeItem(key);requestAnimationFrame(()=>window.scrollTo(0,Number(y)||0))}window.addEventListener('pagehide',()=>{try{sessionStorage.setItem(key,String(window.scrollY))}catch{}},{once:true})}catch{}}
function addBackToTop(){if($('#neoBackToTop'))return;const b=document.createElement('button');b.id='neoBackToTop';b.type='button';b.textContent='↑';b.setAttribute('aria-label','العودة إلى أعلى الصفحة');b.addEventListener('click',()=>window.scrollTo({top:0,behavior:'smooth'}));document.body.append(b);const update=()=>b.classList.toggle('visible',window.scrollY>420);window.addEventListener('scroll',update,{passive:true});update()}
function rememberCurrent(){if(!location.pathname.endsWith('/work.html')&&!location.pathname.endsWith('work.html'))return;const id=new URLSearchParams(location.search).get('id');if(!id)return;const history=read('loanime-recent-works').filter(x=>x!==id);history.unshift(id);save('loanime-recent-works',history.slice(0,12))}
const workUrl=w=>'work.html?id='+encodeURIComponent(w.id);
function makeSearch(){
 if($('#neoSearchModal'))return;
 const trigger=document.createElement('button');trigger.className='neo-search-trigger';trigger.type='button';trigger.innerHTML='<span class="neo-search-icon">⌕</span><span>ابحث في LOANIME</span><kbd>/</kbd>';trigger.setAttribute('aria-label','البحث في LOANIME');
 const placeTrigger=()=>{const main=$('body.neo-app>main')||$('main');if(!main)return false;const hero=main.querySelector('.hero');if(hero){hero.insertAdjacentElement('beforebegin',trigger)}else{main.prepend(trigger)}return true};if(!placeTrigger()){const observer=new MutationObserver(()=>{if(placeTrigger())observer.disconnect()});observer.observe(document.body,{childList:true,subtree:true});setTimeout(()=>observer.disconnect(),6000)}
 const style=document.createElement('style');style.id='neoSearchOverlayStyle';style.textContent=' .neo-search-trigger{display:flex;align-items:center;justify-content:center;gap:15px;width:min(760px,100%);min-height:68px;margin:0 auto 22px;padding:13px 22px;border:1px solid rgba(126,181,196,.42);border-radius:18px;background:linear-gradient(120deg,rgba(20,44,49,.96),rgba(15,26,39,.98));color:#f4e9d8;font-size:clamp(16px,2vw,22px);font-weight:700;box-shadow:0 12px 35px #0003;cursor:pointer;transition:.2s}.neo-search-trigger:hover{border-color:#61c9e8;transform:translateY(-2px);box-shadow:0 14px 38px #1a9fbd22}.neo-search-trigger .neo-search-icon{color:#67d6f2;font-size:27px}.neo-search-trigger kbd{margin-inline-start:auto;padding:5px 11px;border:1px solid #477184;border-radius:9px;color:#9bc4d2;background:#10202b;font:600 13px Outfit}@media(max-width:700px){.neo-search-trigger{min-height:56px;margin-bottom:15px;border-radius:14px;font-size:16px}}#neoSearchModal.neo-search-modal{position:fixed!important;inset:0!important;z-index:99999!important;display:none!important;align-items:flex-start!important;justify-content:center!important;padding:clamp(72px,11vh,132px) 16px 24px!important;background:rgba(3,7,13,.78)!important;backdrop-filter:blur(14px)!important;overflow-y:auto!important}#neoSearchModal.neo-search-modal.open{display:flex!important}#neoSearchModal .neo-search-dialog{width:min(700px,100%)!important;max-height:min(690px,calc(100dvh - 110px))!important;overflow:auto!important;margin:0!important;border-radius:22px!important;padding:clamp(16px,3vw,25px)!important;background:linear-gradient(145deg,#172a34 0%,#0b1722 58%,#101526 100%)!important;border:1px solid rgba(118,190,211,.5)!important;box-shadow:0 28px 100px rgba(0,0,0,.72),0 0 38px rgba(46,158,190,.12)!important}#neoSearchModal .neo-search-head{gap:16px}#neoSearchModal .neo-search-head b{font-size:clamp(17px,2.5vw,21px)}#neoSearchModal .neo-search-input{min-height:56px;border-radius:14px;background:#07131e!important}#neoSearchModal .neo-search-input input{font-size:16px!important}#neoSearchModal .neo-search-results{max-height:min(48vh,420px);overflow-y:auto;overscroll-behavior:contain;padding:2px}#neoSearchModal .neo-search-result{min-height:68px}#neoSearchModal .neo-search-result img{width:48px;height:58px}@media(max-width:600px){#neoSearchModal.neo-search-modal{padding:calc(env(safe-area-inset-top) + 58px) 10px calc(env(safe-area-inset-bottom) + 14px)!important}#neoSearchModal .neo-search-dialog{max-height:calc(100dvh - 86px)!important;border-radius:17px!important}#neoSearchModal .neo-search-result{gap:9px;padding:7px}#neoSearchModal .neo-search-result i{font-size:8px}}';document.head.append(style);
 const modal=document.createElement('div');modal.id='neoSearchModal';modal.className='neo-search-modal';modal.innerHTML='<section class="neo-search-dialog" role="dialog" aria-modal="true" aria-label="البحث في LOANIME"><div class="neo-search-head"><div><b>اكتشف ما تبحث عنه</b><small>بحث موحّد في الأنمي والمانهوا والأفلام والمسلسلات</small></div><button type="button" class="neo-search-close" aria-label="إغلاق">✕</button></div><label class="neo-search-input"><span>⌕</span><input type="search" placeholder="اكتب اسم الأنمي أو الفيلم أو المانهوا..." autocomplete="off"><kbd>ESC</kbd></label><div class="neo-search-hint">اكتب اسم العمل بالعربية أو الإنجليزية، وستظهر النتائج هنا مباشرة.</div><div class="neo-search-results" aria-live="polite"><div class="neo-search-empty">ابدأ بكتابة اسم العمل للبحث.</div></div></section>';
 document.body.append(modal);const input=$('input',modal),results=$('.neo-search-results',modal);let timer=0,controller=null,requestId=0;
 const close=()=>{modal.classList.remove('open');document.body.classList.remove('neo-search-open');if(controller)controller.abort();trigger.focus()};
 const open=()=>{modal.classList.add('open');document.body.classList.add('neo-search-open');input.value='';results.innerHTML='<div class="neo-search-empty">اكتب اسم عمل أو فيلم أو مسلسل للعثور عليه.</div>';setTimeout(()=>input.focus(),40)};
 trigger.addEventListener('click',open);$('.neo-search-close',modal).addEventListener('click',close);modal.addEventListener('click',e=>{if(e.target===modal)close()});modal.addEventListener('keydown',e=>{if(e.key==='Tab'){const focusables=[...modal.querySelectorAll('button,input,a[href]')].filter(x=>!x.disabled);if(!focusables.length)return;const first=focusables[0],last=focusables[focusables.length-1];if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus()}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus()}}});
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&modal.classList.contains('open'))close();if(e.key==='/'&&!/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)&&!e.ctrlKey&&!e.metaKey){e.preventDefault();open()}});
 const render=(items)=>{results.innerHTML=items.length?items.slice(0,18).map(x=>'<a class="neo-search-result" href="'+esc(x.href)+'"><img loading="lazy" src="'+esc(x.image||'assets/images/placeholder.webp')+'" alt=""><span><b>'+esc(x.title)+'</b><small>'+esc(x.subtitle||'')+'</small></span><i>'+esc(x.label||'عمل')+'</i></a>').join(''):'<div class="neo-search-empty">لم نعثر على نتائج مطابقة. جرّب كتابة الاسم باللغة الأخرى.</div>'};
 async function fetchAnimeSearch(q,signal){
  const url=new URL('/api/kitsu',location.origin);
  url.searchParams.set('mode','collection');url.searchParams.set('type','anime');
  url.searchParams.set('query',q);url.searchParams.set('sort','popular');url.searchParams.set('limit','20');
  const response=await fetch(url,{signal});
  const payload=await response.json().catch(()=>({}));
  if(!response.ok)throw Error(payload.message||payload.error||('Kitsu HTTP '+response.status));
  return (payload.data||[]).map(x=>({
   title:x.title?.english||x.title?.romaji||x.title?.native||'أنمي',
   titleAlt:x.title?.romaji||x.title?.native||'',
   subtitle:'أنمي · '+(x.seasonYear||'')+' · Kitsu',
   image:x.coverImage?.extraLarge||x.coverImage?.large||'',
   href:'anime.html?kitsu='+encodeURIComponent(x.id),
   label:'أنمي'
  }));
 }
 async function fetchManhwaSearch(q,signal){
  const url=new URL('/api/comick',location.origin);
  url.searchParams.set('mode','search');url.searchParams.set('query',q);
  url.searchParams.set('page','1');url.searchParams.set('limit','18');url.searchParams.set('origin','all');
  const response=await fetch(url,{signal});
  const payload=await response.json().catch(()=>({}));
  if(!response.ok)throw Error(payload.message||payload.error||('Comick HTTP '+response.status));
  return (payload.data||[]).map(x=>{
   const cover=Array.isArray(x.md_covers)?x.md_covers[0]:null;
   const image=x.cover_url||x.image|| (cover?.b2key?'https://meo.comick.pictures/'+cover.b2key:'');
   return {title:x.title||x.title_en||x.slug||'مانهوا',subtitle:'مانهوا · Comick',image,
    href:'work.html?type=manhwa&id='+encodeURIComponent(x.hid||x.slug||x.id||''),
    label:'مانهوا'};
  }).filter(x=>x.href.endsWith('=')===false);
 }
 async function search(q,id){
  if(controller)controller.abort();controller=new AbortController();const signal=controller.signal;
  const local=(window.LOANIME_WORKS||[]).filter(w=>(String(w.title||'')+' '+String(w.titleAr||'')+' '+(w.genre||[]).join(' ')+' '+String(w.typeLabel||'')).toLocaleLowerCase().includes(q)).slice(0,8).map(w=>({title:w.titleAr||w.title,subtitle:[w.typeLabel,w.year].filter(Boolean).join(' · '),image:w.image,href:workUrl(w),label:'المكتبة'}));
  const articles=(window.LOANIME_ARTICLES||[]).filter(a=>(String(a.title||'')+' '+String(a.summary||'')+' '+String(a.categoryName||'')).toLocaleLowerCase().includes(q)).slice(0,3).map(a=>({title:a.title,subtitle:a.categoryName||'مقال',image:a.image,href:'article.html?id='+encodeURIComponent(a.id),label:'مقال'}));
  render([...local,...articles]);results.insertAdjacentHTML('afterbegin','<div class="neo-search-loading">جارٍ البحث في المصادر المباشرة…</div>');
  const tasks=[
   fetchAnimeSearch(q,signal),
   fetch('/api/tmdb?kind=search&query='+encodeURIComponent(q)+'&media=all&page=1',{signal}).then(async r=>{const d=await r.json().catch(()=>({}));if(!r.ok)throw Error(d.message||d.error||'TMDB search failed');return (d.results||[]).filter(x=>x.media_type==='movie'||(x.media_type==='tv'&&!(x.genre_ids||[]).includes(16))).map(x=>({title:x.title||x.name,titleAlt:x.original_name||x.original_title,mediaType:x.media_type,subtitle:(x.media_type==='movie'?'فيلم':'مسلسل')+' · '+String(x.release_date||x.first_air_date||'').slice(0,4)+' · TMDB',image:x.poster_path?'https://image.tmdb.org/t/p/w342'+x.poster_path:'',href:'work.html?type=cinema&media='+x.media_type+'&id='+x.id,label:x.media_type==='movie'?'فيلم':'مسلسل'}))}),
   fetchManhwaSearch(q,signal)
  ];
  const settled=await Promise.allSettled(tasks);if(id!==requestId||signal.aborted)return;
  const animeResults=settled[0]?.status==='fulfilled'?settled[0].value:[];const tmdbResults=settled[1]?.status==='fulfilled'?settled[1].value:[];const manhwaResults=settled[2]?.status==='fulfilled'?settled[2].value:[];const remote=[...animeResults,...tmdbResults,...manhwaResults];const all=[...local,...articles,...remote];const seen=new Set();render(all.filter(x=>{const k=x.href;if(seen.has(k))return false;seen.add(k);return true}));
 }
 input.addEventListener('input',()=>{clearTimeout(timer);const q=input.value.trim();requestId++;const id=requestId;if(controller)controller.abort();if(q.length<2){results.innerHTML='<div class="neo-search-empty">اكتب حرفين على الأقل لبدء البحث.</div>';return}results.innerHTML='<div class="neo-search-loading">جارٍ البحث في Kitsu وComick وTMDB…</div>';timer=setTimeout(()=>search(q,id).catch(e=>{if(e.name!=='AbortError'&&id===requestId)results.innerHTML='<div class="neo-search-empty">تعذر إكمال البحث حالياً. حاول مرة أخرى.</div>'}),420)});
}
function renderRecent(){const main=$('main');if(!main||!location.pathname.endsWith('index.html')&&location.pathname!=='/')return;if($('#neoRecentSection'))return;const works=window.LOANIME_WORKS||[];if(!works.length)return;const ids=read('loanime-recent-works');const recent=ids.map(id=>works.find(w=>w.id===id)).filter(Boolean);const chosen=recent.length?recent:works.slice(0,6);const section=document.createElement('section');section.id='neoRecentSection';section.className='neo-recent-section';section.innerHTML='<div class="neo-recent-heading"><div><span>YOUR NEXT ADVENTURE</span><h2>'+(recent.length?'أكمل من حيث وصلت':'ابدأ رحلتك مع LOANIME')+'</h2><p>'+(recent.length?'آخر الأعمال التي فتحتها، جاهزة للعودة إليها.':'مجموعة مختارة لتبدأ استكشاف مكتبة الأعمال.')+'</p></div><a href="category.html">استكشف المكتبة ←</a></div><div class="neo-recent-track">'+chosen.map(w=>'<a class="neo-recent-card" href="'+workUrl(w)+'"><img loading="lazy" src="'+esc(w.image)+'" alt="'+esc(w.titleAr)+'"><span><b>'+esc(w.titleAr)+'</b><small>'+esc(w.typeLabel)+' · '+esc(w.year)+'</small></span><i>←</i></a>').join('')+'</div>';const hero=$('main .hero');if(hero)hero.insertAdjacentElement('afterend',section);else main.prepend(section)}
async function init(){restoreScroll();addBackToTop();rememberCurrent();const file=(location.pathname.split('/').pop()||'index.html').toLowerCase();if(file==='index.html'||file===''||file==='home.html')makeSearch();await loadData();renderRecent()}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})();