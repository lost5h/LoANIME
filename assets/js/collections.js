(()=>{'use strict';
const $=s=>document.querySelector(s),esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let cloud,collections=[];
const metaCache=()=>{try{return JSON.parse(localStorage.getItem('loanime-anime-meta')||'{}')}catch{return {}}};
const metaFor=id=>metaCache()[id]||{};
const itemMeta=item=>({...metaFor(item.work_id),...(item.work_data||{})});
function message(value){$('#collectionMessage').textContent=value||'';}
function card(row){
 const items=row.items||[],cover=row.cover_url||items.map(x=>itemMeta(x).image).find(Boolean)||'';
 const art=cover?' style="background-image:url(&quot;'+esc(cover)+'&quot;)"':'';
 const thumbs=items.slice(0,8).map(item=>{const m=itemMeta(item),title=m.titleAr||m.title||item.work_id;return '<div class="collection-item">'+(m.image?'<img src="'+esc(m.image)+'" alt="">':'<span class="collection-item-placeholder">✦</span>')+'<small title="'+esc(title)+'">'+esc(title)+'</small><button type="button" data-remove-item="'+esc(row.id)+'" data-work-id="'+esc(item.work_id)+'" aria-label="حذف العمل">×</button></div>'}).join('');
 return '<article class="collection-card" data-collection-card="'+esc(row.id)+'"><div class="collection-cover"'+art+'></div><div class="collection-card-body"><div class="collection-card-head"><h2>'+esc(row.name)+'</h2><span class="collection-privacy-badge '+(row.is_public?'':'private')+'">'+(row.is_public?'عامة':'خاصة')+'</span></div><p>'+esc(row.description||'مجموعة شخصية في LOANIME')+'</p><div class="collection-items">'+(thumbs||'<small class="collections-empty">لم تضف أعمالاً إلى هذه المجموعة بعد.</small>')+'</div><div class="collection-card-actions"><button type="button" data-toggle-public="'+esc(row.id)+'">'+(row.is_public?'اجعلها خاصة':'اجعلها عامة')+'</button><button type="button" data-rename="'+esc(row.id)+'">تعديل الاسم</button><button type="button" class="danger" data-delete="'+esc(row.id)+'">حذف المجموعة</button></div></div></article>';
}
function renderPublicCollection(row){
 const items=row.items||[];
 const cards=items.map(item=>{const m=itemMeta(item),title=m.titleAr||m.title||'عمل محفوظ',url=m.url||(String(item.work_id).startsWith('anilist-')?'anime.html?anilist='+encodeURIComponent(String(item.work_id).slice(7)):String(item.work_id).startsWith('kitsu-')?'anime.html?kitsu='+encodeURIComponent(String(item.work_id).slice(6)):'work.html?id='+encodeURIComponent(item.work_id));return '<a class="public-collection-work" href="'+esc(url)+'">'+(m.image?'<img src="'+esc(m.image)+'" alt="" loading="lazy">':'<span class="public-collection-placeholder">✦</span>')+'<b>'+esc(title)+'</b><small>'+esc(m.typeLabel||m.type||'عمل')+'</small></a>'}).join('');
 $('#collectionsGrid').innerHTML='<article class="public-collection-detail"><div class="public-collection-cover"'+(row.cover_url?' style="background-image:url(&quot;'+esc(row.cover_url)+'&quot;)"':'')+'></div><div class="public-collection-content"><span class="collection-privacy-badge">مجموعة عامة</span><h2>'+esc(row.name)+'</h2><p>'+esc(row.description||'مجموعة عامة في LOANIME')+'</p><div class="public-collection-items">'+(cards||'<div class="collections-empty">هذه المجموعة لا تحتوي على أعمال بعد.</div>')+'</div></div></article>';
 $('#collectionsCount').textContent=items.length+' أعمال في المجموعة';$('#createOpen').hidden=true;$('#createPanel').hidden=true;document.querySelector('.collection-search-panel').hidden=true;$('#collectionsHeroTitle').textContent=row.name;document.title=row.name+' | LOANIME';
}
function render(){$('#collectionsCount').textContent=collections.length+' مجموعة';$('#collectionsGrid').innerHTML=collections.length?collections.map(card).join(''):'<div class="collections-empty">لم تنشئ أي مجموعة بعد. ابدأ بإنشاء أول قائمة خاصة بك.</div>';}
async function refresh(){collections=await cloud.getCollections();render();}
async function start(){
 await window.LOANIME_CLOUD.ready;cloud=window.LOANIME_CLOUD;
 const params=new URLSearchParams(location.search),publicUser=params.get('user');
 if(publicUser){const publicRows=await cloud.getPublicCollections(publicUser),selected=publicRows.find(row=>row.id===params.get('collection'));if(!selected)throw new Error('هذه المجموعة غير موجودة أو أنها خاصة.');renderPublicCollection(selected);return;}
 if(!(await cloud.isSignedIn())){location.href='account.html';return;}await refresh();
 $('#createOpen').addEventListener('click',()=>{$('#createPanel').hidden=false;$('#collectionName').focus()});
 $('#createCancel').addEventListener('click',()=>{$('#createPanel').hidden=true;$('#createForm').reset();message('')});
 $('#createForm').addEventListener('submit',async e=>{e.preventDefault();const b=e.submitter;b.disabled=true;message('جارٍ إنشاء المجموعة...');try{await cloud.createCollection({name:$('#collectionName').value,description:$('#collectionDescription').value,cover_url:$('#collectionCover').value,is_public:$('#collectionPublic').checked});$('#createForm').reset();$('#createPanel').hidden=true;message('تم إنشاء المجموعة.');await refresh()}catch(err){message(err.message||'تعذر إنشاء المجموعة.')}finally{b.disabled=false}});
 $('#collectionsGrid').addEventListener('click',async e=>{
  const remove=e.target.closest('[data-remove-item]'),toggle=e.target.closest('[data-toggle-public]'),rename=e.target.closest('[data-rename]'),del=e.target.closest('[data-delete]');
  try{if(remove){await cloud.removeFromCollection(remove.dataset.removeItem,remove.dataset.workId);await refresh();}
   else if(toggle){const row=collections.find(x=>x.id===toggle.dataset.togglePublic);await cloud.updateCollection(row.id,{is_public:!row.is_public});await refresh();}
   else if(rename){const row=collections.find(x=>x.id===rename.dataset.rename),name=prompt('اسم المجموعة الجديد:',row.name);if(name===null)return;await cloud.updateCollection(row.id,{name});await refresh();}
   else if(del){const row=collections.find(x=>x.id===del.dataset.delete);if(!confirm('حذف مجموعة «'+row.name+'» وكل الأعمال المرتبطة بها؟'))return;await cloud.deleteCollection(row.id);await refresh();}
  }catch(err){alert(err.message||'تعذر تنفيذ العملية.')}
 });
 $('#collectionSearchForm').addEventListener('submit',async e=>{e.preventDefault();const q=$('#collectionSearch').value.trim(),host=$('#collectionSearchResults');if(!q)return;host.textContent='جارٍ البحث في Kitsu...';
  try{const u=new URL('/api/kitsu',location.origin);u.searchParams.set('mode','collection');u.searchParams.set('type','anime');u.searchParams.set('query',q);u.searchParams.set('limit','20');const r=await fetch(u);const payload=await r.json();if(!r.ok)throw Error(payload.message||payload.error||'تعذر البحث');const rows=payload.data||[];
   host.innerHTML=rows.length?rows.map(item=>{const id=item.legacyId||'kitsu-'+item.id,title=item.title?.english||item.title?.romaji||'أنمي';try{const cache=metaCache();cache[id]={id,title,titleAr:title,type:'anime',typeLabel:'أنمي',year:item.seasonYear||'',image:item.coverImage?.extraLarge||item.coverImage?.large||'',kitsuId:item.id,anilistId:(item.legacyId||'').replace('anilist-',''),url:'anime.html?kitsu='+encodeURIComponent(item.id),source:'Kitsu'};localStorage.setItem('loanime-anime-meta',JSON.stringify(cache))}catch{}return '<article class="collection-search-result"><img src="'+esc(item.coverImage?.large||item.coverImage?.extraLarge||'')+'" alt=""><div><b>'+esc(title)+'</b><small>'+esc([item.seasonYear,item.format].filter(Boolean).join(' · '))+'</small><select data-search-collection aria-label="اختر المجموعة">'+collections.map(row=>'<option value="'+esc(row.id)+'">'+esc(row.name)+'</option>').join('')+'</select></div><button type="button" data-add-search="'+esc(id)+'">إضافة</button></article>'}).join(''):'<div class="collections-empty">لم نعثر على نتائج. جرّب الاسم الإنجليزي.</div>';
  }catch(err){host.textContent=err.message||'تعذر البحث حالياً.'}
 });
 $('#collectionSearchResults').addEventListener('click',async e=>{const b=e.target.closest('[data-add-search]');if(!b)return;const select=b.parentElement.querySelector('[data-search-collection]'),row=collections.find(x=>x.id===select?.value);if(!row){alert('أنشئ مجموعة أولاً ثم أضف إليها الأعمال.');return;}b.disabled=true;try{await cloud.addToCollection(row.id,b.dataset.addSearch,metaFor(b.dataset.addSearch));await refresh();b.textContent='تمت الإضافة'}catch(err){alert(err.message||'تعذرت الإضافة.')}finally{b.disabled=false;}});
}
start().catch(error=>{$('#collectionsGrid').innerHTML='<div class="collections-empty">'+esc(error.message||'تعذر تحميل مجموعاتك.')+'<br>تأكد من تشغيل ترحيل قاعدة بيانات المجموعات في Supabase.</div>';console.error('LOANIME collections:',error)});
})();