(()=>{'use strict';
const root=document.getElementById('animeNewsGrid');if(!root)return;
const status=document.getElementById('animeNewsStatus');
const FEED='https://cr-news-api-service.prd.crunchyrollsvc.com/v1/en-US/rss';
const proxy='https://api.rss2json.com/v1/api.json?rss_url='+encodeURIComponent(FEED);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function strip(s){const d=document.createElement('div');d.innerHTML=s||'';return (d.textContent||'').trim()}
function render(items){root.innerHTML=items.map(item=>{const title=strip(item.title);const desc=strip(item.description||item.content).slice(0,190);const image=item.thumbnail||item.enclosure?.link||'';const date=item.pubDate?new Date(item.pubDate):null;return '<article class="news-card"><a class="news-image" href="'+esc(item.link)+'" target="_blank" rel="noopener noreferrer">'+(image?'<img loading="lazy" src="'+esc(image)+'" alt="">':'<span>LOANIME NEWS</span>')+'</a><div class="news-copy"><div class="news-meta">CRUNCHYROLL NEWS · '+(date&&!isNaN(date)?date.toLocaleDateString('ar-IQ'):'')+'</div><h2>'+esc(title)+'</h2><p>'+esc(desc)+'</p><a class="news-link" href="'+esc(item.link)+'" target="_blank" rel="noopener noreferrer">قراءة الخبر من المصدر الأصلي ←</a></div></article>'}).join('')}
async function load(){status.textContent='جارٍ جلب آخر الأخبار من Crunchyroll News...';try{const r=await fetch(proxy);if(!r.ok)throw Error('RSS proxy unavailable');const data=await r.json();if(data.status!=='ok'||!Array.isArray(data.items))throw Error('Invalid RSS feed');render(data.items.slice(0,30));status.textContent='آخر الأخبار · مصدرها Crunchyroll News · يتم تحديثها عند فتح الصفحة.'}
catch(e){status.textContent='تعذر تحميل الخلاصة تلقائياً حالياً. يمكنك فتح المصدر مباشرة.';root.innerHTML='<div class="news-fallback"><h2>أخبار الأنمي من Crunchyroll</h2><p>تعذر الاتصال بخدمة عرض RSS في هذه اللحظة.</p><a href="https://www.crunchyroll.com/news" target="_blank" rel="noopener noreferrer">زيارة Crunchyroll News ←</a></div>';console.warn('LOANIME news feed error',e)}}
load();
})();