import "./cloud-library.js";
(()=>{'use strict';
const $=s=>document.querySelector(s),esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let cloud,collections=[];
const metaCache=()=>{try{return JSON.parse(localStorage.getItem('loanime-anime-meta')||'{}')}catch{return {}}};
const metaFor=id=>metaCache()[id]||{};
const itemMeta=item=>({...metaFor(item.work_id),...(item.work_data||{})});
function workUrl(id,w={}){const key=String(id),type=String(w.type||'').toLowerCase();if(key.startsWith('kitsu-'))return 'anime.html?kitsu='+encodeURIComponent(key.slice(6));if(key.startsWith('anilist-')&&['manga','manhwa','manhua'].includes(type))return 'work.html?type='+encodeURIComponent(type)+'&id='+encodeURIComponent(key);if(key.startsWith('anilist-'))return 'anime.html?anilist='+encodeURIComponent(key.slice(7));if(key.startsWith('tmdb-')){const m=key.match(/^tmdb-(movie|tv)-(.+)$/);if(m)return 'work.html?type=cinema&media='+m[1]+'&id='+encodeURIComponent(m[2])+'&workId='+encodeURIComponent(key)}if(key.startsWith('comick-'))return 'work.html?type='+encodeURIComponent(type==='manhua'?'manhua':'manhwa')+'&id='+encodeURIComponent(key)+'&slug='+encodeURIComponent(w.slug||key.slice(7));if(['cinema','manhwa','manhua','manga'].includes(type))return 'work.html?type='+encodeURIComponent(type)+'&id='+encodeURIComponent(key)+(w.mediaType?'&media='+encodeURIComponent(w.mediaType):'');return 'work.html?id='+encodeURIComponent(key)}
function message(value){$('#collectionMessage').textContent=value||'';}
function card(row){
 const items=row.items||[],cover=row.cover_url||items.map(x=>itemMeta(x).image).find(Boolean)||'';
 const art=cover?' style="background-image:url(&quot;'+esc(cover)+'&quot;)"':'';
 const orderedItems=[...items].sort((a,b)=>new Date(a.created_at||a.added_at||0)-new Date(b.created_at||b.added_at||0));
 const thumbs=orderedItems.slice(0,8).map(item=>{const m=itemMeta(item),title=m.titleAr||m.title||item.work_id;return '<div class="collection-item">'+(m.image?'<img src="'+esc(m.image)+'" alt="">':'<span class="collection-item-placeholder">✦</span>')+'<small title="'+esc(title)+'">'+esc(title)+'</small><button type="button" data-remove-item="'+esc(row.id)+'" data-work-id="'+esc(item.work_id)+'" aria-label="حذف العمل">×</button></div>'}).join('');
 return '<article class="collection-card collection-card-modern" data-collection-card="'+esc(row.id)+'"><div class="collection-cover"'+art+'><span class="collection-cover-count">'+items.length+' أعمال</span><label class="collection-cover-change" title="اختيار غلاف من الجهاز">تغيير الغلاف<input type="file" accept="image/jpeg,image/png,image/webp,image/gif,image/avif" data-cover-file="'+esc(row.id)+'" aria-label="اختيار غلاف المجموعة"></label></div><div class="collection-card-body"><div class="collection-card-head"><h2>'+esc(row.name)+'</h2><span class="collection-privacy-badge '+(row.is_public?'':'private')+'">'+(row.is_public?'عامة':'خاصة')+'</span></div><p>'+esc(row.description||'مجموعة شخصية في LOANIME')+'</p><div class="collection-items">'+(thumbs||'<small class="collections-empty">لا توجد أعمال في هذه المجموعة بعد.</small>')+'</div><div class="collection-card-actions"><button type="button" data-toggle-public="'+esc(row.id)+'">'+(row.is_public?'جعلها خاصة':'جعلها عامة')+'</button><button type="button" data-rename="'+esc(row.id)+'">تعديل الاسم</button><button type="button" class="danger" data-delete="'+esc(row.id)+'">حذف</button></div></div></article>';
}
function renderPublicCollection(row){
 const items=row.items||[];
 const cards=items.map(item=>{const m=itemMeta(item),title=m.titleAr||m.title||'عمل محفوظ',url=m.url||workUrl(item.work_id,m);return '<a class="public-collection-work" href="'+esc(url)+'">'+(m.image?'<img src="'+esc(m.image)+'" alt="" loading="lazy">':'<span class="public-collection-placeholder">✦</span>')+'<b>'+esc(title)+'</b><small>'+esc(m.typeLabel||m.type||'عمل')+'</small></a>'}).join('');
 $('#collectionsGrid').innerHTML='<article class="public-collection-detail"><div class="public-collection-cover"'+(row.cover_url?' style="background-image:url(&quot;'+esc(row.cover_url)+'&quot;)"':'')+'></div><div class="public-collection-content"><span class="collection-privacy-badge">مجموعة عامة</span><h2>'+esc(row.name)+'</h2><p>'+esc(row.description||'مجموعة عامة في LOANIME')+'</p><div class="public-collection-items">'+(cards||'<div class="collections-empty">هذه المجموعة لا تحتوي على أعمال بعد.</div>')+'</div></div></article>';
 $('#collectionsCount').textContent=items.length+' أعمال في المجموعة';$('#createOpen').hidden=true;$('#createPanel').hidden=true;document.querySelector('.collection-search-panel').hidden=true;$('#collectionsHeroTitle').textContent=row.name;document.title=row.name+' | LOANIME';
}
function render(){$('#collectionsCount').textContent=collections.length+' مجموعة';$('#collectionsGrid').innerHTML=collections.length?collections.map(card).join(''):'<div class="collections-empty">لم تنشئ أي مجموعة بعد. ابدأ بإنشاء أول قائمة خاصة بك.</div>';}
async function refresh(){collections=await cloud.getCollections();render();}
async function start(){
 const params=new URLSearchParams(location.search),publicUser=params.get('user');
 if(!document.querySelector('#collectionsGrid'))return;
 if(location.pathname.endsWith('/collections.html')&&!publicUser){location.replace('watchlist.html#myCollections');return;}
 await window.LOANIME_CLOUD?.ready;if(!window.LOANIME_CLOUD)throw new Error('تعذر تهيئة اتصال قاعدة البيانات. أعد تحميل الصفحة، وإذا استمرت المشكلة تحقق من اتصال الإنترنت.');cloud=window.LOANIME_CLOUD;
 if(publicUser){const publicRows=await cloud.getPublicCollections(publicUser),selected=publicRows.find(row=>row.id===params.get('collection'));if(!selected)throw new Error('هذه المجموعة غير موجودة أو أنها خاصة.');renderPublicCollection(selected);return;}
 if(!(await cloud.isSignedIn())){$('#collectionsGrid').innerHTML='<div class="collections-auth-notice"><b>مجموعاتك الشخصية تنتظرك</b><p>سجّل الدخول لإنشاء مجموعاتك وحفظ أعمالك ومزامنتها بين أجهزتك.</p><button type="button" id="collectionsLogin">تسجيل الدخول أو إنشاء حساب</button></div>';$('#collectionsCount').textContent='مساحة المجموعات';$('#createOpen').hidden=true;$('#collectionsLogin')?.addEventListener('click',()=>cloud.requestSignIn('سجّل الدخول لعرض مجموعاتك الشخصية.'));return;}await refresh();
 const coverInput=$('#collectionCoverFile'),preview=$('#collectionCoverPreview');
 coverInput?.addEventListener('change',()=>{const file=coverInput.files?.[0];if(!file){preview.hidden=true;return;}if(!file.type.startsWith('image/')||file.size>4*1024*1024){alert('اختر صورة صالحة لا يتجاوز حجمها 4 ميجابايت.');coverInput.value='';preview.hidden=true;return;}preview.querySelector('img').src=URL.createObjectURL(file);preview.hidden=false;});
 $('#collectionGrid')?.addEventListener('click',()=>{});
 $('#collectionSearchPanel')?.addEventListener('toggle',()=>{if($('#collectionSearchPanel').open)$('#collectionSearch').focus();});
 $('#createOpen').addEventListener('click',()=>{$('#createPanel').hidden=false;$('#collectionName').focus()});
 $('#createCancel').addEventListener('click',()=>{$('#createPanel').hidden=true;$('#createForm').reset();message('')});
 $('#createForm').addEventListener('submit',async e=>{e.preventDefault();const b=e.submitter;b.disabled=true;message('جارٍ إنشاء المجموعة...');try{const file=coverInput?.files?.[0];let cover_url='';if(file)cover_url=await cloud.uploadCollectionCover(file);await cloud.createCollection({name:$('#collectionName').value,description:$('#collectionDescription').value,cover_url,is_public:$('#collectionPublic').checked});$('#createForm').reset();preview.hidden=true;$('#createPanel').hidden=true;message('تم إنشاء المجموعة.');await refresh()}catch(err){message(err.message||'تعذر إنشاء المجموعة.')}finally{b.disabled=false}});
 $('#collectionsGrid').addEventListener('change',async e=>{const input=e.target.closest('[data-cover-file]');if(!input?.files?.[0])return;const file=input.files[0],row=collections.find(x=>x.id===input.dataset.coverFile);if(!row)return;if(!file.type.startsWith('image/')||file.size>4*1024*1024){alert('اختر صورة لا يتجاوز حجمها 4 ميجابايت.');input.value='';return;}try{const url=await cloud.uploadCollectionCover(file);await cloud.updateCollection(row.id,{cover_url:url});await refresh();}catch(err){alert(err.message||'تعذر رفع صورة المجموعة.');}finally{input.value='';}});
 $('#collectionsGrid').addEventListener('click',async e=>{
  const remove=e.target.closest('[data-remove-item]'),toggle=e.target.closest('[data-toggle-public]'),rename=e.target.closest('[data-rename]'),del=e.target.closest('[data-delete]');
  try{
   if(remove){await cloud.removeFromCollection(remove.dataset.removeItem,remove.dataset.workId);await refresh();}
   else if(toggle){const row=collections.find(x=>x.id===toggle.dataset.togglePublic);await cloud.updateCollection(row.id,{is_public:!row.is_public});await refresh();}
   else if(rename){const row=collections.find(x=>x.id===rename.dataset.rename),name=prompt('اسم المجموعة الجديد:',row.name);if(name===null)return;await cloud.updateCollection(row.id,{name});await refresh();}
   else if(del){const row=collections.find(x=>x.id===del.dataset.delete);if(!confirm('حذف مجموعة «'+row.name+'» وكل الأعمال المرتبطة بها؟'))return;await cloud.deleteCollection(row.id);await refresh();}
  }catch(err){alert(err.message||'تعذر تنفيذ العملية.')}
 });

}
start().catch(error=>{const host=$('#collectionsGrid');if(host)host.innerHTML='<div class="collections-error"><b>تعذر تحميل المجموعات</b><p>'+esc(error?.message||'حدث خطأ غير متوقع أثناء تشغيل الصفحة.')+'</p><small>إذا كانت هذه أول مرة تستخدم المجموعات، تأكد من تنفيذ ملف supabase/collections.sql في Supabase.</small><button type="button" id="collectionsRetry">إعادة المحاولة</button></div>';document.querySelector('#collectionsRetry')?.addEventListener('click',()=>location.reload());console.error('LOANIME collections:',error)});
})();