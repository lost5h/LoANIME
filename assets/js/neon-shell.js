(()=>{'use strict';
const rawPath=location.pathname.split('/').filter(Boolean).pop()||'index.html';
const normalizePath=value=>String(value||'').toLowerCase().replace('.html','').replace('.htm','');
const path=normalizePath(rawPath);
const links=[['index.html','⌂','الرئيسية','eren'],['category.html','▦','استكشاف الأعمال','armin'],['anime-news.html','▤','أخبار الأنمي','hange'],['watchlist.html','♡','مكتبتي','mikasa'],['progress.html','◷','رحلتي','levi'],['calendar.html','▦','تقويم الإصدارات','sasha'],['account.html','◎','حسابي','mikasa']];
const aliases={'home':'index','discover':'category','anime-news':'anime-news','news':'anime-news','library':'watchlist','my-library':'watchlist','mylist':'watchlist','my-progress':'progress','profile':'account','my-account':'account'};
const normalizedPath=aliases[path]||path;
const activeLink=links.find(([href])=>normalizePath(href)===normalizedPath)||null;
const active=activeLink?activeLink[0]:'';
const sidebar=document.createElement('aside');sidebar.className='neo-sidebar';sidebar.innerHTML='<a class="neo-brand" href="index.html"><span class="neo-mark">L</span><span>LOANIME<small>فيلق الاستطلاع • أرشيف العوالم</small></span></a><div class="neo-nav-label">قيادة الاستكشاف</div><nav>'+links.map(([href,icon,label,character],index)=>'<a class="'+(active===href?'active ':'')+'neo-nav-link neo-nav-art-'+(index+1)+'" data-character="'+character+'" href="'+href+'"'+(active===href?' aria-current="page"':'')+'><span class="neo-nav-art" aria-hidden="true"></span><span>'+label+'</span><span class="sc-nav-mascot" aria-hidden="true"><img src="/assets/img/chibi/'+character+'.webp" alt="" loading="eager"></span></a>').join('')+'</nav><div class="neo-side-seal"><img src="/assets/img/loanime-survey-emblem.svg" alt=""><span>BEYOND THE WALLS</span><small>استكشف عالماً جديداً</small></div><div class="neo-side-bottom"><span class="neo-live"></span> استكشف ما وراء الجدران <small>© LOANIME 2026</small></div>';
const main=document.querySelector('main');if(!main)return;

document.body.classList.add('neo-app');
const mascotSprite=document.createElement('svg');mascotSprite.setAttribute('aria-hidden','true');mascotSprite.setAttribute('width','0');mascotSprite.setAttribute('height','0');mascotSprite.style.cssText='position:absolute;width:0;height:0;overflow:hidden;pointer-events:none';mascotSprite.innerHTML="\n<defs>\n <linearGradient id=\"coat\" x2=\"0\" y2=\"1\"><stop stop-color=\"#9b754e\"/><stop offset=\"1\" stop-color=\"#4c392d\"/></linearGradient>\n <linearGradient id=\"skin\" x2=\"0\" y2=\"1\"><stop stop-color=\"#ffe0bd\"/><stop offset=\"1\" stop-color=\"#d99c78\"/></linearGradient>\n</defs>\n<symbol id=\"eren\" viewBox=\"0 0 100 150\"><path d=\"M12 145Q14 108 34 104L66 104Q88 111 90 145Z\" fill=\"url(#coat)\" stroke=\"#241c1b\" stroke-width=\"4\"/><path d=\"M24 124L37 110 43 126 57 126 64 110 78 125\" fill=\"none\" stroke=\"#d7dce0\" stroke-width=\"4\"/><ellipse cx=\"50\" cy=\"70\" rx=\"34\" ry=\"39\" fill=\"url(#skin)\"/><path d=\"M15 65Q8 20 48 17Q87 13 87 61L78 48 70 30 59 44 50 27 39 45 29 37Z\" fill=\"#493126\" stroke=\"#20191a\" stroke-width=\"5\"/><path d=\"M29 70l14 2m14 0 14-2\" stroke=\"#1d2929\" stroke-width=\"5\"/><ellipse cx=\"37\" cy=\"77\" rx=\"5\" ry=\"7\" fill=\"#5b9a8c\"/><ellipse cx=\"63\" cy=\"77\" rx=\"5\" ry=\"7\" fill=\"#5b9a8c\"/><path d=\"M43 94q7 8 14 0\" fill=\"none\" stroke=\"#713d38\" stroke-width=\"3\"/><path d=\"M10 130q-8 12 7 15h23l-2-13m52-2q8 12-7 15H60l2-13\" fill=\"url(#skin)\" stroke=\"#251b19\" stroke-width=\"3\"/></symbol>\n<symbol id=\"armin\" viewBox=\"0 0 100 150\"><path d=\"M12 145Q14 108 34 104L66 104Q88 111 90 145Z\" fill=\"url(#coat)\" stroke=\"#241c1b\" stroke-width=\"4\"/><path d=\"M24 124L37 110 43 126 57 126 64 110 78 125\" fill=\"none\" stroke=\"#d7dce0\" stroke-width=\"4\"/><ellipse cx=\"50\" cy=\"70\" rx=\"34\" ry=\"39\" fill=\"url(#skin)\"/><path d=\"M15 61Q13 25 46 18Q82 16 85 59L72 43 62 32 51 43 39 30 28 47Z\" fill=\"#d7b76a\" stroke=\"#6d542b\" stroke-width=\"4\"/><ellipse cx=\"37\" cy=\"76\" rx=\"6\" ry=\"8\" fill=\"#4f9fbd\"/><ellipse cx=\"63\" cy=\"76\" rx=\"6\" ry=\"8\" fill=\"#4f9fbd\"/><path d=\"M43 94q7 7 14 0\" fill=\"none\" stroke=\"#713d38\" stroke-width=\"3\"/><path d=\"M10 130q-8 12 7 15h23l-2-13m52-2q8 12-7 15H60l2-13\" fill=\"url(#skin)\" stroke=\"#251b19\" stroke-width=\"3\"/></symbol>\n<symbol id=\"hange\" viewBox=\"0 0 100 150\"><path d=\"M12 145Q14 108 34 104L66 104Q88 111 90 145Z\" fill=\"url(#coat)\" stroke=\"#241c1b\" stroke-width=\"4\"/><ellipse cx=\"50\" cy=\"70\" rx=\"34\" ry=\"39\" fill=\"url(#skin)\"/><path d=\"M15 63Q9 20 47 17Q88 15 86 64L75 44 67 29 55 41 44 26 30 46Z\" fill=\"#75442d\" stroke=\"#39251e\" stroke-width=\"4\"/><circle cx=\"37\" cy=\"76\" r=\"12\" fill=\"none\" stroke=\"#5e4638\" stroke-width=\"3\"/><circle cx=\"63\" cy=\"76\" r=\"12\" fill=\"none\" stroke=\"#5e4638\" stroke-width=\"3\"/><path d=\"M49 75h2M42 96q8 10 16 0\" fill=\"none\" stroke=\"#713d38\" stroke-width=\"3\"/><path d=\"M10 130q-8 12 7 15h23l-2-13m52-2q8 12-7 15H60l2-13\" fill=\"url(#skin)\" stroke=\"#251b19\" stroke-width=\"3\"/></symbol>\n<symbol id=\"mikasa\" viewBox=\"0 0 100 150\"><path d=\"M12 145Q14 108 34 104L66 104Q88 111 90 145Z\" fill=\"url(#coat)\" stroke=\"#241c1b\" stroke-width=\"4\"/><path d=\"M25 112Q50 130 75 112L79 136Q50 148 21 136Z\" fill=\"#793b3b\" stroke=\"#3d2225\" stroke-width=\"3\"/><ellipse cx=\"50\" cy=\"70\" rx=\"34\" ry=\"39\" fill=\"url(#skin)\"/><path d=\"M15 64Q11 20 48 18Q85 19 85 64L76 48 68 34 57 45 45 30 30 48Z\" fill=\"#242329\" stroke=\"#111216\" stroke-width=\"5\"/><ellipse cx=\"37\" cy=\"77\" rx=\"5\" ry=\"7\" fill=\"#526d7b\"/><ellipse cx=\"63\" cy=\"77\" rx=\"5\" ry=\"7\" fill=\"#526d7b\"/><path d=\"M44 96h12\" stroke=\"#713d38\" stroke-width=\"3\"/><path d=\"M10 130q-8 12 7 15h23l-2-13m52-2q8 12-7 15H60l2-13\" fill=\"url(#skin)\" stroke=\"#251b19\" stroke-width=\"3\"/></symbol>\n<symbol id=\"levi\" viewBox=\"0 0 100 150\"><path d=\"M12 145Q14 108 34 104L66 104Q88 111 90 145Z\" fill=\"url(#coat)\" stroke=\"#241c1b\" stroke-width=\"4\"/><ellipse cx=\"50\" cy=\"70\" rx=\"34\" ry=\"39\" fill=\"url(#skin)\"/><path d=\"M15 60Q17 25 48 20Q80 19 85 61L74 48 64 35 54 45 43 33 30 48Z\" fill=\"#29272a\" stroke=\"#16171a\" stroke-width=\"5\"/><path d=\"M25 71h18m14 0h18\" stroke=\"#201d20\" stroke-width=\"4\"/><ellipse cx=\"37\" cy=\"78\" rx=\"4\" ry=\"6\" fill=\"#566b7c\"/><ellipse cx=\"63\" cy=\"78\" rx=\"4\" ry=\"6\" fill=\"#566b7c\"/><path d=\"M44 96h12\" stroke=\"#713d38\" stroke-width=\"3\"/><path d=\"M10 130q-8 12 7 15h23l-2-13m52-2q8 12-7 15H60l2-13\" fill=\"url(#skin)\" stroke=\"#251b19\" stroke-width=\"3\"/></symbol>\n<symbol id=\"sasha\" viewBox=\"0 0 100 150\"><path d=\"M12 145Q14 108 34 104L66 104Q88 111 90 145Z\" fill=\"url(#coat)\" stroke=\"#241c1b\" stroke-width=\"4\"/><ellipse cx=\"50\" cy=\"70\" rx=\"34\" ry=\"39\" fill=\"url(#skin)\"/><path d=\"M15 63Q11 22 47 18Q84 17 86 61L74 46 65 31 53 43 41 29 29 46Z\" fill=\"#82472e\" stroke=\"#48291f\" stroke-width=\"4\"/><ellipse cx=\"37\" cy=\"77\" rx=\"5\" ry=\"7\" fill=\"#96633e\"/><ellipse cx=\"63\" cy=\"77\" rx=\"5\" ry=\"7\" fill=\"#96633e\"/><path d=\"M40 94q10 13 20 0\" fill=\"none\" stroke=\"#713d38\" stroke-width=\"4\"/><path d=\"M10 130q-8 12 7 15h23l-2-13m52-2q8 12-7 15H60l2-13\" fill=\"url(#skin)\" stroke=\"#251b19\" stroke-width=\"3\"/></symbol>\n<symbol id=\"erwin\" viewBox=\"0 0 100 150\"><path d=\"M12 145Q14 108 34 104L66 104Q88 111 90 145Z\" fill=\"url(#coat)\" stroke=\"#241c1b\" stroke-width=\"4\"/><ellipse cx=\"50\" cy=\"70\" rx=\"34\" ry=\"39\" fill=\"url(#skin)\"/><path d=\"M15 58Q16 24 49 18Q84 17 86 59L74 45 62 33 49 42 37 32 26 47Z\" fill=\"#c4a76d\" stroke=\"#6f5b3b\" stroke-width=\"4\"/><path d=\"M28 70l16 2m12 0 16-2\" stroke=\"#5c4938\" stroke-width=\"4\"/><ellipse cx=\"37\" cy=\"78\" rx=\"5\" ry=\"6\" fill=\"#628aa0\"/><ellipse cx=\"63\" cy=\"78\" rx=\"5\" ry=\"6\" fill=\"#628aa0\"/><path d=\"M43 96h14\" stroke=\"#713d38\" stroke-width=\"3\"/><path d=\"M10 130q-8 12 7 15h23l-2-13m52-2q8 12-7 15H60l2-13\" fill=\"url(#skin)\" stroke=\"#251b19\" stroke-width=\"3\"/></symbol>\n";document.body.prepend(mascotSprite);
document.body.classList.add(normalizedPath+'-page');
const aotTheme=document.createElement('link');aotTheme.rel='stylesheet';aotTheme.href='/assets/css/aot-total-redesign.css?v=1';document.head.append(aotTheme);
const unifiedTheme=document.createElement('link');unifiedTheme.rel='stylesheet';unifiedTheme.href='/assets/css/survey-corps-unified.css?v=3';document.head.append(unifiedTheme);
const mascotTheme=document.createElement('link');mascotTheme.rel='stylesheet';mascotTheme.href='/assets/css/sidebar-mascots.css?v=1';document.head.append(mascotTheme);

document.body.prepend(sidebar);
const mobileNav=document.createElement('nav');mobileNav.className='neo-mobile-nav';mobileNav.setAttribute('aria-label','التنقل الرئيسي');
mobileNav.innerHTML=links.map(([href,icon,label,character])=>'<a href="'+href+'" class="'+(active===href?'active':'')+'" data-character="'+character+'" '+(active===href?'aria-current="page"':'')+'><span aria-hidden="true">'+icon+'</span><small>'+label+'</small><span class="sc-nav-mascot" aria-hidden="true"><img src="/assets/img/chibi/'+character+'.webp" alt="" loading="eager"></span></a>').join('');
document.body.append(mobileNav);


document.querySelectorAll('main .hero,main .intro').forEach(el=>el.classList.add('neo-page-hero'));
/* Fixed Attack on Titan artwork per destination. Never borrow images from page content. */
if(normalizedPath!=='index'){
 const mainContent=document.querySelector('main');
 const pageHero=mainContent?.querySelector('.library-hero,.release-hero,.intro,.hero,.progress-hero,.news-hero,.page-hero');
 const aotArt={
  category:'/assets/img/aot-covers/01-explore.webp',
  'anime-news':'/assets/img/aot-covers/02-news.webp',
  account:'/assets/img/aot-covers/03-account.webp',
  watchlist:'/assets/img/aot-covers/04-library.webp',
  journey:'/assets/img/aot-covers/05-journey.webp',
  progress:'/assets/img/aot-covers/05-journey.webp'
 };
 const heroHeading=(pageHero?.querySelector('h1')?.textContent||'').trim();
 const selectedArtwork=/رحلت[يك]/.test(heroHeading)?aotArt.journey:(/تقدم|التقدم/.test(heroHeading)?aotArt.progress:(aotArt[normalizedPath]||aotArt.category));
 if(pageHero){
  pageHero.classList.add('sc-cinematic-page-hero');
  const artwork=selectedArtwork;
  pageHero.style.setProperty('--sc-opening-image','url("'+artwork+'")');
  pageHero.classList.add('sc-has-opening-image');
  if(!pageHero.querySelector('.sc-opening-index')){
   const index=document.createElement('span');index.className='sc-opening-index';index.textContent='ATTACK ON TITAN • SURVEY CORPS';pageHero.append(index);
  }
 }
}
document.querySelectorAll('main .grid,main .articles,main .character-grid').forEach(el=>el.classList.add('neo-content-grid'));
document.querySelectorAll('main .card,main .item,main .story,main .character').forEach(el=>el.classList.add('neo-content-card'));
document.querySelectorAll('main .section-head').forEach(el=>el.classList.add('neo-section-head'));
const footer=document.querySelector('footer');if(footer)footer.classList.add('neo-footer');
const journeyStyle=document.createElement('link');journeyStyle.rel='stylesheet';journeyStyle.href='/assets/css/journey-hub.css?v=5';document.head.append(journeyStyle);
const fitStyle=document.createElement('link');fitStyle.rel='stylesheet';fitStyle.href='/assets/css/survey-corps-fit.css?v=1';document.head.append(fitStyle);
const viewportStyle=document.createElement('link');viewportStyle.rel='stylesheet';viewportStyle.href='/assets/css/survey-corps-viewport.css?v=1';document.head.append(viewportStyle);
const completeStyle=document.createElement('link');completeStyle.rel='stylesheet';completeStyle.href='/assets/css/survey-corps-complete.css?v=1';document.head.append(completeStyle);
const artworkStyle=document.createElement('link');artworkStyle.rel='stylesheet';artworkStyle.href='/assets/css/survey-corps-artwork.css?v=1';document.head.append(artworkStyle);
const cinematicHeroStyle=document.createElement('link');cinematicHeroStyle.rel='stylesheet';cinematicHeroStyle.href='/assets/css/survey-corps-cinematic-heroes.css?v=1';document.head.append(cinematicHeroStyle);
const mobileUxStyle=document.createElement('link');mobileUxStyle.rel='stylesheet';mobileUxStyle.href='/assets/css/survey-corps-mobile-ux.css?v=1';document.head.append(mobileUxStyle);
const notificationStyle=document.createElement('link');notificationStyle.rel='stylesheet';notificationStyle.href='/assets/css/notifications-center.css?v=2';document.head.append(notificationStyle);
const scrollRecoveryStyle=document.createElement('link');scrollRecoveryStyle.rel='stylesheet';scrollRecoveryStyle.href='/assets/css/scroll-recovery.css?v=1';document.head.append(scrollRecoveryStyle);
if(normalizedPath==='index'){const notificationScript=document.createElement('script');notificationScript.type='module';notificationScript.src='/assets/js/notifications-center.js?v=5';document.body.append(notificationScript);}
const journeyScript=document.createElement('script');journeyScript.src='/assets/js/journey-hub.js?v=6';journeyScript.defer=true;document.body.append(journeyScript);

const authGate=document.createElement('script');authGate.src='/assets/js/auth-gate.js?v=2';authGate.defer=true;document.body.append(authGate);
const readingTrack=document.createElement('div');readingTrack.className='neo-reading-track';readingTrack.setAttribute('aria-hidden','true');document.body.append(readingTrack);
const backTop=document.createElement('button');backTop.type='button';backTop.className='neo-back-top';backTop.setAttribute('aria-label','العودة إلى أعلى الصفحة');backTop.title='العودة إلى الأعلى';backTop.innerHTML='<span>↑</span>';document.body.append(backTop);
const updateReadingTrack=()=>{const root=document.documentElement,max=root.scrollHeight-root.clientHeight,progress=max>0?Math.min(100,Math.max(0,root.scrollTop/max*100)):0;readingTrack.style.setProperty('--reading-progress',progress+'%');backTop.classList.toggle('visible',root.scrollTop>420)};
window.addEventListener('scroll',updateReadingTrack,{passive:true});window.addEventListener('resize',updateReadingTrack);updateReadingTrack();
backTop.addEventListener('click',()=>window.scrollTo({top:0,behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'}));
document.querySelectorAll('main .section-head,main .member-section-head,main .account-section-heading,main .progress-panel-head,main .episode-heading').forEach((head,index)=>{
 head.dataset.scChapter=String(index+1).padStart(2,'0');head.classList.add('sc-decorated-heading');
 if(!head.querySelector('.sc-section-art')){
  const label=(head.textContent||'').toLowerCase();
  let art=label.match(/حلقة|حلقات|مشاهدة|مواسم|watch|episode|season/)?5:label.match(/خبر|أخبار|مقال|news|article/)?3:label.match(/تقويم|موعد|إصدار|calendar|release/)?6:label.match(/مكتبة|قائمة|محفوظ|library|collection/)?4:label.match(/تقدم|رحلة|إحصاء|progress|journey/)?5:label.match(/حساب|ملف|عضو|account|profile|member/)?7:label.match(/استكشاف|بحث|تصنيف|discover|explore/)?2:1;
  const artNode=document.createElement('span');artNode.className='sc-section-art sc-art-'+art;artNode.setAttribute('aria-hidden','true');head.prepend(artNode);
 }
});
})();