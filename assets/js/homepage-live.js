(()=> {
'use strict';
const $ = (s) => document.querySelector(s);
const esc = (v) => String(v ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let slideIndex = 0, slideTimer = null, slideCount = 0;

function currentSeason() {
 const m = new Date().getMonth() + 1, year = new Date().getFullYear();
 const season = m <= 3 ? 'WINTER' : m <= 6 ? 'SPRING' : m <= 9 ? 'SUMMER' : 'FALL';
 const names = {WINTER:'الشتاء',SPRING:'الربيع',SUMMER:'الصيف',FALL:'الخريف'};
 return {season,year,label:names[season]+' '+year};
}
async function getJson(url){
 const response=await fetch(url);const data=await response.json().catch(()=>({}));
 if(!response.ok)throw new Error(data.message||data.error||('HTTP '+response.status));
 return data;
}
async function getAnime(sort,count,season){
 const mode=season?'seasonal':sort==='TRENDING_DESC'?'trending':sort==='SCORE_DESC'?'score':'popular';
 const u=new URL('/api/kitsu',location.origin);u.searchParams.set('mode','collection');u.searchParams.set('type','anime');u.searchParams.set('sort',mode);u.searchParams.set('limit',String(Math.min(20,count)));
 if(season){u.searchParams.set('season',season.season.toLowerCase());u.searchParams.set('year',String(season.year))}
 return (await getJson(u)).data||[];
}
async function getUpcomingAnime(){
 const u=new URL('/api/kitsu',location.origin);u.searchParams.set('mode','collection');u.searchParams.set('type','anime');u.searchParams.set('sort','upcoming');u.searchParams.set('limit','18');
 return (await getJson(u)).data||[];
}
async function getCurrentlyAiringAnime(){
 const query='query{Page(page:1,perPage:24){media(type:ANIME,status:RELEASING,sort:POPULARITY_DESC){id title{english romaji native} coverImage{extraLarge large} averageScore episodes format seasonYear nextAiringEpisode{episode airingAt}}}}';
 const response=await fetch('https://graphql.anilist.co',{method:'POST',headers:{'Content-Type':'application/json','Accept':'application/json'},body:JSON.stringify({query})});
 const data=await response.json().catch(()=>({}));
 if(!response.ok||data.errors?.length)throw new Error(data.errors?.[0]?.message||'AniList airing request failed');
 const now=Math.floor(Date.now()/1000);
 return (data.data?.Page?.media||[]).filter(x=>x.nextAiringEpisode?.airingAt>now || (!x.nextAiringEpisode&&x.status==='RELEASING')).slice(0,18);
}
function currentlyAiringCard(item){
 const next=item.nextAiringEpisode;
 const meta=next?'الحلقة '+next.episode+' · '+new Date(next.airingAt*1000).toLocaleDateString('ar-IQ',{day:'numeric',month:'short'}):'مستمر العرض حالياً';
 return card({href:'anime.html?anilist='+item.id,title:item.title?.english||item.title?.romaji||item.title?.native||'أنمي',image:item.coverImage?.extraLarge||item.coverImage?.large||'',type:'يعرض الآن',rating:item.averageScore?(item.averageScore/10).toFixed(1):'',meta});
}
function normalizeManhwa(x){
 const country=String(x.country||x.country_code||x.countryOfOrigin||'').toLowerCase();
 const anilist=x.external_ids?.anilist||x.anilist_id||'';
 const hid=String(x.hid||x.slug||x.id||'');
 const title=x.title||x.titles?.[0]?.title||'مانهوا';
 const rating=Number(x.bayesian_rating||x.rating||0);
 return {id:hid,slug:x.slug||hid,title:{english:title,romaji:x.alt_title||title,native:''},coverImage:{extraLarge:x.cover_url||x.cover?.url||x.thumbnail||(Array.isArray(x.md_covers)&&x.md_covers[0]?.b2key?'https://meo.comick.pictures/'+x.md_covers[0].b2key:''),large:x.cover_url||x.cover?.url||x.thumbnail||(Array.isArray(x.md_covers)&&x.md_covers[0]?.b2key?'https://meo.comick.pictures/'+x.md_covers[0].b2key:'')},countryOfOrigin:country==='kr'?'KR':country==='cn'?'CN':['KR','CN'].includes(country.toUpperCase())?country.toUpperCase():'UNKNOWN',averageScore:rating<=10?rating*10:rating,chapters:x.last_released_number||x.last_chapter||'',volumes:x.volume_count||0,description:x.description||x.desc||'',external_ids:x.external_ids||{},legacyId:anilist?'anilist-'+anilist:''};
}
async function getManhwa(){
 const u=new URL('/api/comick',location.origin);u.searchParams.set('mode','search');u.searchParams.set('limit','30');
 const rows=(await getJson(u)).data||[];
 return rows.map(normalizeManhwa).filter(x=>['KR','CN','UNKNOWN'].includes(x.countryOfOrigin)).slice(0,18);
}
async function tmdb(media, kind = 'latest') {
 const url = new URL('/api/tmdb',location.origin);
 url.searchParams.set('kind',kind); url.searchParams.set('media',media); url.searchParams.set('page','1');
 const response = await fetch(url);
 if (!response.ok) { const data = await response.json().catch(()=>({})); throw new Error(data.message || data.error || 'TMDB HTTP '+response.status); }
 return (await response.json()).results || [];
}
function card(item) {
 return '<a class="card" href="'+esc(item.href)+'"><div class="poster"><img loading="lazy" src="'+esc(item.image||'assets/images/placeholder.webp')+'" alt="'+esc(item.title)+'"><span class="type">'+esc(item.type)+'</span>'+(item.rating?'<span class="rating">★ '+esc(item.rating)+'</span>':'')+'</div><div class="copy"><h3>'+esc(item.title)+'</h3><p>'+esc(item.meta||'')+'</p></div></a>';
}
function animeCard(item) {
 return card({href:'anime.html?kitsu='+item.id,title:item.title?.english||item.title?.romaji||item.title?.native||'أنمي',image:item.coverImage?.extraLarge||item.coverImage?.large,type:'أنمي',rating:item.averageScore?(item.averageScore/10).toFixed(1):'',meta:[item.seasonYear,item.format,item.episodes?item.episodes+' حلقة':''].filter(Boolean).join(' · ')});
}
function manhwaCard(item) {
 return card({href:'work.html?type=manhwa&id=comick-'+encodeURIComponent(item.id)+'&slug='+encodeURIComponent(item.slug||item.id)+'&origin='+item.countryOfOrigin+'&legacy='+encodeURIComponent(item.legacyId||''),title:item.title?.english||item.title?.romaji||item.title?.native||'مانهوا',image:item.coverImage?.extraLarge||item.coverImage?.large,type:item.countryOfOrigin==='KR'?'مانهوا كورية':item.countryOfOrigin==='CN'?'مانها صينية':'مانهوا كورية وصينية',rating:item.averageScore?(item.averageScore/10).toFixed(1):'',meta:[item.chapters?'آخر فصل '+item.chapters:'',item.volumes?item.volumes+' مجلد':''].filter(Boolean).join(' · ')});
}
function cinemaCard(item) {
 const isMovie = item.media_type === 'movie';
 return card({href:'work.html?type=cinema&media='+(isMovie?'movie':'tv')+'&id='+encodeURIComponent(item.id),title:item.title||item.name||'بدون عنوان',image:item.poster_path?'https://image.tmdb.org/t/p/w500'+item.poster_path:'',type:isMovie?'فيلم':'مسلسل',rating:item.vote_average?Number(item.vote_average).toFixed(1):'',meta:(item.release_date||item.first_air_date||'').slice(0,4)});
}
function fill(id, items, render) {
 const target = document.getElementById(id);
 target.innerHTML = items && items.length ? items.map(render).join('') : '<div class="empty">لا توجد أعمال متاحة في هذا القسم حالياً.</div>';
}
function fillUpcoming(animeItems, cinemaItems) {
 const mixed = [...animeItems.map(x=>({year:x.seasonYear||9999,html:animeCard(x)})),...cinemaItems.map(x=>({year:Number((x.release_date||x.first_air_date||'').slice(0,4))||9999,html:cinemaCard(x)}))].sort((a,b)=>a.year-b.year);
 document.getElementById('comingSoon').innerHTML = mixed.length ? mixed.map(x=>x.html).join('') : '<div class="empty">لا توجد إصدارات قادمة معلنة حالياً.</div>';
}
function showSlide() {
 const nodes = $('#homeHero').querySelectorAll('.slide');
 nodes.forEach((node,index)=>node.classList.toggle('active',index===slideIndex));
 $('#heroDots').innerHTML = Array.from({length:slideCount},(_,index)=>'<button class="dot '+(index===slideIndex?'active':'')+'" data-slide="'+index+'" aria-label="الشريحة '+(index+1)+'"></button>').join('');
}
function buildSlides(animeItems,movieItems,tvItems) {
 const pool = [...animeItems.slice(0,3).map(x=>({x,kind:'anime',rank:x.popularity||0})),...movieItems.slice(0,3).map(x=>({x,kind:'movie',rank:x.popularity||0})),...tvItems.slice(0,3).map(x=>({x,kind:'tv',rank:x.popularity||0}))].sort((a,b)=>b.rank-a.rank).slice(0,6);
 const hero = $('#homeHero');
 $('#heroLoading').remove();
 pool.forEach((entry,index)=>{
  const item=entry.x,isAnime=entry.kind==='anime',isMovie=entry.kind==='movie';
  const title=isAnime?(item.title?.english||item.title?.romaji||item.title?.native):(item.title||item.name||'عمل جديد');
  const poster=isAnime?(item.coverImage?.extraLarge||item.coverImage?.large||''):(item.poster_path?'https://image.tmdb.org/t/p/w780'+item.poster_path:'');
  const backdrop=isAnime?(item.bannerImage||poster):(item.backdrop_path?'https://image.tmdb.org/t/p/original'+item.backdrop_path:poster);
  const href=isAnime?'anime.html?kitsu='+item.id:'work.html?type=cinema&media='+(isMovie?'movie':'tv')+'&id='+encodeURIComponent(item.id);
  const type=isAnime?'أنمي':isMovie?'فيلم':'مسلسل';
  const meta=isAnime?[item.seasonYear,item.format,item.episodes?item.episodes+' حلقة':''].filter(Boolean).join(' • '):[(item.release_date||item.first_air_date||'').slice(0,4),item.vote_average?'★ '+Number(item.vote_average).toFixed(1):''].filter(Boolean).join(' • ');
  const description=isAnime?(item.synopsis||item.description||'اكتشف تفاصيل هذا العمل وانضم إلى عالمه.'):(item.overview||'اكتشف تفاصيل هذا العمل وانضم إلى عالمه.');
  const slide=document.createElement('article');
  slide.className='slide aurora-slide'+(index===0?' active':'');
  const visual='<div class="aurora-visual">'+(backdrop?'<img class="aurora-bg" src="'+esc(backdrop)+'" alt="" loading="'+(index===0?'eager':'lazy')+'">':'<div class="aurora-empty-art"></div>')+(poster?'<div class="aurora-poster-frame"><img class="aurora-poster" src="'+esc(poster)+'" alt="غلاف '+esc(title)+'" loading="'+(index===0?'eager':'lazy')+'"></div>':'')+'<div class="aurora-image-glow"></div></div>';
  slide.innerHTML=
   '<div class="aurora-copy-panel">'+
    '<div class="aurora-kicker"><span class="aurora-kicker-dot"></span> LOANIME ORIGINAL <span class="aurora-kicker-sep">/</span> '+esc(type)+'</div>'+
    '<div class="aurora-overline">اكتشف عالماً جديداً</div>'+
    '<h1>'+esc(title)+'</h1>'+
    (meta?'<div class="aurora-meta">'+esc(meta)+'</div>':'')+
    '<p>'+esc(description)+'</p>'+
    '<div class="aurora-actions"><a class="aurora-watch" href="'+esc(href)+'"><span>استكشف العمل</span><b>←</b></a><a class="aurora-browse" href="'+(isAnime?'category.html?type=anime':'category.html?type=cinema')+'">تصفح القسم</a></div>'+
    '<div class="aurora-index"><span>0'+(index+1)+'</span><i></i><small>0'+pool.length+'</small></div>'+
   '</div>'+visual;
  hero.insertBefore(slide,$('#heroControls'));
 });
 slideCount=pool.length;
 if (slideCount) {
  $('#heroControls').hidden=false;
  showSlide();
  clearInterval(slideTimer);
  slideTimer=setInterval(()=>{slideIndex=(slideIndex+1)%slideCount;showSlide();},7000);
 } else {
  $('#heroLoading').textContent='تعذر تحميل العروض حالياً.';
 }
}
$('#homeHero').addEventListener('click',event=>{
 if (!slideCount) return;
 if (event.target.closest('#heroNext')) slideIndex=(slideIndex+1)%slideCount;
 else if (event.target.closest('#heroPrev')) slideIndex=(slideIndex-1+slideCount)%slideCount;
 else if (event.target.closest('[data-slide]')) slideIndex=Number(event.target.closest('[data-slide]').dataset.slide);
 else return;
 showSlide();clearInterval(slideTimer);slideTimer=setInterval(()=>{slideIndex=(slideIndex+1)%slideCount;showSlide();},6500);
});
$('#homeMenu').addEventListener('click',()=>$('#homeNav').classList.toggle('open'));
document.querySelectorAll('nav a').forEach(link=>link.addEventListener('click',()=>$('#homeNav').classList.remove('open')));
const season=currentSeason();
$('#seasonTitle').textContent='أبرز أنميات '+season.label;
$('#seasonBadge').textContent=season.season+' '+season.year;
(async()=>{
 const tasks=[];
 const run=async fn=>{try{tasks.push({status:'fulfilled',value:await fn()})}catch(reason){tasks.push({status:'rejected',reason})}};
 await run(()=>getAnime('TRENDING_DESC',18));
 await run(()=>getAnime('POPULARITY_DESC',18,season));
 await run(()=>getManhwa());
 await run(()=>tmdb('movie'));
 await run(()=>tmdb('tv'));
 await run(()=>getUpcomingAnime());
 await run(()=>tmdb('movie','upcoming'));
 await run(()=>tmdb('tv','upcoming'));
 await run(()=>getAnime('SCORE_DESC',18));
 await run(()=>tmdb('all','popular'));
 await run(()=>tmdb('all','top'));
 const values=index=>tasks[index].status==='fulfilled'?tasks[index].value:[];
 const trending=values(0),seasonal=values(1),manga=values(2),movies=values(3).filter(x=>x.media_type==='movie'),series=values(4).filter(x=>x.media_type==='tv');
 fill('trendingAnime',trending,animeCard);\n try{const airing=await getCurrentlyAiringAnime();fill('currentlyAiringAnime',airing,currentlyAiringCard)}catch(error){console.warn('Currently airing anime unavailable:',error);fill('currentlyAiringAnime',[] ,currentlyAiringCard)}fill('seasonAnime',seasonal,animeCard);fill('popularManhwa',manga,manhwaCard);
 fill('latestMovies',movies,cinemaCard);fill('popularTV',series,cinemaCard);
 fillUpcoming(values(5),[...values(6),...values(7)]);
 fill('topAnime',values(8),animeCard);fill('popularCinema',values(9),cinemaCard);fill('topCinema',values(10),cinemaCard);
 buildSlides(trending,movies,series);
 const failed=tasks.filter(x=>x.status==='rejected').length;
 $('#homeStatus').textContent=failed?'تم تحميل الأقسام المتاحة؛ بعض المصادر لم تستجب.':'تُحدّث الأعمال تلقائياً من Kitsu وComick وTMDB.';
})();
})();