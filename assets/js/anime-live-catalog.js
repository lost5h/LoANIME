(()=>{'use strict';
const params=new URLSearchParams(location.search);if((params.get('type')||'all')!=='anime')return;
const grid=document.getElementById('grid'),search=document.getElementById('search');if(!grid)return;
const style=document.createElement('style');style.textContent='.live-catalog-tools{display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin:0 0 18px}.live-catalog-tools select,.live-catalog-tools button{background:#121212;color:#e9dfca;border:1px solid #3b3326;padding:9px 12px;font:inherit;font-size:11px}.live-catalog-tools .live-status{color:#a99b80;font-size:11px}.live-catalog-tools .load-more{border-color:#b89658;color:#f0d69c}.live-catalog-card .poster{position:relative}.live-score{position:absolute;left:9px;top:9px;background:#090909e8;border:1px solid #b89658;color:#f0d69c;padding:3px 7px;font-size:10px}.live-source{font-size:9px;color:#a99b80;margin-top:7px}';
document.head.append(style);
const tools=document.createElement('div');tools.className='live-catalog-tools';tools.innerHTML='<label>مصدر القائمة <select id="liveAnimeMode"><option value="bypopularity">الأكثر شعبية</option><option value="airing">يعرض حالياً</option><option value="favorite">الأعلى تقييماً</option><option value="upcoming">قادم قريباً</option></select></label><span class="live-status" id="liveAnimeStatus">جارٍ جلب مكتبة الأنمي...</span><button class="load-more" id="liveAnimeMore" type="button">تحميل المزيد +</button>';
grid.before(tools);
const status=tools.querySelector('#liveAnimeStatus'),more=tools.querySelector('#liveAnimeMore'),mode=tools.querySelector('#liveAnimeMode');
let page=1,busy=false,query='',timer=0,seen=new Set();
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const endpoint=()=>query?'https://api.jikan.moe/v4/anime?q='+encodeURIComponent(query)+'&page='+page+'&limit=24&sfw=true':'https://api.jikan.moe/v4/top/anime?filter='+mode.value+'&page='+page+'&limit=24';
function card(a){const title=a.title||a.title_english||'Anime';const ar=a.title_english||a.title_japanese||title;const genres=(a.genres||[]).slice(0,3).map(g=>g.name);return '<a class="card live-catalog-card" href="anime.html?id='+a.mal_id+'"><div class="poster"><img loading="lazy" src="'+esc(a.images?.webp?.large_image_url||a.images?.jpg?.large_image_url||'')+'" alt="'+esc(title)+'"><span class="tag">أنمي · MAL</span><span class="live-score">★ '+(a.score||'—')+'</span></div><div class="body"><div class="en">'+esc(title)+'</div><h2>'+esc(ar)+'</h2><div class="genres">'+genres.map(g=>'<span>'+esc(g)+'</span>').join('')+'</div><div class="live-source">'+esc([a.year,a.type,a.episodes? a.episodes+' حلقة':''].filter(Boolean).join(' · '))+'</div><span class="more">التفاصيل والحلقات ←</span></div></a>'}
async function load(reset=false){if(busy)return;busy=true;more.disabled=true;status.textContent='جارٍ تحميل الأعمال من قاعدة بيانات MyAnimeList...';if(reset){page=1;seen.clear();grid.querySelectorAll('.live-catalog-card').forEach(n=>n.remove())}
try{const response=await fetch(endpoint());if(!response.ok)throw Error('HTTP '+response.status);const body=await response.json();const items=body.data||[];const fresh=items.filter(a=>!seen.has(a.mal_id));fresh.forEach(a=>{seen.add(a.mal_id);grid.insertAdjacentHTML('beforeend',card(a))});status.textContent='تم تحميل '+seen.size+' عملاً من قاعدة بيانات خارجية.';page++;more.hidden=!body.pagination?.has_next_page||!items.length;if(!fresh.length&&items.length)status.textContent='لا توجد نتائج إضافية.'}
catch(e){status.textContent='تعذر الاتصال بالمكتبة الآن. حاول مجدداً بعد قليل.';console.warn('Jikan catalog error',e)}
finally{busy=false;more.disabled=false}}
more.addEventListener('click',()=>load());
mode.addEventListener('change',()=>{query='';search.value='';load(true)});
search.addEventListener('input',()=>{clearTimeout(timer);timer=setTimeout(()=>{query=search.value.trim();load(true)},650)});
load();
})();