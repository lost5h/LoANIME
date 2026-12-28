(()=>{'use strict';
const p=new URLSearchParams(location.search),type=p.get('type'),id=p.get('id'),media=p.get('media')||'movie';
if(!id||type!=='cinema')return;
const app=document.querySelector('#app');if(!app)return;
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const arDate=v=>v?new Date(v+'T00:00:00').toLocaleDateString('ar-IQ',{year:'numeric',month:'long',day:'numeric'}):'غير متوفر';
const statusNames={'Returning Series':'مستمر','In Production':'قيد الإنتاج','Post Production':'في مرحلة ما بعد الإنتاج','Planned':'مخطط','Pilot':'حلقة تجريبية','Released':'صدر','Ended':'منتهٍ','Canceled':'ملغى','Returning':'مستمر',ongoing:'مستمر',completed:'مكتمل',hiatus:'متوقف',cancelled:'ملغى',releasing:'يُنشر حالياً',finished:'مكتمل'};
const css=`<style>
.external-detail{max-width:1180px;margin:0 auto;padding:24px 0 60px;overflow:hidden}
.external-hero{display:grid;grid-template-columns:minmax(190px,270px) minmax(0,1fr);align-items:start;gap:clamp(18px,3vw,32px);padding:20px;margin:12px 0 24px;border:1px solid rgba(105,217,255,.2);border-radius:22px;background:radial-gradient(ellipse at 100% 0%,rgba(25,131,177,.17),transparent 48%),linear-gradient(145deg,#10253b,#091725 78%);box-shadow:0 18px 45px #0004}
.external-poster{display:block;width:100%;max-height:420px;object-fit:cover;object-position:center;border:1px solid #28516a;border-radius:15px;background:#0b1a28}
.external-backdrop{display:block;width:100%;height:clamp(130px,22vw,230px);object-fit:cover;object-position:center;border:1px solid rgba(105,217,255,.16);border-radius:16px;margin:0 0 16px}
.external-detail h1{font-size:clamp(25px,3.5vw,40px);line-height:1.35;margin:8px 0;color:#f0f8ff}
.external-original{direction:ltr;text-align:right;color:#91b4ca;font:600 14px Outfit;overflow-wrap:anywhere}
.external-detail p{color:#c1d1df;line-height:1.9}
.external-tags,.external-facts{display:flex;flex-wrap:wrap;gap:8px;margin:14px 0}
.external-facts span,.external-tags span{display:inline-flex;align-items:center;border:1px solid rgba(105,217,255,.2);border-radius:30px;padding:5px 11px;background:rgba(14,48,70,.6);color:#a9e6ff;font-size:11px}
.external-section{margin:16px 0;padding:clamp(16px,2.5vw,24px);border:1px solid rgba(105,217,255,.15);border-radius:19px;background:linear-gradient(145deg,rgba(12,31,48,.96),rgba(7,20,33,.96));box-shadow:0 12px 30px #0003}
.external-section h2{font-size:clamp(17px,2vw,21px);margin:0 0 16px;color:#eaf7ff}
.external-stats{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px}
.external-release-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}
.external-stat{display:flex;flex-direction:column;justify-content:flex-start;gap:6px;min-width:0;min-height:88px;padding:13px 15px;border:1px solid rgba(105,217,255,.14);border-radius:14px;background:linear-gradient(145deg,#102b46,#091a2d)}
.external-stat small{font-size:10px;color:#9bbbd0}
.external-stat b{display:block;min-width:0;font-size:clamp(13px,1.5vw,16px);line-height:1.65;color:#8ce4ff;overflow-wrap:anywhere;word-break:normal}
.external-muted{color:#91aabd;font-size:11px;line-height:1.8;margin:12px 0 0}
.external-chip-list{display:flex;flex-wrap:wrap;gap:8px}
.external-chip{display:inline-flex;align-items:center;max-width:100%;padding:8px 12px;border:1px solid rgba(105,217,255,.16);border-radius:11px;background:rgba(13,44,65,.72);color:#c5eaff;font-size:12px;line-height:1.5;overflow-wrap:anywhere}
.external-cast-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(170px,1fr));gap:9px}
.external-cast-item{min-width:0;padding:11px 13px;border:1px solid rgba(105,217,255,.13);border-radius:12px;background:#0c2031}
.external-cast-item b,.external-cast-item small{display:block;overflow-wrap:anywhere}
.external-cast-item b{font-size:12px;color:#e4f4ff;line-height:1.6}
.external-cast-item small{font-size:10px;color:#8eb5cc;margin-top:3px}
.external-actions{display:flex;gap:10px;flex-wrap:wrap;margin-top:20px}.external-watch-btn,.external-back-btn{display:inline-flex;align-items:center;justify-content:center;min-height:44px;padding:10px 18px;border-radius:12px;font-size:12px;font-weight:700;text-decoration:none}.external-watch-btn{background:linear-gradient(120deg,#087eae,#20a9dc);border:1px solid #58c9ef;color:#fff;box-shadow:0 8px 22px #087eae35}.external-back-btn{border:1px solid #31516a;background:#10253a;color:#c8eaff}.external-watch-btn:hover,.external-back-btn:hover{filter:brightness(1.12)}
.external-error{text-align:center;padding:60px 10px;color:#c9c3b8}
.external-error button{background:#12628a;color:#fff;border:1px solid #64c9f1;border-radius:10px;padding:9px 16px;margin-top:12px}
@media(max-width:760px){.external-hero{grid-template-columns:minmax(130px,190px) minmax(0,1fr);gap:15px;padding:15px}.external-poster{max-height:300px}.external-stats{grid-template-columns:repeat(2,minmax(0,1fr))}}
@media(max-width:520px){.external-hero{grid-template-columns:1fr}.external-poster{width:min(68%,230px);max-height:330px;margin:0 auto}.external-stats,.external-release-grid{grid-template-columns:repeat(2,minmax(0,1fr))}.external-cast-grid{grid-template-columns:repeat(2,minmax(0,1fr))}.external-stat{min-height:78px;padding:11px}.external-section{padding:15px;border-radius:15px}}
@media(max-width:350px){.external-stats,.external-release-grid,.external-cast-grid{grid-template-columns:1fr}}
</style>`
function fail(msg){app.innerHTML=css+'<div class="external-error"><h1>تعذر تحميل تفاصيل العمل</h1><p>'+esc(msg)+'</p><button id="retryExternal">إعادة المحاولة</button></div>';document.querySelector('#retryExternal').onclick=load}
async function load(){app.innerHTML=css+'<div class="missing">جارٍ تحميل تفاصيل العمل من المصدر…</div>';try{
 let data,heading,poster,genres=[],facts=[],sections='',sourceUrl='';
 if(type==='cinema'){
  if(!['movie','tv'].includes(media))throw Error('نوع العمل غير صالح');
  const res=await fetch('/api/tmdb?kind=details&media='+media+'&id='+encodeURIComponent(id));
  if(!res.ok){const e=await res.json().catch(()=>({}));throw Error(e.message||e.error||'TMDB HTTP '+res.status)}
  data=await res.json();heading=data.title||data.name||'بدون عنوان';poster=data.poster_path?'https://image.tmdb.org/t/p/w780'+data.poster_path:'';const backdrop=data.backdrop_path?'https://image.tmdb.org/t/p/w1280'+data.backdrop_path:'';
  genres=(data.genres||[]).map(x=>x.name);const date=data.release_date||data.first_air_date;facts=[media==='movie'?'فيلم':'مسلسل',date?date.slice(0,4):'',data.status||'',data.vote_average?'★ '+Number(data.vote_average).toFixed(1)+'/10':'',data.runtime?data.runtime+' دقيقة':(data.number_of_seasons?data.number_of_seasons+' مواسم':'')].filter(Boolean);
  const cast=(data.credits?.cast||[]).slice(0,12);const companies=(data.production_companies||[]).slice(0,8);
  const ratingStats=[['تقييم TMDB',data.vote_average?(Number(data.vote_average).toFixed(1)+'/10'):'غير متوفر'],['عدد الأصوات',Number(data.vote_count||0).toLocaleString('ar-IQ')],['الشعبية',Number(data.popularity||0).toFixed(1)],['المدة',data.runtime?data.runtime+' دقيقة':(data.episode_run_time?.[0]?data.episode_run_time[0]+' دقيقة':'غير متوفر')],['عدد المواسم',data.number_of_seasons||'—'],['عدد الحلقات',data.number_of_episodes||'—']];
  const languageNames={en:'الإنجليزية',ja:'اليابانية',ko:'الكورية',zh:'الصينية',ar:'العربية',fr:'الفرنسية',es:'الإسبانية',de:'الألمانية',it:'الإيطالية',hi:'الهندية'};const countryNames={US:'الولايات المتحدة',GB:'المملكة المتحدة',KR:'كوريا الجنوبية',JP:'اليابان',CN:'الصين',CA:'كندا',FR:'فرنسا',DE:'ألمانيا',IT:'إيطاليا',ES:'إسبانيا',IN:'الهند',AU:'أستراليا'};const releaseDetails=[['تاريخ الإصدار',arDate(data.release_date||data.first_air_date)],['الحالة',statusNames[data.status]||data.status||'غير متوفر'],['بلد الإنتاج',(data.production_countries||[]).map(x=>countryNames[x.iso_3166_1]||x.name).join('، ')||'غير متوفر'],['اللغة الأصلية',languageNames[data.original_language]||data.original_language||'غير متوفر'],['التصنيفات',genres.join('، ')||'غير متوفر']];
  sections='<section class="external-section"><h2>التقييمات والاستقبال</h2><div class="external-stats">'+ratingStats.map(x=>'<article class="external-stat"><small>'+esc(x[0])+'</small><b>'+esc(x[1])+'</b></article>').join('')+'</div><p class="external-muted">التقييم وعدد الأصوات والشعبية من TMDB، وهي مؤشرات عامة وليست تقييمك الشخصي.</p></section><section class="external-section"><h2>تفاصيل الإصدار</h2><div class="external-release-grid">'+releaseDetails.map(x=>'<article class="external-stat"><small>'+esc(x[0])+'</small><b>'+esc(x[1])+'</b></article>').join('')+'</div></section><section class="external-section"><h2>شركات الإنتاج</h2><div class="external-chip-list">'+(companies.length?companies.map(x=>'<span class="external-chip">'+esc(x.name)+'</span>').join(''):'<span class="external-muted">غير متوفر</span>')+'</div></section><section class="external-section"><h2>طاقم التمثيل</h2><div class="external-cast-grid">'+(cast.length?cast.map(x=>'<article class="external-cast-item"><b>'+esc(x.name)+'</b><small>'+esc(x.character||'ممثل')+'</small></article>').join(''):'<span class="external-muted">لا تتوفر معلومات طاقم التمثيل حالياً.</span>')+'</div></section>';
  sourceUrl='https://www.themoviedb.org/'+media+'/'+id;
  app.innerHTML=css+'<div class="crumb"><a href="index.html">الرئيسية</a> / <a href="category.html?type=cinema">السينما</a> / '+esc(heading)+'</div><div class="external-detail">'+(backdrop?'<img class="external-backdrop" src="'+esc(backdrop)+'" alt="">':'')+'<section class="external-hero"><img class="external-poster" src="'+esc(poster||'assets/images/placeholder.webp')+'" alt="'+esc(heading)+'"><div><div class="eyebrow">LOANIME / CINEMA PROFILE</div><div class="external-original">'+esc(data.original_title||data.original_name||'')+'</div><h1>'+esc(heading)+'</h1><div class="external-tags">'+genres.map(g=>'<span>'+esc(g)+'</span>').join('')+'</div><p>'+esc(data.overview||'لا يتوفر ملخص لهذا العمل باللغة العربية حالياً.')+'</p><div class="external-facts">'+facts.map(f=>'<span>'+esc(f)+'</span>').join('')+'</div><div class="external-actions"><a class="external-watch-btn" href="cinema-watch.html?media='+media+'&id='+encodeURIComponent(id)+'">▶ شاهد الآن</a><a class="external-back-btn" href="category.html?type=cinema">العودة إلى السينما</a></div></div></section><section class="external-section"><h2>عن '+(media==='movie'?'الفيلم':'المسلسل')+'</h2><p>'+esc(data.overview||'لا يتوفر وصف إضافي.')+'</p></section>'+sections+'<p class="external-muted">البيانات الوصفية مقدمة من TMDB.</p></div>';
 }else{
  const res=await fetch('/api/mangadex?id='+encodeURIComponent(id)+'&includes[]=cover_art&includes[]=author&includes[]=artist');
  if(!res.ok){const e=await res.json().catch(()=>({}));throw Error(e.message||e.error||'MangaDex HTTP '+res.status)}
  const payload=await res.json();data=payload.data||payload;const a=data.attributes||{},titles=a.title||{},descs=a.description||{};heading=titles.en||titles['ja-ro']||Object.values(titles)[0]||'بدون عنوان';
  const desc=descs.en||Object.values(descs)[0]||'لا يتوفر ملخص لهذا العمل حالياً.';const cover=(data.relationships||[]).find(r=>r.type==='cover_art')?.attributes?.fileName;poster=cover?'https://uploads.mangadex.org/covers/'+data.id+'/'+cover+'.512.jpg':'';
  genres=(a.tags||[]).map(t=>t.attributes?.name?.en).filter(Boolean);const lang=a.originalLanguage||'';const origin=lang==='ko'?'مانهوا كورية':(['zh','zh-hk'].includes(lang)?'مانها صينية':'مانهوا');const status=statusNames[a.status]||a.status||'غير معروف';
  const people=(data.relationships||[]).filter(r=>['author','artist'].includes(r.type)).map(r=>{const n=r.attributes?.name;return n?esc(n)+' ('+(r.type==='author'?'المؤلف':'الرسام')+')':''}).filter(Boolean);
  facts=[origin,status,a.year?'سنة '+a.year:'',a.contentRating?'التصنيف العمري: '+a.contentRating:''].filter(Boolean);
  const altTitles=Object.entries(titles).filter(([k,v])=>v&&v!==heading).slice(0,8).map(([k,v])=>'<span>'+esc(v)+' · '+esc(k)+'</span>').join('');
  app.innerHTML=css+'<div class="crumb"><a href="index.html">الرئيسية</a> / <a href="category.html?type=manhwa">المانهوا</a> / '+esc(heading)+'</div><div class="external-detail"><section class="external-hero"><img class="external-poster" src="'+esc(poster||'assets/images/placeholder.webp')+'" alt="'+esc(heading)+'"><div><div class="eyebrow">LOANIME / MANHWA PROFILE</div><div class="external-original">'+esc(origin)+'</div><h1>'+esc(heading)+'</h1><div class="external-tags">'+genres.map(g=>'<span>'+esc(g)+'</span>').join('')+'</div><p>'+esc(desc)+'</p><div class="external-facts">'+facts.map(f=>'<span>'+esc(f)+'</span>').join('')+'</div><a class="btn" href="category.html?type=manhwa">العودة إلى المانهوا</a></div></section><section class="external-section"><h2>عن العمل</h2><p>'+esc(desc)+'</p><h3>المؤلفون والرسامون</h3><p>'+(people.length?people.join(' · '):'لا تتوفر أسماء المؤلف أو الرسام حالياً.')+'</p></section><section class="external-section"><h2>عناوين أخرى</h2><div class="external-tags">'+(altTitles||'<span>لا توجد عناوين بديلة</span>')+'</div></section><p class="external-muted">البيانات الوصفية مقدمة من MangaDex. قد تختلف ترجمة العناوين والملخصات حسب توفرها في المصدر.</p></div>';
 }
 document.title=heading+' | LOANIME';
 }catch(e){console.error('LOANIME external details',e);fail(e.message||'حدث خطأ غير متوقع')}}
load();
})();