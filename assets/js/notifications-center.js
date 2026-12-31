(()=>{'use strict';
const KEY='loanime-notification-read-v1',HIDDEN='loanime-notification-hidden-v1';
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const read=(key,fallback)=>{try{const v=JSON.parse(localStorage.getItem(key)||'null');return v??fallback}catch{return fallback}};
const write=(key,value)=>{try{localStorage.setItem(key,JSON.stringify(value))}catch{}};
const readIds=()=>new Set(read(KEY,[])),hiddenIds=()=>new Set(read(HIDDEN,[]));
const now=Date.now(),until=now+14*86400000;
let items=[],open=false;
const root=document.createElement('div');root.className='sc-notifications';root.innerHTML='<button class="sc-notify-trigger" type="button" aria-label="مركز الإشعارات" aria-expanded="false"><span class="sc-notify-bell" aria-hidden="true">♧</span><span class="sc-notify-label">الإشعارات</span><i class="sc-notify-count" hidden>0</i></button><section class="sc-notify-panel" aria-label="مركز الإشعارات" hidden><header class="sc-notify-head"><div><small>EXPEDITION UPDATES</small><h2>مركز الإشعارات</h2><p>مواعيد الحلقات القادمة للأعمال الموجودة في مكتبتك.</p></div><button type="button" class="sc-notify-close" aria-label="إغلاق">×</button></header><div class="sc-notify-actions"><span class="sc-notify-status">جارٍ التحقق من الإصدارات…</span><button type="button" class="sc-notify-readall">تحديد الكل كمقروء</button></div><div class="sc-notify-list" aria-live="polite"><div class="sc-notify-empty">جارٍ تحميل الإشعارات…</div></div><footer><span>تُحدّث المواعيد عند فتح الموقع.</span><button type="button" class="sc-notify-refresh">تحديث</button></footer></section>';
document.body.append(root);
const trigger=root.querySelector('.sc-notify-trigger'),panel=root.querySelector('.sc-notify-panel'),list=root.querySelector('.sc-notify-list'),count=root.querySelector('.sc-notify-count'),status=root.querySelector('.sc-notify-status');
function render(){
 const read=readIds(),hidden=hiddenIds(),visible=items.filter(x=>!hidden.has(x.key));
 const unread=visible.filter(x=>!read.has(x.key)).length;
 count.hidden=!unread;count.textContent=unread>99?'99+':String(unread);
 status.textContent=visible.length?visible.length+' تنبيه قادم':'لا توجد تنبيهات جديدة';
 list.innerHTML=visible.length?visible.map(x=>'<a class="sc-notify-item '+(read.has(x.key)?'is-read':'is-unread')+'" href="anime.html?anilist='+encodeURIComponent(x.id)+'" data-notify-key="'+esc(x.key)+'">'+(x.image?'<img src="'+esc(x.image)+'" alt="" loading="lazy">':'<span class="sc-notify-art">LO</span>')+'<span class="sc-notify-copy"><b>'+esc(x.title)+'</b><span>الحلقة '+x.episode+' · '+esc(new Date(x.date).toLocaleDateString('ar-IQ',{weekday:'long',day:'numeric',month:'long'}))+'</span><small>'+esc(new Date(x.date).toLocaleTimeString('ar-IQ',{hour:'2-digit',minute:'2-digit'}))+'</small></span><i>'+(read.has(x.key)?'مقروء':'جديد')+'</i></a>').join(''):'<div class="sc-notify-empty"><b>لا توجد إصدارات قادمة في مكتبتك</b><span>أضف أعمالك إلى مكتبتي لتظهر مواعيد حلقاتها هنا.</span><a href="watchlist.html">افتح مكتبتي ←</a></div>';
}
function setOpen(value){open=!!value;panel.hidden=!open;trigger.setAttribute('aria-expanded',String(open));if(open)render()}
trigger.addEventListener('click',()=>setOpen(!open));root.querySelector('.sc-notify-close').addEventListener('click',()=>setOpen(false));
root.querySelector('.sc-notify-readall').addEventListener('click',()=>{write(KEY,items.map(x=>x.key));render()});
root.querySelector('.sc-notify-refresh').addEventListener('click',()=>load(true));
list.addEventListener('click',e=>{const row=e.target.closest('[data-notify-key]');if(!row)return;const key=row.dataset.notifyKey;write(KEY,[...readIds(),key]);});
document.addEventListener('click',e=>{if(open&&!root.contains(e.target))setOpen(false)});
async function load(force=false){
 if(force){status.textContent='جارٍ تحديث المواعيد…';list.innerHTML='<div class="sc-notify-empty">يتم جلب أحدث المواعيد…</div>'}
 try{
  let cloud=window.LOANIME_CLOUD;
  if(!cloud){try{await import('./cloud-library.js');cloud=window.LOANIME_CLOUD}catch{}}
  let saved=[];if(cloud?.getSavedIds){try{saved=await cloud.getSavedIds()}catch{}}
  if(!saved.length){saved=read('loanime-work-saved',[])}
  const ids=[...new Set(saved.map(v=>{const m=String(v).match(/(?:anilist[-_:]?|anime[-_:]?)(\d+)|^(\d+)$/i);return Number(m?.[1]||m?.[2]||0)}).filter(n=>n>0))].slice(0,50);
  if(!ids.length){items=[];render();return}
  const query='query($from:Int,$to:Int){Page(page:1,perPage:50){airingSchedules(airingAt_greater:$from,airingAt_lesser:$to,sort:TIME){id airingAt episode media{id title{english romaji} coverImage{large}}}}}';
  const response=await fetch('https://graphql.anilist.co',{method:'POST',headers:{'Content-Type':'application/json','Accept':'application/json'},body:JSON.stringify({query,variables:{from:Math.floor(now/1000),to:Math.floor(until/1000)}})});
  if(!response.ok)throw Error('AniList HTTP '+response.status);
  const payload=await response.json();
  items=(payload.data?.Page?.airingSchedules||[]).filter(x=>ids.includes(Number(x.media?.id))).map(x=>({key:'anilist-airing-'+x.id,id:x.media?.id,episode:x.episode,date:x.airingAt*1000,title:x.media?.title?.english||x.media?.title?.romaji||'أنمي من مكتبتك',image:x.media?.coverImage?.large||''})).filter(x=>x.id).sort((a,b)=>a.date-b.date);
  render();
 }catch(error){status.textContent='تعذر تحديث مواعيد الحلقات';list.innerHTML='<div class="sc-notify-empty"><b>لم نتمكن من جلب الإشعارات حالياً</b><span>تحقق من اتصالك وحاول التحديث مجدداً.</span></div>';console.warn('LOANIME notifications:',error)}
}
load();
})();