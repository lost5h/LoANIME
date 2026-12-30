(()=>{'use strict';
const rawPath=location.pathname.split('/').filter(Boolean).pop()||'index.html';
const normalizePath=value=>String(value||'').toLowerCase().replace('.html','').replace('.htm','');
const path=normalizePath(rawPath);
const links=[['index.html','⌂','الرئيسية','eren'],['category.html','▦','استكشاف الأعمال','armin'],['anime-news.html','▤','أخبار الأنمي','hange'],['watchlist.html','♡','مكتبتي','mikasa'],['progress.html','◷','رحلتي','levi'],['calendar.html','▦','تقويم الإصدارات','sasha'],['account.html','◎','حسابي','erwin']];
const aliases={'home':'index','discover':'category','anime-news':'anime-news','news':'anime-news','library':'watchlist','my-library':'watchlist','mylist':'watchlist','my-progress':'progress','profile':'account','my-account':'account'};
const normalizedPath=aliases[path]||path;
const activeLink=links.find(([href])=>normalizePath(href)===normalizedPath)||null;
const active=activeLink?activeLink[0]:'';
const sidebar=document.createElement('aside');sidebar.className='neo-sidebar';sidebar.innerHTML='<a class="neo-brand" href="index.html"><span class="neo-mark">L</span><span>LOANIME<small>فيلق الاستطلاع • أرشيف العوالم</small></span></a><div class="neo-nav-label">قيادة الاستكشاف</div><nav>'+links.map(([href,icon,label,character],index)=>'<a class="'+(active===href?'active ':'')+'neo-nav-link neo-nav-art-'+(index+1)+'" data-character="'+character+'" href="'+href+'"'+(active===href?' aria-current="page"':'')+'><span class="neo-nav-art" aria-hidden="true"></span><span>'+label+'</span><span class="sc-nav-mascot" aria-hidden="true"><svg viewBox="0 0 100 150" focusable="false"><use href="/assets/img/sidebar-chibis.svg#'+character+'"></use></svg></span></a>').join('')+'</nav><div class="neo-side-seal"><img src="/assets/img/loanime-survey-emblem.svg" alt=""><span>BEYOND THE WALLS</span><small>استكشف عالماً جديداً</small></div><div class="neo-side-bottom"><span class="neo-live"></span> استكشف ما وراء الجدران <small>© LOANIME 2026</small></div>';
const main=document.querySelector('main');if(!main)return;

document.body.classList.add('neo-app');
document.body.classList.add(normalizedPath+'-page');
const aotTheme=document.createElement('link');aotTheme.rel='stylesheet';aotTheme.href='/assets/css/aot-total-redesign.css?v=1';document.head.append(aotTheme);
const unifiedTheme=document.createElement('link');unifiedTheme.rel='stylesheet';unifiedTheme.href='/assets/css/survey-corps-unified.css?v=3';document.head.append(unifiedTheme);
const mascotTheme=document.createElement('link');mascotTheme.rel='stylesheet';mascotTheme.href='/assets/css/sidebar-mascots.css?v=1';document.head.append(mascotTheme);
document.body.prepend(sidebar);
const mobileNav=document.createElement('nav');mobileNav.className='neo-mobile-nav';mobileNav.setAttribute('aria-label','التنقل الرئيسي');
mobileNav.innerHTML=links.map(([href,icon,label,character])=>'<a href="'+href+'" class="'+(active===href?'active':'')+'" data-character="'+character+'" '+(active===href?'aria-current="page"':'')+'><span aria-hidden="true">'+icon+'</span><small>'+label+'</small><span class="sc-nav-mascot" aria-hidden="true"><svg viewBox="0 0 100 150" focusable="false"><use href="/assets/img/sidebar-chibis.svg#'+character+'"></use></svg></span></a>').join('');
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
const journeyScript=document.createElement('script');journeyScript.src='/assets/js/journey-hub.js?v=5';journeyScript.defer=true;document.body.append(journeyScript);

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