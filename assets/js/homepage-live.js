(()=> {
'use strict';
const $ = (s) => document.querySelector(s);
const esc = (v) => String(v ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const API = '/api/anilist';
let slideIndex = 0, slideTimer = null, slideCount = 0;

function currentSeason() {
 const m = new Date().getMonth() + 1, year = new Date().getFullYear();
 const season = m <= 3 ? 'WINTER' : m <= 6 ? 'SPRING' : m <= 9 ? 'SUMMER' : 'FALL';
 const names = {WINTER:'الشتاء',SPRING:'الربيع',SUMMER:'الصيف',FALL:'الخريف'};
 return {season,year,label:names[season]+' '+year};
}
async function ani(query, variables = {}) {
 const response=await fetch(API,{method:'POST',headers:{'Content-Type':'application/json','Accept':'application/json'},body:JSON.stringify({query,variables})});
 const data=await response.json().catch(()=>({}));
 if(!response.ok)throw new Error(data.errors?.[0]?.message||'AniList HTTP '+response.status);
 if(data.errors?.length)throw new Error(data.errors[0].message);
 if(data.data)return data.data;
 throw new Error('AniList returned an empty response');
}
async function getAnime(sort, count, season) {
 const seasonFilter = season ? ',season:$season,seasonYear:$year' : '';
 const variableDefs = season ? '($season:MediaSeason,$year:Int)' : '';
 const query = 'query'+variableDefs+'{Page(page:1,perPage:'+count+'){media(type:ANIME,isAdult:false,sort:'+sort+seasonFilter+'){id title{romaji english native} coverImage{extraLarge large} bannerImage averageScore popularity seasonYear format episodes}}}';
 const vars = season ? {season:season.season,year:season.year} : {};
 return (await ani(query,vars)).Page.media || [];
}
async function getUpcomingAnime() {
 const query = 'query{Page(page:1,perPage:18){media(type:ANIME,isAdult:false,status:NOT_YET_RELEASED,sort:START_DATE){id title{romaji english native} coverImage{extraLarge large} bannerImage averageScore popularity seasonYear format episodes}}}';
 return (await ani(query)).Page.media || [];
}
async function getManhwa() {
 const query = 'query($country:CountryCode){Page(page:1,perPage:16){media(type:MANGA,countryOfOrigin:$country,isAdult:false,sort:POPULARITY_DESC){id title{romaji english native} coverImage{extraLarge large} countryOfOrigin averageScore chapters volumes}}}';
 const results = await Promise.all(['KR','CN'].map(country => ani(query,{country})));
 return results.flatMap(x => x.Page.media || []).sort((a,b)=>(b.averageScore||0)-(a.averageScore||0)).slice(0,18);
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
 return card({href:'anime.html?anilist='+item.id,title:item.title?.english||item.title?.romaji||item.title?.native||'أنمي',image:item.coverImage?.extraLarge||item.coverImage?.large,type:'أنمي',rating:item.averageScore?(item.averageScore/10).toFixed(1):'',meta:[item.seasonYear,item.format,item.episodes?item.episodes+' حلقة':''].filter(Boolean).join(' · ')});
}
function manhwaCard(item) {
 return card({href:'work.html?type=manhwa&id='+item.id+'&origin='+item.countryOfOrigin,title:item.title?.english||item.title?.romaji||item.title?.native||'مانهوا',image:item.coverImage?.extraLarge||item.coverImage?.large,type:item.countryOfOrigin==='KR'?'مانهوا كورية':'مانها صينية',rating:item.averageScore?(item.averageScore/10).toFixed(1):'',meta:[item.chapters?item.chapters+' فصل':'',item.volumes?item.volumes+' مجلد':''].filter(Boolean).join(' · ')});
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
  const banner=isAnime?(item.bannerImage||item.coverImage?.extraLarge||item.coverImage?.large||''):(item.backdrop_path?'https://image.tmdb.org/t/p/original'+item.backdrop_path:(item.poster_path?'https://image.tmdb.org/t/p/original'+item.poster_path:''));
  const poster=isAnime?(item.coverImage?.extraLarge||item.coverImage?.large||''):(item.poster_path?'https://image.tmdb.org/t/p/w780'+item.poster_path:'');
  const href=isAnime?'anime.html?anilist='+item.id:'work.html?type=cinema&media='+(isMovie?'movie':'tv')+'&id='+encodeURIComponent(item.id);
  const type=isAnime?'أنمي':isMovie?'فيلم':'مسلسل';
  const description=isAnime?[item.seasonYear,item.format,item.episodes?item.episodes+' حلقة':''].filter(Boolean).join(' · '):(item.overview||'');
  const slide=document.createElement('article');
  slide.className='slide'+(index===0?' active':'')+(banner?' has-banner':'');
  const mediaMarkup=banner?'<img class="slide-art-blur" src="'+esc(banner)+'" alt="" loading="eager">'+(poster?'<img class="slide-poster" src="'+esc(poster)+'" alt="غلاف '+esc(title)+'" loading="eager">':''):'';
  slide.innerHTML=mediaMarkup+'<div class="slide-copy"><span class="eyebrow">✦ '+type+' · LOANIME SPOTLIGHT</span><h1>'+esc(title)+'</h1><p>'+esc(description||'اكتشف تفاصيل هذا العمل وانضم إلى عالمه.')+'</p><div class="actions"><a class="primary" href="'+esc(href)+'">اكتشف العمل ←</a><a class="secondary" href="'+(isAnime?'category.html?type=anime':'category.html?type=cinema')+'">تصفح المزيد</a></div></div>';
  hero.insertBefore(slide,$('#heroControls'));
 });
 slideCount=pool.length;
 if (slideCount) {
  $('#heroControls').hidden=false;
  showSlide();
  clearInterval(slideTimer);
  slideTimer=setInterval(()=>{slideIndex=(slideIndex+1)%slideCount;showSlide();},6500);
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
 await Promise.all([()=>tmdb('movie'),()=>tmdb('tv')].map(run));
 await run(()=>getUpcomingAnime());
 await Promise.all([()=>tmdb('movie','upcoming'),()=>tmdb('tv','upcoming')].map(run));
 await run(()=>getAnime('SCORE_DESC',18));
 await Promise.all([()=>tmdb('all','popular'),()=>tmdb('all','top')].map(run));
 const values=index=>tasks[index].status==='fulfilled'?tasks[index].value:[];
 const trending=values(0),seasonal=values(1),manga=values(2),movies=values(3).filter(x=>x.media_type==='movie'),series=values(4).filter(x=>x.media_type==='tv');
 fill('trendingAnime',trending,animeCard);fill('seasonAnime',seasonal,animeCard);fill('popularManhwa',manga,manhwaCard);
 fill('latestMovies',movies,cinemaCard);fill('popularTV',series,cinemaCard);
 fillUpcoming(values(5),[...values(6),...values(7)]);
 fill('topAnime',values(8),animeCard);fill('popularCinema',values(9),cinemaCard);fill('topCinema',values(10),cinemaCard);
 buildSlides(trending,movies,series);
 const failed=tasks.filter(x=>x.status==='rejected').length;
 $('#homeStatus').textContent=failed?'تم تحميل الأقسام المتاحة؛ بعض المصادر لم تستجب.':'تُحدّث الأعمال تلقائياً من AniList وTMDB.';
})();
})();