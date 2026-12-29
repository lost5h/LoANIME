(()=>{'use strict';
const rawPath=location.pathname.split('/').filter(Boolean).pop()||'index.html';
const normalizePath=value=>String(value||'').toLowerCase().replace('.html','').replace('.htm','');
const path=normalizePath(rawPath);
const links=[['index.html','⌂','الرئيسية'],['category.html','▦','استكشاف الأعمال'],['anime-news.html','▤','أخبار الأنمي'],['watchlist.html','♡','مكتبتي'],['progress.html','◷','رحلتي'],['calendar.html','▦','تقويم الإصدارات'],['account.html','◎','حسابي']];
const aliases={'home':'index','discover':'category','anime-news':'anime-news','news':'anime-news','library':'watchlist','my-library':'watchlist','mylist':'watchlist','my-progress':'progress','profile':'account','my-account':'account'};
const normalizedPath=aliases[path]||path;
const activeLink=links.find(([href])=>normalizePath(href)===normalizedPath)||null;
const active=activeLink?activeLink[0]:'';
const sidebar=document.createElement('aside');sidebar.className='neo-sidebar';sidebar.innerHTML='<a class="neo-brand" href="index.html"><span class="neo-mark">L</span><span>LOANIME<small>فيلق الاستطلاع • أرشيف العوالم</small></span></a><div class="neo-nav-label">قيادة الاستكشاف</div><nav>'+links.map(([href,icon,label],index)=>'<a class="'+(active===href?'active ':'')+'neo-nav-link neo-nav-art-'+(index+1)+'" href="'+href+'"'+(active===href?' aria-current="page"':'')+'><span class="neo-nav-art" aria-hidden="true"></span><span>'+label+'</span></a>').join('')+'</nav><div class="neo-side-seal"><img src="/assets/img/loanime-survey-emblem.svg" alt=""><span>BEYOND THE WALLS</span><small>استكشف عالماً جديداً</small></div><div class="neo-side-bottom"><span class="neo-live"></span> استكشف ما وراء الجدران <small>© LOANIME 2026</small></div>';
const main=document.querySelector('main');if(!main)return;
const top=document.createElement('div');top.className='neo-topbar';top.innerHTML='<button class="neo-menu" aria-label="فتح القائمة">☰</button><div class="neo-crumb">LOANIME <span>/</span> '+(document.querySelector('h1')?.textContent||'BEYOND THE SCREEN')+'</div><div class="neo-top-actions"><div class="neo-account-wrap"><button class="neo-account-trigger" type="button" aria-label="قائمة حسابك" aria-expanded="false"><span class="neo-account-avatar">L</span><span class="neo-account-label">حسابي</span><span class="neo-account-chevron">⌄</span></button><div class="neo-account-menu" hidden><div class="neo-account-summary"><span class="neo-account-avatar neo-account-avatar-large">L</span><span><b class="neo-account-name">حساب LOANIME</b><small class="neo-account-email">سجّل الدخول لمزامنة حسابك</small></span></div><a href="account.html">إدارة الحساب <span>↗</span></a></div></div></div>';
document.body.classList.add('neo-app');
document.body.classList.add(normalizedPath+'-page');
const aotTheme=document.createElement('link');aotTheme.rel='stylesheet';aotTheme.href='/assets/css/aot-total-redesign.css?v=1';document.head.append(aotTheme);
const unifiedTheme=document.createElement('link');unifiedTheme.rel='stylesheet';unifiedTheme.href='/assets/css/survey-corps-unified.css?v=3';document.head.append(unifiedTheme);
document.body.prepend(sidebar);main.prepend(top);
const menu=top.querySelector('.neo-menu');menu.addEventListener('click',()=>sidebar.classList.toggle('open'));document.addEventListener('click',e=>{if(!sidebar.contains(e.target)&&!menu.contains(e.target))sidebar.classList.remove('open')});
const account=top.querySelector('.neo-account-wrap'),trigger=top.querySelector('.neo-account-trigger'),drop=top.querySelector('.neo-account-menu');
trigger.addEventListener('click',e=>{e.stopPropagation();const open=drop.hidden;drop.hidden=!open;trigger.setAttribute('aria-expanded',String(open))});
document.addEventListener('click',e=>{if(!account.contains(e.target)){drop.hidden=true;trigger.setAttribute('aria-expanded','false')}});
const applyProfile=profile=>{if(!profile)return;const name=profile.display_name||'حساب LOANIME',email=profile.email||'';top.querySelectorAll('.neo-account-name').forEach(n=>n.textContent=name);top.querySelector('.neo-account-email').textContent=email||'ملفك الشخصي في LOANIME';if(profile.avatar_url){top.querySelectorAll('.neo-account-avatar').forEach(a=>{a.textContent='';a.style.backgroundImage='url("'+String(profile.avatar_url).replace(/["\\\\]/g,'')+'")';a.classList.add('has-image')})}else{const initial=[...name][0]||'L';top.querySelectorAll('.neo-account-avatar').forEach(a=>a.textContent=initial)}};
const loadProfile=async()=>{try{if(!window.LOANIME_SUPABASE_CONFIG)await new Promise(resolve=>{const script=document.createElement('script');script.src='/assets/js/supabase-config.js';script.onload=resolve;script.onerror=resolve;document.head.append(script)});if(!window.LOANIME_CLOUD)await import('./cloud-library.js');const cloud=window.LOANIME_CLOUD;await cloud.ready;const profile=await cloud.getProfile();if(profile)applyProfile(profile);else{const signed=await cloud.isSignedIn();if(!signed){top.querySelector('.neo-account-name').textContent='مرحباً بك';top.querySelector('.neo-account-email').textContent='سجّل الدخول إلى حسابك'}}}catch(error){console.debug('Account menu profile is unavailable:',error)}};
loadProfile();
document.querySelectorAll('main .hero,main .intro').forEach(el=>el.classList.add('neo-page-hero'));
/* Cinematic opening artwork for each destination page (not sidebar thumbnails). */
if(normalizedPath!=='index'){
 const mainContent=document.querySelector('main');
 const pageTitle=(mainContent?.querySelector('h1')?.textContent||activeLink?.[2]||'استكشف عوالم LOANIME').trim();
 const pageCopy={
  category:['بوابة الاستكشاف','اكتشف عوالم جديدة وابحث عن عملك القادم.'],
  'anime-news':['غرفة الأخبار','آخر المستجدات والتقارير من عوالم الأنمي.'],
  watchlist:['أرشيفك الخاص','كل الأعمال التي اخترتها محفوظة في مكان واحد.'],
  progress:['سجل الرحلة','تابع رحلتك وما أنجزته من مشاهدة وقراءة.'],
  calendar:['جدول الإصدارات','مواعيد المواسم والحلقات والأعمال القادمة.'],
  account:['ملف المستكشف','هويتك ورحلتك داخل أرشيف LOANIME.'],
  anime:['ملفات الأنمي','ادخل إلى تفاصيل الأعمال ومواسمها وحلقاتها.'],
  'cinema-watch':['قاعة العرض','الأفلام والمسلسلات في تجربة سينمائية واحدة.']
 };
 const copy=pageCopy[normalizedPath]||['أرشيف فيلق الاستطلاع','استكشف المزيد من العوالم والقصص.'];
 const existingHero=mainContent?.querySelector('.neo-page-hero');
 const candidates=[...mainContent.querySelectorAll('img')].filter(img=>{
  const src=img.currentSrc||img.src||'';
  const box=img.getBoundingClientRect();
  return src&&!/logo|avatar|emblem|icon|placeholder/i.test(src)&&box.width>=110&&box.height>=100;
 });
 const image=candidates[0];
 const hero=document.createElement('section');
 hero.className='sc-cinematic-opening';
 hero.setAttribute('aria-label',pageTitle);
 if(image){hero.style.setProperty('--sc-opening-image','url("'+image.src.replace(/["\\]/g,'')+'")');}
 else{hero.classList.add('sc-opening-no-image');}
 hero.innerHTML='<div class="sc-opening-shade"></div><div class="sc-opening-copy"><span class="sc-opening-kicker">SURVEY CORPS / FIELD ARCHIVE</span><h1></h1><p></p></div><span class="sc-opening-index">LOANIME • FIELD OPERATIONS</span>';
 hero.querySelector('h1').textContent=pageTitle;
 hero.querySelector('p').textContent=copy[1];
 if(existingHero){existingHero.before(hero);}else if(mainContent){mainContent.insertBefore(hero,mainContent.querySelector(':scope > :not(.neo-topbar)')||null);}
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