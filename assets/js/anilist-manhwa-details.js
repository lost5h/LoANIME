(()=>{'use strict';
const p=new URLSearchParams(location.search);if(p.get('type')!=='manhwa')return;
const app=document.querySelector('#app');if(!app)return;
const rawId=p.get('id')||'',slug=p.get('slug')||rawId.replace(/^comick-/,'');
const legacy=p.get('legacy')||'',origin=p.get('origin')||'';
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const translate=async value=>{const text=String(value||'').replace(/<[^>]*>/g,' ').replace(/\s+/g,' ').trim();if(!text)return 'لا يتوفر وصف لهذا العمل حالياً.';try{const r=await fetch('/api/translate',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({texts:[text.slice(0,4500)]})});if(!r.ok)return text;const d=await r.json();return d.translations?.[0]?.text||d.translations?.[0]||text}catch{return text}};
const css=`<style>
.external-detail{max-width:1180px;margin:0 auto;padding:24px 0 60px;overflow:hidden}
.external-hero{display:grid;grid-template-columns:minmax(180px,250px) minmax(0,1fr);gap:24px;padding:22px;border:1px solid rgba(105,217,255,.2);border-radius:22px;background:radial-gradient(ellipse at 100% 0%,rgba(25,131,177,.17),transparent 48%),linear-gradient(145deg,#10253b,#091725 78%);box-shadow:0 18px 45px #0004}
.external-poster{width:100%;max-height:390px;object-fit:cover;border-radius:15px;background:#0b1a28}
.external-section{margin:18px 0;padding:20px;border:1px solid rgba(105,217,255,.14);border-radius:18px;background:linear-gradient(145deg,rgba(12,31,48,.96),rgba(7,20,33,.96))}
.external-section h2{margin:0 0 14px;color:#eaf7ff;font-size:19px}
.external-stats{display:grid;grid-template-columns:repeat(auto-fit,minmax(135px,1fr));gap:10px}
.external-stat{padding:13px;border:1px solid rgba(105,217,255,.14);border-radius:13px;background:#0c2031}
.external-stat small,.external-stat b{display:block}.external-stat small{color:#9bbbd0;font-size:10px}.external-stat b{margin-top:6px;color:#8ce4ff;font-size:15px;overflow-wrap:anywhere}
.external-tags,.external-facts{display:flex;flex-wrap:wrap;gap:8px;margin:12px 0}.external-tags span,.external-facts span{padding:7px 10px;border:1px solid rgba(105,217,255,.16);border-radius:10px;background:#102b42;color:#c5eaff;font-size:11px}
.external-original,.external-muted{color:#91aabd;font-size:11px;line-height:1.8}.external-hero h1{color:#eaf7ff;font-size:clamp(24px,4vw,36px);margin:8px 0}.external-hero p{color:#c2d6e5;line-height:1.9}
.external-actions{display:flex;gap:9px;flex-wrap:wrap;margin-top:18px}.external-actions button,.external-actions a,.external-error button{border:1px solid #3d8caf;border-radius:11px;padding:10px 14px;background:#123c57;color:#eaf7ff;text-decoration:none;cursor:pointer}
.external-related-list{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:9px}.external-related{padding:12px;border:1px solid #24455a;border-radius:11px;color:#eaf7ff;background:#0c2031;text-decoration:none}
.external-error{text-align:center;padding:55px 12px;color:#c9dbe8}.external-error button{margin-top:12px}
@media(max-width:620px){.external-hero{grid-template-columns:1fr;padding:15px}.external-poster{width:min(70%,230px);margin:auto}.external-section{padding:15px}}
</style>`;
async function bindFavorite(buttonId,favoriteId){
 try{await import('./cloud-library.js');await window.LOANIME_CLOUD.ready;const cloud=window.LOANIME_CLOUD,button=document.getElementById(buttonId),ids=await cloud.getFavoriteIds();if(!button)return;button.textContent=ids.includes(favoriteId)?'★ في المفضلة':'☆ أضف للمفضلة';button.addEventListener('click',async()=>{button.disabled=true;try{const saved=await cloud.toggleFavorite(favoriteId);button.textContent=saved.favorite?'★ في المفضلة':'☆ أضف للمفضلة'}catch(error){button.textContent=error.message||'تعذر التحديث'}finally{button.disabled=false}})}catch(error){console.warn('LOANIME favorite integration:',error)}
}
async function loadLegacyKitsu(){
 const external=rawId.replace(/^anilist-/,'');
 if(!/^\\d{1,12}$/.test(external))throw Error('معرّف العمل القديم غير صالح.');
 const u=new URL('/api/kitsu',location.origin);u.searchParams.set('mode','mapping');u.searchParams.set('type','manga');u.searchParams.set('id',external);u.searchParams.set('site','anilist/manga');
 const response=await fetch(u);const result=await response.json().catch(()=>({}));
 if(!response.ok||!result.data)throw Error('لم نعثر على ربط Kitsu لهذا العمل القديم.');
 const item=result.data,title=item.title?.english||item.title?.romaji||item.title?.native||'مانهوا';
 const description=await translate(item.description||'');
 const cover=item.coverImage?.extraLarge||item.coverImage?.large||'';
 const label=origin==='KR'?'مانهوا كورية':origin==='CN'?'مانها صينية':'مانهوا';
 const stats=[['عدد الفصول',item.chapters||'غير محدد'],['عدد المجلدات',item.volumes||'غير محدد'],['التقييم العام',item.averageScore?(item.averageScore/10).toFixed(1)+'/10':'غير متوفر'],['الحالة',item.status||'غير محددة']];
 app.innerHTML=css+'<div class="crumb"><a href="index.html">الرئيسية</a> / <a href="category.html?type=manhwa">المانهوا</a> / '+esc(title)+'</div><div class="external-detail"><section class="external-hero"><img class="external-poster" src="'+esc(cover||'assets/images/placeholder.webp')+'" alt="'+esc(title)+'"><div><div class="external-original">LOANIME / LEGACY TITLE</div><h1>'+esc(title)+'</h1><div class="external-tags"><span>'+label+'</span></div><p>'+esc(description)+'</p><div class="external-actions"><button id="comickFavorite" type="button">☆ أضف للمفضلة</button><a href="category.html?type=manhwa">العودة إلى المانهوا</a></div></div></section><section class="external-section"><h2>معلومات العمل</h2><div class="external-stats">'+stats.map(x=>'<article class="external-stat"><small>'+esc(x[0])+'</small><b>'+esc(x[1])+'</b></article>').join('')+'</div><p class="external-muted">هذا عمل محفوظ سابقاً في LOANIME. عُرضت بياناته عبر ربط Kitsu للحفاظ على وصولك إلى قائمتك القديمة.</p></section></div>';
 await bindFavorite('comickFavorite',legacy||('anilist-'+external));document.title=title+' | LOANIME';
}
function fail(message){app.innerHTML=css+'<div class="external-error"><h2>تعذر تحميل تفاصيل المانهوا</h2><p>'+esc(message)+'</p><button id="retryComick">إعادة المحاولة</button></div>';document.querySelector('#retryComick')?.addEventListener('click',load)}
async function load(){
 app.innerHTML=css+'<div class="missing">جارٍ تحميل تفاصيل المانهوا…</div>';
 try{
  if(!p.get('slug')&&!rawId.startsWith('comick-')){await loadLegacyKitsu();return;}
  if(!slug||slug.length>160)throw Error('معرّف العمل غير صالح.');
  app.innerHTML=css+'<div class="missing">جارٍ تحميل تفاصيل المانهوا من Comick…</div>';
  const url=new URL('/api/comick',location.origin);url.searchParams.set('mode','details');url.searchParams.set('slug',slug);
  const response=await fetch(url);const result=await response.json().catch(()=>({}));
  if(!response.ok)throw Error(result.message||result.error||'Comick HTTP '+response.status);
  const root=result.raw||result.data?.[0]||{},comic=root.comic||root.data?.comic||root.data||root;
  const title=comic.title||comic.name||root.title||'عمل بدون عنوان';
  const description=await translate(comic.desc||comic.description||root.desc||'');
  const cover=comic.cover_url||comic.cover?.url||comic.thumbnail||root.cover_url||(comic.md_covers?.[0]?.b2key?'https://meo.comick.pictures/'+comic.md_covers[0].b2key:'');
  const country=String(comic.country||comic.countryOfOrigin||origin).toLowerCase();
  const label=country==='kr'||country==='ko'?'مانهوا كورية':country==='cn'||country==='zh'?'مانها صينية':'مانهوا';
  const genres=(comic.genres||root.genres||[]).map(x=>typeof x==='string'?x:(x.name||x.title||'')).filter(Boolean);
  const authors=(root.authors||comic.authors||[]).map(x=>typeof x==='string'?x:(x.name||x.title||'')).filter(Boolean);
  const artists=(root.artists||comic.artists||[]).map(x=>typeof x==='string'?x:(x.name||x.title||'')).filter(Boolean);
  const status=String(comic.status||'').toLowerCase();
  const statusAr=({1:'مستمرة',2:'مكتملة',3:'ملغاة',4:'متوقفة',ongoing:'مستمرة',completed:'مكتملة',hiatus:'متوقفة',cancelled:'ملغاة'})[status]||status||'غير محددة';
  const latest=comic.last_chapter||comic.last_released_number||comic.lastChapter||'';
  const rating=Number(comic.bayesian_rating||comic.rating||0);
  const facts=[label,comic.year||'',statusAr,comic.demographic||''].filter(Boolean);
  const stats=[['التقييم العام',rating?(rating<=10?rating.toFixed(1):rating/10+'/10'):'غير متوفر'],['آخر فصل منشور',latest||'غير محدد'],['سنة الإصدار',comic.year||'غير محددة'],['الحالة',statusAr],['التصنيف العمري',comic.content_rating||'غير محدد']];
  const relations=(root.related||root.relations||comic.related||[]).slice(0,10);
  const related=relations.map(x=>{const c=x.comic||x;const s=c.slug||c.hid;return s?'<a class="external-related" href="work.html?type=manhwa&id=comick-'+encodeURIComponent(c.hid||s)+'&slug='+encodeURIComponent(s)+'&origin='+encodeURIComponent(country)+'"><b>'+esc(c.title||'عمل مرتبط')+'</b></a>':''}).join('');
  app.innerHTML=css+'<div class="crumb"><a href="index.html">الرئيسية</a> / <a href="category.html?type=manhwa">المانهوا</a> / '+esc(title)+'</div><div class="external-detail"><section class="external-hero"><img class="external-poster" src="'+esc(cover||'assets/images/placeholder.webp')+'" alt="'+esc(title)+'"><div><div class="external-original">LOANIME / COMICK CATALOG</div><h1>'+esc(title)+'</h1><div class="external-tags">'+facts.map(x=>'<span>'+esc(x)+'</span>').join('')+genres.map(x=>'<span>'+esc(x)+'</span>').join('')+'</div><p>'+esc(description)+'</p><div class="external-actions"><button id="comickFavorite" type="button">☆ أضف للمفضلة</button><a href="category.html?type=manhwa">العودة إلى المانهوا</a></div></div></section><section class="external-section"><h2>معلومات العمل</h2><div class="external-stats">'+stats.map(x=>'<article class="external-stat"><small>'+esc(x[0])+'</small><b>'+esc(x[1])+'</b></article>').join('')+'</div><p class="external-muted">آخر فصل منشور ليس بالضرورة العدد النهائي لفصول العمل؛ لا نعرضه على أنه إجمالي الفصول.</p></section><section class="external-section"><h2>المؤلف والرسام</h2><p>المؤلف: '+esc(authors.join('، ')||'غير متوفر')+'</p><p>الرسام: '+esc(artists.join('، ')||'غير متوفر')+'</p></section>'+(related?'<section class="external-section"><h2>أعمال مرتبطة</h2><div class="external-related-list">'+related+'</div></section>':'')+'<p class="external-muted">البيانات الوصفية والأغلفة من Comick. لا يتم تشغيل أو استضافة فصول القراءة من هذه الصفحة.</p></div>';
  const favoriteId=legacy||('comick-'+String(comic.hid||slug));
  await bindFavorite('comickFavorite',favoriteId);
  document.title=title+' | LOANIME';
 }catch(error){console.error('LOANIME Comick details:',error);fail(error.message||'تعذر الاتصال بالمصدر')}
}
load();
})();