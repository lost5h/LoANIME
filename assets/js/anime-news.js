(()=>{'use strict';
const root=document.getElementById('animeNewsGrid');if(!root)return;const status=document.getElementById('animeNewsStatus');
const FEED='https://cr-news-api-service.prd.crunchyrollsvc.com/v1/en-US/rss';
const proxy='https://api.rss2json.com/v1/api.json?rss_url='+encodeURIComponent(FEED);
const CACHE_KEY='loanime_crunchyroll_ar_translations_v1',CACHE_TTL=30*24*60*60*1000;
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function strip(s){const d=document.createElement('div');d.innerHTML=s||'';return (d.textContent||'').trim()}
function readCache(){try{return JSON.parse(localStorage.getItem(CACHE_KEY)||'{}')}catch{return {}}}
const translations=readCache();
function saveCache(){try{localStorage.setItem(CACHE_KEY,JSON.stringify(translations))}catch{}}
const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
async function translate(value){
 const text=value.trim();if(!text)return '';
 const key=text.toLowerCase();const saved=translations[key];
 if(saved&&saved.value&&Date.now()-saved.time<CACHE_TTL)return saved.value;
 const endpoints=['https://translate.googleapis.com/translate_a/single','https://translate.google.com/translate_a/single'];
 for(let attempt=0;attempt<3;attempt++){
  for(const endpoint of endpoints){
   try{
    const url=endpoint+'?client=gtx&sl=auto&tl=ar&dt=t&q='+encodeURIComponent(text);
    const response=await fetch(url,{method:'GET'});
    if(!response.ok)throw Error('HTTP '+response.status);
    const data=await response.json();
    const result=(data[0]||[]).map(part=>part[0]||'').join('').trim();
    if(result){translations[key]={value:result,time:Date.now()};saveCache();return result}
   }catch(error){console.warn('LOANIME translation endpoint unavailable',endpoint,error)}
  }
  await wait(1200*(attempt+1));
 }
 return '';
}
let translationQueue=Promise.resolve();
function queuedTranslate(text){const task=translationQueue.then(()=>translate(text));translationQueue=task.catch(()=>{}).then(()=>wait(650));return task}
async function render(items){
 root.innerHTML=items.map(item=>{const title=strip(item.title);const desc=strip(item.description||item.content).slice(0,320);const image=item.thumbnail||item.enclosure?.link||'';const date=item.pubDate?new Date(item.pubDate):null;const link=item.link||item.guid||'https://www.crunchyroll.com/news/';return '<article class="news-card"><a class="news-image" href="'+esc(link)+'" target="_blank" rel="noopener noreferrer">'+(image?'<img loading="lazy" src="'+esc(image)+'" alt="">':'<span>Crunchyroll News</span>')+'</a><div class="news-copy"><div class="news-meta">المصدر: Crunchyroll News · '+(date&&!isNaN(date)?date.toLocaleDateString('ar-IQ'):'')+'</div><h2 data-news-title>جارٍ ترجمة العنوان...</h2><p data-news-desc>جارٍ ترجمة الملخص...</p><a class="news-link" href="'+esc(link)+'" target="_blank" rel="noopener noreferrer">قراءة الخبر الأصلي على Crunchyroll ←</a></div></article>'}).join('');
 const cards=[...root.querySelectorAll('.news-card')];
 for(let i=0;i<cards.length;i++){
  const card=cards[i],item=items[i],title=strip(item.title),desc=strip(item.description||item.content).slice(0,320);
  const heading=card.querySelector('[data-news-title]'),paragraph=card.querySelector('[data-news-desc]');
  const translatedTitle=await queuedTranslate(title);
  if(heading)heading.textContent=translatedTitle||title;
  const translatedDesc=await queuedTranslate(desc);
  if(paragraph)paragraph.textContent=translatedDesc||desc||'لا يتوفر ملخص لهذا الخبر.';
  if(!translatedTitle||(!translatedDesc&&desc))status.textContent='بعض الترجمات متأخرة بسبب ضغط خدمة الترجمة؛ ستظهر الترجمات المحفوظة تلقائياً عند الزيارة التالية.';
 }
 status.textContent='أخبار Crunchyroll · ترجمة عربية تدريجية مع حفظ الترجمات الناجحة لتسريع الزيارات القادمة.';
}
async function load(){status.textContent='جارٍ جلب أخبار Crunchyroll وترجمتها تدريجياً إلى العربية...';try{const r=await fetch(proxy);if(!r.ok)throw Error('RSS proxy unavailable');const data=await r.json();if(data.status!=='ok'||!Array.isArray(data.items))throw Error('Invalid Crunchyroll RSS feed');await render(data.items.slice(0,15))}
catch(e){status.textContent='تعذر جلب موجز Crunchyroll تلقائياً الآن. يمكنك فتح صفحة الأخبار الرسمية مباشرة.';root.innerHTML='<div class="news-fallback"><h2>Crunchyroll News</h2><p>تعذر الاتصال بموجز الأخبار حالياً. يمكنك متابعة آخر الأخبار من صفحة Crunchyroll الرسمية.</p><p><a href="https://www.crunchyroll.com/news/" target="_blank" rel="noopener noreferrer">فتح أخبار Crunchyroll</a></p></div>';console.warn('LOANIME Crunchyroll news feed error',e)}}
load();
})();