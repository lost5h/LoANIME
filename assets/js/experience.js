(()=>{'use strict';
const $=(s,r=document)=>r.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const read=(k,f=[])=>{try{const x=JSON.parse(localStorage.getItem(k)||'null');return Array.isArray(x)?x:f}catch{return f}};
const save=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch{}};
const loadData=()=>new Promise(resolve=>{if(window.LOANIME_WORKS||window.LOANIME_ARTICLES)return resolve();const s=document.createElement('script');s.src='data.js';s.onload=resolve;s.onerror=resolve;document.head.append(s)});
function rememberCurrent(){if(!location.pathname.endsWith('/work.html')&&!location.pathname.endsWith('work.html'))return;const id=new URLSearchParams(location.search).get('id');if(!id)return;const history=read('loanime-recent-works').filter(x=>x!==id);history.unshift(id);save('loanime-recent-works',history.slice(0,12))}
function makeSearch(){
 if($('#neoSearchModal'))return;
 const trigger=document.createElement('button');trigger.className='neo-search-trigger';trigger.type='button';trigger.innerHTML='<span>⌕</span><span>ابحث عن عمل أو مقال</span><kbd>/</kbd>';trigger.setAttribute('aria-label','البحث في LOANIME');
 const actions=$('.neo-top-actions');if(actions)actions.prepend(trigger);else{$('.neo-topbar')?.append(trigger)}
 const modal=document.createElement('div');modal.id='neoSearchModal';modal.className='neo-search-modal';modal.innerHTML='<section class="neo-search-dialog" role="dialog" aria-modal="true" aria-label="البحث في LOANIME"><div class="neo-search-head"><div><b>بحث LOANIME</b><small>اعثر على عملك أو مقالك القادم</small></div><button type="button" class="neo-search-close" aria-label="إغلاق">✕</button></div><label class="neo-search-input"><span>⌕</span><input type="search" placeholder="اكتب اسم العمل أو النوع..." autocomplete="off"><kbd>ESC</kbd></label><div class="neo-search-hint">جرّب: أنمي، فانتازيا، مانغا، ألعاب...</div><div class="neo-search-results"><div class="neo-search-empty">ابدأ الكتابة لعرض النتائج.</div></div></section>';
 document.body.append(modal);const input=$('input',modal),results=$('.neo-search-results',modal);
 const close=()=>{modal.classList.remove('open');trigger.focus()};
 const open=()=>{modal.classList.add('open');input.value='';results.innerHTML='<div class="neo-search-empty">ابدأ الكتابة لعرض النتائج.</div>';setTimeout(()=>input.focus(),30)};
 trigger.addEventListener('click',open);$('.neo-search-close',modal).addEventListener('click',close);modal.addEventListener('click',e=>{if(e.target===modal)close()});
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&modal.classList.contains('open'))close();if(e.key==='/'&&!/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)&&!e.ctrlKey&&!e.metaKey){e.preventDefault();open()}});
 input.addEventListener('input',()=>{const q=input.value.trim().toLocaleLowerCase();if(!q){results.innerHTML='<div class="neo-search-empty">ابدأ الكتابة لعرض النتائج.</div>';return}
 const works=(window.LOANIME_WORKS||[]).filter(w=>(w.title+' '+w.titleAr+' '+(w.genre||[]).join(' ')+' '+w.typeLabel).toLocaleLowerCase().includes(q)).slice(0,8);
 const articles=(window.LOANIME_ARTICLES||[]).filter(a=>(a.title+' '+a.summary+' '+a.categoryName).toLocaleLowerCase().includes(q)).slice(0,4);
 const html=[...works.map(w=>'<a class="neo-search-result" href="work.html?id='+encodeURIComponent(w.id)+'"><img src="'+esc(w.image)+'" alt=""><span><b>'+esc(w.titleAr)+'</b><small>'+esc(w.typeLabel)+' · '+esc(w.year)+'</small></span><i>عمل</i></a>'),...articles.map(a=>'<a class="neo-search-result" href="article.html?id='+encodeURIComponent(a.id)+'"><img src="'+esc(a.image)+'" alt=""><span><b>'+esc(a.title)+'</b><small>'+esc(a.categoryName)+' · '+esc(a.kind)+'</small></span><i>مقال</i></a>')];
 results.innerHTML=html.length?html.join(''):'<div class="neo-search-empty">لم نعثر على نتائج. جرّب كلمة أخرى.</div>';
 });
}
function renderRecent(){
 const main=$('main');if(!main||!location.pathname.endsWith('index.html')&&location.pathname!=='/')return;
 if($('#neoRecentSection'))return;
 const works=window.LOANIME_WORKS||[];if(!works.length)return;
 const ids=read('loanime-recent-works');const recent=ids.map(id=>works.find(w=>w.id===id)).filter(Boolean);
 const chosen=recent.length?recent:works.slice(0,6);
 const section=document.createElement('section');section.id='neoRecentSection';section.className='neo-recent-section';
 section.innerHTML='<div class="neo-recent-heading"><div><span>YOUR NEXT ADVENTURE</span><h2>'+(recent.length?'أكمل من حيث وصلت':'ابدأ رحلتك مع LOANIME')+'</h2><p>'+(recent.length?'آخر الأعمال التي فتحتها، جاهزة للعودة إليها.':'مجموعة مختارة لتبدأ استكشاف مكتبة الأعمال.')+'</p></div><a href="category.html">استكشف المكتبة ←</a></div><div class="neo-recent-track">'+chosen.map(w=>'<a class="neo-recent-card" href="work.html?id='+encodeURIComponent(w.id)+'"><img loading="lazy" src="'+esc(w.image)+'" alt="'+esc(w.titleAr)+'"><span><b>'+esc(w.titleAr)+'</b><small>'+esc(w.typeLabel)+' · '+esc(w.year)+'</small></span><i>←</i></a>').join('')+'</div>';
 const hero=$('main .hero');if(hero)hero.insertAdjacentElement('afterend',section);else main.prepend(section);
}
function addRandomDiscovery(){
 const target=$('.neo-top-actions');if(!target||$('.neo-surprise'))return;
 const btn=document.createElement('a');btn.className='neo-surprise';btn.href='discover.html';btn.textContent='✧ فاجئني';btn.title='اكتشف أعمالاً تناسب ذوقك';target.append(btn);
}
async function init(){rememberCurrent();await loadData();makeSearch();renderRecent();addRandomDiscovery()}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})();