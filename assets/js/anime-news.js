(()=>{'use strict';
const root=document.getElementById('animeNewsGrid');if(!root)return;
const status=document.getElementById('animeNewsStatus');
const FEED='https://cr-news-api-service.prd.crunchyrollsvc.com/v1/en-US/rss';
const proxy='https://api.rss2json.com/v1/api.json?rss_url='+encodeURIComponent(FEED);
const CACHE_KEY='loanime_crunchyroll_deepl_v1',CACHE_TTL=30*24*60*60*1000;
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function strip(s){const d=document.createElement('div');d.innerHTML=s||'';return(d.textContent||'').trim()}
function readCache(){try{return JSON.parse(localStorage.getItem(CACHE_KEY)||'{}')}catch{return{}}}
const translations=readCache();
function saveCache(){try{localStorage.setItem(CACHE_KEY,JSON.stringify(translations))}catch{}}
function cacheGet(text){const x=translations[text.toLowerCase()];return x&&x.value&&Date.now()-x.time<CACHE_TTL?x.value:null}
async function translateBatch(texts){
 const unique=[...new Set(texts.filter(Boolean))],missing=unique.filter(t=>!cacheGet(t));
 if(missing.length){
  for(let start=0;start<missing.length;start+=40){
   const batch=missing.slice(start,start+40);
   try{
    const response=await fetch('/api/translate',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({texts:batch})});
    if(!response.ok)throw Error('Translation service HTTP '+response.status);
    const data=await response.json();
    if(!Array.isArray(data.translations)||data.translations.length!==batch.length)throw Error('Invalid translation response');
    data.translations.forEach((item,i)=>{if(item&&item.text)translations[batch[i].toLowerCase()]={value:item.text,time:Date.now()}});
    saveCache();
   }catch(error){console.warn('LOANIME DeepL translation unavailable',error);throw error}
  }
 }
 return texts.map(t=>t?(cacheGet(t)||t):'');
}
async function render(items){
 const prepared=items.map(item=>({title:strip(item.title),desc:strip(item.description||item.content).slice(0,320),image:item.thumbnail||item.enclosure?.link||'',date:item.pubDate?new Date(item.pubDate):null,link:item.link||item.guid||'https://www.crunchyroll.com/news/'}));
 root.innerHTML=prepared.map(item=>'<article class="news-card"><a class="news-image" href="'+esc(item.link)+'" target="_blank" rel="noopener noreferrer">'+(item.image?'<img loading="lazy" src="'+esc(item.image)+'" alt="">':'<span>Crunchyroll News</span>')+'</a><div class="news-copy"><div class="news-meta">المصدر: Crunchyroll News · '+(item.date&&!isNaN(item.date)?item.date.toLocaleDateString('ar-IQ'):'')+'</div><h2 data-news-title>جارٍ الترجمة إلى العربية...</h2><p data-news-desc>جارٍ ترجمة الملخص...</p><a class="news-link" href="'+esc(item.link)+'" target="_blank" rel="noopener noreferrer">قراءة الخبر الأصلي على Crunchyroll ←</a></div></article>').join('');
 const allTexts=prepared.flatMap(x=>[x.title,x.desc].filter(Boolean));
 try{
  status.textContent='تُترجم الأخبار الآن بواسطة DeepL...';
  const results=await translateBatch(allTexts);let cursor=0;
  for(let i=0;i<prepared.length;i++){
   const title=prepared[i].title?results[cursor++]||prepared[i].title:prepared[i].title;
   const desc=prepared[i].desc?results[cursor++]||prepared[i].desc:'لا يتوفر ملخص لهذا الخبر.';
   const card=root.children[i];card.querySelector('[data-news-title]').textContent=title;card.querySelector('[data-news-desc]').textContent=desc;
  }
  status.textContent='أخبار Crunchyroll مترجمة إلى العربية بواسطة DeepL · تُحفظ الترجمات الناجحة لمدة 30 يوماً.';
 }catch(error){
  let cursor=0;
  prepared.forEach((item,i)=>{const card=root.children[i];if(!card)return;card.querySelector('[data-news-title]').textContent=item.title;card.querySelector('[data-news-desc]').textContent=item.desc||'لا يتوفر ملخص لهذا الخبر.';cursor+=Number(!!item.title)+Number(!!item.desc)});
  status.textContent='تعذرت الترجمة عبر DeepL حالياً. تأكد من إضافة Secret باسم DEEPL_API_KEY في إعدادات Cloudflare Pages، ثم أعد تحميل الصفحة.';
 }
}
async function load(){status.textContent='جارٍ جلب أخبار Crunchyroll...';try{const r=await fetch(proxy);if(!r.ok)throw Error('RSS proxy unavailable');const data=await r.json();if(data.status!=='ok'||!Array.isArray(data.items))throw Error('Invalid Crunchyroll RSS feed');await render(data.items.slice(0,15))}catch(e){status.textContent='تعذر جلب موجز Crunchyroll تلقائياً الآن.';root.innerHTML='<div class="news-fallback"><h2>Crunchyroll News</h2><p>تعذر الاتصال بموجز الأخبار حالياً. يمكنك متابعة آخر الأخبار من صفحة Crunchyroll الرسمية.</p><p><a href="https://www.crunchyroll.com/news/" target="_blank" rel="noopener noreferrer">فتح أخبار Crunchyroll</a></p></div>';console.warn('LOANIME Crunchyroll news feed error',e)}}
load();
})();