/* LOANIME platform UI: remote catalog, member follows and progress/discussion tools. */
(()=>{'use strict';
const $=s=>document.querySelector(s),esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const ready=async()=>{if(!window.LOANIME_CLOUD){await import('./cloud-library.js')}await window.LOANIME_CLOUD.ready;return window.LOANIME_CLOUD};
const waitFor=async(test,timeout=12000)=>{const start=Date.now();while(Date.now()-start<timeout){const value=test();if(value)return value;await new Promise(resolve=>setTimeout(resolve,120));}return null;};
async function catalog(){
 const cloud=await ready(),remote=await cloud.getCatalog(),map=new Map((window.LOANIME_WORKS||[]).map(w=>[w.id,w]));
 window.LOANIME_REMOTE_CATALOG_IDS=remote.map(w=>w.id);
 remote.forEach(w=>map.set(w.id,{...map.get(w.id),...w}));
 window.LOANIME_WORKS=[...map.values()];
 const seen=new Set([...document.querySelectorAll('[data-work-id]')].map(n=>n.dataset.workId));
 let target=null,visible=remote;
 if(location.pathname.endsWith('category.html')){
  target=$('#grid');const type=new URLSearchParams(location.search).get('type')||'all',q=($('#search')?.value||'').trim().toLocaleLowerCase(),g=$('#genreFilter')?.value||'all';
  visible=remote.filter(w=>(type==='all'||w.type===type)&&(g==='all'||(w.genre||[]).includes(g))&&(!q||(w.title+' '+w.titleAr+' '+(w.genre||[]).join(' ')).toLocaleLowerCase().includes(q)));
 }else if(location.pathname.endsWith('discover.html')){
  target=$('#results');const type=$('#types .choice.active')?.dataset.type||'all',genres=[...document.querySelectorAll('#genres .choice.active')].map(b=>b.dataset.genre);
  visible=remote.filter(w=>(type==='all'||w.type===type)&&(!genres.length||(w.genre||[]).some(g=>genres.includes(g))));
 }else if(location.pathname.endsWith('index.html')||location.pathname==='/'){target=$('#featuredWorkGrid')}
 if(target)visible.filter(w=>!seen.has(w.id)).forEach(w=>{const a=document.createElement('a');a.className='card';a.href='work.html?id='+encodeURIComponent(w.id);a.dataset.workId=w.id;a.innerHTML='<div class="poster"><img loading="lazy" src="'+esc(w.image)+'" alt="'+esc(w.titleAr)+'"></div><div class="body"><div class="en">'+esc(w.title)+'</div><h2>'+esc(w.titleAr)+'</h2><div class="genres">'+(w.genre||[]).map(g=>'<span>'+esc(g)+'</span>').join('')+'</div><span class="more">عرض التفاصيل ←</span></div>';target.append(a);seen.add(w.id)});
 if(location.pathname.endsWith('discover.html')&&$('#results')&&!$('#platformDiscoverSearch')){
  const bar=document.createElement('div');bar.className='advanced-tools';bar.style.margin='18px 0';bar.innerHTML='<label style="width:100%">بحث سريع <input id="platformDiscoverSearch" type="search" placeholder="ابحث باسم العمل أو التصنيف..." style="flex:1;min-width:0;background:#121212;color:#f4f0e8;border:1px solid #383126;padding:10px 12px;font:inherit"></label>';
  $('#results').before(bar);
  const input=$('#platformDiscoverSearch'),apply=()=>{const q=input.value.trim().toLocaleLowerCase();$('#results').querySelectorAll('.card').forEach(card=>card.hidden=!!q&&!card.textContent.toLocaleLowerCase().includes(q))};
  input.addEventListener('input',apply);
  new MutationObserver(apply).observe($('#results'),{childList:true,subtree:true});
 }
 const search=$('#search');if(search&&remote.length)search.placeholder='ابحث في الأعمال والتصنيفات...';
}
async function workTools(){
 const id=new URLSearchParams(location.search).get('id');if(!id)return;
 const cloud=await ready();let item=(window.LOANIME_WORKS||[]).find(w=>w.id===id);
 if(!item||((window.LOANIME_REMOTE_CATALOG_IDS||[]).includes(id)&&$('#app .missing'))){const remote=await cloud.getCatalog();item=remote.find(w=>w.id===id)||item;if(!item)return;if(!(window.LOANIME_WORKS||[]).some(w=>w.id===id))window.LOANIME_WORKS.push(item);
 const app=$('#app');if(app){document.title=item.titleAr+' | LOANIME';app.innerHTML='<div class="crumb"><a href="index.html">الرئيسية</a> / '+esc(item.typeLabel||item.type)+'</div><section class="hero"><div class="poster"><img src="'+esc(item.image)+'" alt="'+esc(item.titleAr)+'"></div><div><div class="eyebrow">LOANIME / WORK PROFILE</div><div class="title-en">'+esc(item.title)+'</div><h1 class="h-title">'+esc(item.titleAr)+'</h1><div class="tags">'+(item.genre||[]).map(x=>'<span>'+esc(x)+'</span>').join('')+'</div><p class="synopsis">'+esc(item.synopsis)+'</p><div class="facts"><div class="fact">التصنيف<b>'+esc(item.typeLabel||item.type)+'</b></div><div class="fact">السنة<b>'+esc(item.year)+'</b></div><div class="fact">الحالة<b>'+esc(item.status)+'</b></div></div></div></section><section id="platformProgress"></section><section id="platformComments"></section>';}}
 const app=$('#app');
 if(item && app && !app.querySelector('.hero')) await waitFor(()=>app.querySelector('.hero'),10000);
 if(!app||!$('#platformProgress')){if(app){const sec=document.createElement('section');sec.id='platformProgress';sec.className='neo-community';app.append(sec);const comments=document.createElement('section');comments.id='platformComments';comments.className='neo-community';comments.innerHTML='<h2>نقاش العمل</h2><form id="commentForm" class="neo-review-form"><textarea id="commentText" maxlength="1000" minlength="2" required placeholder="شارك رأيك في العمل..."></textarea><button type="submit">إرسال للمراجعة</button><div id="commentMessage" class="neo-review-message"></div></form><div id="commentList" class="neo-review-list"></div>';app.append(comments)}}
 if($('#platformProgress'))$('#platformProgress').innerHTML='<h2>تقدّم المشاهدة والقراءة</h2><p class="neo-progress-help">سجّل أين وصلت في هذا العمل: اختر حالته، ثم اكتب رقم آخر حلقة أو فصل قرأته. سيظهر هذا السجل لك عند فتح العمل مجدداً.</p><div id="progressArea">جارٍ تحميل سجلّك...</div>';
 const hero=app?.querySelector('.hero'),progressSection=$('#platformProgress');
 if(hero&&progressSection&&hero.nextElementSibling!==progressSection)hero.insertAdjacentElement('afterend',progressSection);
 if($('#platformComments')&&!$('#commentList'))$('#platformComments').innerHTML='<h2>نقاش العمل</h2><form id="commentForm" class="neo-review-form"><textarea id="commentText" maxlength="1000" minlength="2" required placeholder="شارك رأيك في العمل..."></textarea><button type="submit">إرسال للمراجعة</button><div id="commentMessage" class="neo-review-message"></div></form><div id="commentList" class="neo-review-list"></div>';
 if($('#app')&&!$('#platformSimilar')){const similar=document.createElement('section');similar.id='platformSimilar';similar.className='neo-community';similar.innerHTML='<h2>أعمال مشابهة قد تعجبك</h2><div class="neo-recent-track" id="similarWorks"></div>';$('#app').append(similar)}
 const similar=(window.LOANIME_WORKS||[]).filter(w=>w.id!==id&&(w.type===item?.type||(w.genre||[]).some(g=>(item?.genre||[]).includes(g)))).slice(0,6);
 if($('#similarWorks'))$('#similarWorks').innerHTML=similar.map(w=>'<a class="neo-recent-card" href="work.html?id='+encodeURIComponent(w.id)+'"><img loading="lazy" src="'+esc(w.image)+'" alt=""><span><b>'+esc(w.titleAr)+'</b><small>'+esc(w.typeLabel||w.type)+' · '+esc(w.year)+'</small></span></a>').join('')||'<p>ستضاف اقتراحات مشابهة قريباً.</p>';
 const progressArea=$('#progressArea'),commentList=$('#commentList');
 if(progressArea){
  let p=null,loadError=null;try{p=await cloud.getProgress(id)}catch(e){loadError=e;console.warn('Progress could not be loaded:',e)}
  progressArea.innerHTML='<form id="progressForm" class="cms-form"><label>حالة العمل<select id="progressStatus"><option value="watching">أشاهده حالياً</option><option value="reading">أقرأه حالياً</option><option value="completed">أنهيته</option><option value="paused">أوقفته مؤقتاً</option><option value="planned">أريد البدء به</option></select></label><label>آخر حلقة / فصل وصلت إليه<input id="progressValue" type="number" min="0" max="100000" value="'+(p?.progress_value||0)+'"></label><label class="cms-wide">تفصيل إضافي (اختياري)<input id="progressLabel" maxlength="80" value="'+esc(p?.progress_label||'')+'" placeholder="مثال: الموسم الثاني، الحلقة 5"></label><button class="neo-admin-action" type="submit">حفظ التقدّم</button><span id="progressMessage" class="neo-review-message"></span></form><small class="neo-progress-note">'+(loadError?'تعذر جلب السجل من قاعدة البيانات؛ يمكنك المحاولة لاحقاً.':'يمكنك تحديث هذه المعلومات كلما تقدمت في المشاهدة أو القراءة.')+'</small>';
  if(p)$('#progressStatus').value=p.status;
  $('#progressForm').addEventListener('submit',async e=>{e.preventDefault();const msg=$('#progressMessage');try{const result=await cloud.saveProgress(id,{status:$('#progressStatus').value,progress_value:$('#progressValue').value,progress_label:$('#progressLabel').value});msg.textContent=result.sync_failed?'حُفظ التقدّم على هذا الجهاز، لكن تعذرت المزامنة مع الحساب. تحقق من إعداد قاعدة البيانات.':result.local_only?'حُفظ التقدّم على هذا الجهاز. سجّل الدخول لمزامنته بين أجهزتك.':'تم حفظ تقدّمك في حسابك بنجاح.'}catch(err){msg.textContent=err.message||'تعذر حفظ التقدّم.'}});
 }
 if(commentList){
  const render=async()=>{
   const rows=await cloud.getComments(id);
   const visible=rows.filter(row=>row.status==='visible'||row.status==='pending');
   commentList.innerHTML=visible.length?visible.map(row=>'<article class="neo-review-card" data-comment-id="'+row.id+'"><div class="neo-review-author"><b>'+esc(row.profiles?.display_name||'عضو LOANIME')+'</b></div><p>'+esc(row.comment_text)+'</p><small>'+ (row.status==='pending'?'تعليقك بانتظار موافقة الإدارة':'')+'</small></article>').join(''):'<div class="neo-admin-empty">لا توجد تعليقات منشورة بعد.</div>';
  };
  try{await render()}catch(error){commentList.innerHTML='<div class="neo-admin-empty">تعذر تحميل النقاش: '+esc(error.message||'خطأ في الاتصال')+'</div>';console.error(error)}
  $('#commentForm')?.addEventListener('submit',async event=>{
   event.preventDefault();
   const form=event.currentTarget,button=form.querySelector('button[type="submit"]'),msg=$('#commentMessage'),input=$('#commentText');
   if(button.disabled)return;
   button.disabled=true;msg.textContent='جارٍ إرسال تعليقك...';
   try{
    await cloud.submitComment(id,input.value);
    input.value='';msg.textContent='تم إرسال تعليقك، وسيظهر بعد موافقة الإدارة.';
    await render();
   }catch(error){msg.textContent=error.message||'تعذر إرسال التعليق.';console.error('Comment submission failed:',error)}
   finally{button.disabled=false}
  });
 }
}
async function memberTools(){
 const id=new URLSearchParams(location.search).get('id');if(!id)return;
 const profile=await waitFor(()=>{const el=$('#memberProfile');return el&&!el.hidden&&el.children.length?el:null;},12000);if(!profile)return;
 const cloud=await ready(),info=await cloud.getFollowInfo(id);if(info.isSelf)return;
 const area=document.createElement('div');area.style.cssText='display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin-top:12px';
 area.innerHTML='<span class="member-meta" id="followCounts">'+info.followers+' متابع · يتابع '+info.following+'</span><button class="neo-admin-action" id="followToggle">'+(info.isFollowing?'إلغاء المتابعة':'متابعة العضو')+'</button>';profile.lastElementChild.append(area);
 $('#followToggle').addEventListener('click',async()=>{const b=$('#followToggle');b.disabled=true;try{if(info.isFollowing){await cloud.unfollowMember(id);info.isFollowing=false;info.followers=Math.max(0,info.followers-1)}else{await cloud.followMember(id);info.isFollowing=true;info.followers++}b.textContent=info.isFollowing?'إلغاء المتابعة':'متابعة العضو';$('#followCounts').textContent=info.followers+' متابع · يتابع '+info.following}catch(e){alert(e.message)}finally{b.disabled=false}});
}
async function boot(){
 let cloud;
 try{cloud=await ready()}catch(e){console.error('LOANIME cloud connection failed:',e);return}
 try{await catalog()}catch(e){console.warn('Remote catalog unavailable; continuing with other features.',e)}
 if(location.pathname.endsWith('work.html')){try{await workTools()}catch(e){console.error('Work tools failed:',e)}}
 if(location.pathname.endsWith('member.html')){try{await memberTools()}catch(e){console.error('Member follow tools failed:',e)}}
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot);else boot();
})();
