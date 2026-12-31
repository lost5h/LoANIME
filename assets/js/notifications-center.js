(()=>{'use strict';
const KEY='loanime-notification-read-v1',HIDDEN='loanime-notification-hidden-v1';
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const read=(key,fallback)=>{try{const v=JSON.parse(localStorage.getItem(key)||'null');return v??fallback}catch{return fallback}};
const write=(key,value)=>{try{localStorage.setItem(key,JSON.stringify(value))}catch{}};
const readIds=()=>new Set(read(KEY,[])),hiddenIds=()=>new Set(read(HIDDEN,[]));
let items=[],open=false,loading=false,lastLoad=0;
const root=document.createElement('div');root.className='sc-notifications';root.innerHTML='<button class="sc-notify-trigger" type="button" aria-label="مركز الإشعارات" aria-expanded="false"><span class="sc-notify-bell" aria-hidden="true">♧</span><span class="sc-notify-label">الإشعارات</span><i class="sc-notify-count" hidden>0</i></button><section class="sc-notify-panel" aria-label="مركز الإشعارات" hidden><header class="sc-notify-head"><div><small>EXPEDITION UPDATES</small><h2>مركز الإشعارات</h2><p>مواعيد الحلقات القادمة للأعمال الموجودة في مكتبتك.</p></div><button type="button" class="sc-notify-close" aria-label="إغلاق">×</button></header><div class="sc-notify-actions"><span class="sc-notify-status">جارٍ التحقق من الإصدارات…</span><button type="button" class="sc-notify-readall">تحديد الكل كمقروء</button></div><div class="sc-notify-list" aria-live="polite"><div class="sc-notify-empty">جارٍ تحميل الإشعارات…</div></div><footer><span>تُحدّث المواعيد عند فتح الموقع.</span><button type="button" class="sc-notify-refresh">تحديث</button></footer></section>';
document.body.append(root);
const trigger=root.querySelector('.sc-notify-trigger'),panel=root.querySelector('.sc-notify-panel'),list=root.querySelector('.sc-notify-list'),count=root.querySelector('.sc-notify-count'),status=root.querySelector('.sc-notify-status');
function render(){
 const read=readIds(),hidden=hiddenIds(),visible=items.filter(x=>!hidden.has(x.key));
 const unread=visible.filter(x=>!read.has(x.key)).length;
 count.hidden=!unread;count.textContent=unread>99?'99+':String(unread);
 status.textContent=visible.length?visible.length+' إشعار في القائمة':'لا توجد إشعارات حالياً';
 list.innerHTML=visible.length?visible.map(x=>'<a class="sc-notify-item '+(read.has(x.key)?'is-read':'is-unread')+'" href="anime.html?anilist='+encodeURIComponent(x.id)+'" data-notify-key="'+esc(x.key)+'">'+(x.image?'<img src="'+esc(x.image)+'" alt="" loading="lazy">':'<span class="sc-notify-art">LO</span>')+'<span class="sc-notify-copy"><b>'+esc(x.title)+'</b><span>الحلقة '+x.episode+' · '+esc(new Date(x.date).toLocaleDateString('ar-IQ',{weekday:'long',day:'numeric',month:'long'}))+'</span><small>'+esc(new Date(x.date).toLocaleTimeString('ar-IQ',{hour:'2-digit',minute:'2-digit'}))+'</small></span>'+(read.has(x.key)?'<i class="sc-notify-read-label">تمت القراءة</i>':'<i>جديد</i>')+'</a>').join(''):'<div class="sc-notify-empty"><b>لا توجد إشعارات حالياً</b><span>ستظهر هنا مواعيد الحلقات القادمة للأعمال المحفوظة.</span><a href="watchlist.html">افتح مكتبتي ←</a></div>';
}
function setOpen(value){open=!!value;panel.hidden=!open;trigger.setAttribute('aria-expanded',String(open));if(open)render()}
trigger.addEventListener('click',()=>setOpen(!open));root.querySelector('.sc-notify-close').addEventListener('click',()=>setOpen(false));
root.querySelector('.sc-notify-readall').addEventListener('click',()=>{write(KEY,items.map(x=>x.key));render()});
root.querySelector('.sc-notify-refresh').addEventListener('click',()=>load(true));
list.addEventListener('click',e=>{const row=e.target.closest('[data-notify-key]');if(!row)return;write(KEY,[...readIds(),row.dataset.notifyKey]);render();});
document.addEventListener('click',e=>{if(open&&!root.contains(e.target))setOpen(false)});
function numericAniListId(value){const s=String(value??'').trim();const m=s.match(/(?:anilist|anime)[-_:]?(\d+)/i)||s.match(/^(\d+)$/);return Number(m?.[1]||m?.[2]||0)}
async function load(force=false){
 if(loading)return;loading=true;
 if(force){status.textContent='جارٍ تحديث المواعيد…';list.innerHTML='<div class="sc-notify-empty">يتم جلب أحدث المواعيد…</div>'}
 try{
  let cloud=window.LOANIME_CLOUD;
  if(!cloud){try{await import('./cloud-library.js');cloud=window.LOANIME_CLOUD}catch{}}
  let saved=[];if(cloud?.getSavedIds){try{saved=await cloud.getSavedIds()}catch(error){console.warn('Library read failed:',error)}}
  if(!Array.isArray(saved)||!saved.length)saved=read('loanime-work-saved',[]);
  const ids=[...new Set((Array.isArray(saved)?saved:[]).map(numericAniListId).filter(n=>n>0))].slice(0,50);
  if(!ids.length){items=[];render();return}
  // Fetch schedules from each saved AniList title itself. A global first-50 schedule query
  // can omit a user's saved title simply because it is not among the world's first results.
  const query='query($ids:[Int]){Page(page:1,perPage:50){media(id_in:$ids,type:ANIME){id title{english romaji} coverImage{large} airingSchedule(notYetAired:true,perPage:10){nodes{id airingAt episode}}}}}';
  const response=await fetch('https://graphql.anilist.co',{method:'POST',headers:{'Content-Type':'application/json','Accept':'application/json'},body:JSON.stringify({query,variables:{ids}})});
  if(!response.ok)throw Error('AniList HTTP '+response.status);
  const payload=await response.json();if(payload.errors?.length)throw Error(payload.errors[0].message||'AniList query failed');
  const now=Date.now(),until=now+14*86400000;
  items=(payload.data?.Page?.media||[]).flatMap(media=>(media.airingSchedule?.nodes||[]).map(schedule=>({key:'anilist-airing-'+schedule.id,id:media.id,episode:schedule.episode,date:schedule.airingAt*1000,title:media.title?.english||media.title?.romaji||'أنمي من مكتبتك',image:media.coverImage?.large||''}))).filter(x=>x.date>=now&&x.date<=until).sort((a,b)=>a.date-b.date);
  lastLoad=Date.now();render();
 }catch(error){status.textContent='تعذر تحديث مواعيد الحلقات';list.innerHTML='<div class="sc-notify-empty"><b>لم نتمكن من جلب الإشعارات حالياً</b><span>تحقق من اتصالك وحاول التحديث مجدداً.</span></div>';console.warn('LOANIME notifications:',error)}
 finally{loading=false}
}
// Library actions emit this event after saving/removing a title: refresh the panel immediately.
window.addEventListener('loanime:cloud-change',()=>load(true));
window.addEventListener('storage',event=>{if(event.key==='loanime-work-saved')load(true)});
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&Date.now()-lastLoad>5*60*1000)load(true)});
load();
})();