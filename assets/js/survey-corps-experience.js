(()=>{'use strict';
if(!document.body||!document.querySelector('main'))return;
const file=(location.pathname.split('/').pop()||'index.html').toLowerCase();
if(file==='index.html'||file===''||file==='home.html')return;
const pages={
'category.html':['أرشيف الاستكشاف','بوابة العوالم المفتوحة','استكشف ملفات الأنمي والمانهوا والسينما، واختر وجهتك التالية من أرشيف فيلق الاستطلاع.','ARCHIVE / 01'],
'work.html':['ملف العمل','سجلّ المهمة','كل التفاصيل والتقييمات والمعلومات التي تحتاجها قبل أن تبدأ رحلتك مع هذا العمل.','DOSSIER / 02'],
'anime.html':['ملفات الأنمي','وحدة تحليل الأنمي','المواسم والحلقات ومعلومات العمل في ملف واحد منظم.','ANIME / 03'],
'cinema-watch.html':['غرفة العرض','قاعة السينما','اختر ما تريد مشاهدته وتابع تفاصيل العمل من داخل LOANIME.','CINEMA / 04'],
'account.html':['ملف الجندي','هوية المستكشف','مساحتك الشخصية ومكتبتك وإنجازاتك محفوظة في مكان واحد.','PERSONNEL / 05'],
'watchlist.html':['خزانة المهام','قائمة الأعمال المحفوظة','الأعمال التي وضعتها جانباً لتعود إليها في الوقت المناسب.','SAVED / 06'],
'progress.html':['سجل الرحلات','تقدمك في الاستكشاف','تابع ما شاهدته وما أنهيته، وعد إلى آخر نقطة وصلت إليها.','LOGBOOK / 07'],
'calendar.html':['جدول الإصدارات','رصد الإمدادات القادمة','مواعيد الحلقات والأعمال القادمة في تقويم واحد.','SCHEDULE / 08'],
'anime-news.html':['تقارير الجبهة','آخر أخبار الأنمي','أخبار وتحليلات وتحديثات من عالم الأنمي.','INTELLIGENCE / 09'],
'article.html':['وثيقة صحفية','تقرير من الأرشيف','اقرأ التقرير كاملاً ضمن أرشيف LOANIME.','REPORT / 10'],
'collections.html':['غرف التجميع','مجموعاتك الخاصة','رتّب أعمالك في مجموعات أنيقة وارجع إليها متى شئت.','COLLECTIONS / 11'],
'member.html':['ملف المستكشف','سجل العضو','تعرّف على مكتبة العضو وإحصائياته العامة.','MEMBER / 12'],
'discover.html':['مسح المنطقة','اكتشافات جديدة','اعثر على أعمال جديدة تناسب اهتماماتك.','SCOUTING / 13'],
'trending.html':['مؤشر الرواج','ما الذي يتصدر الآن؟','الأعمال الأكثر حضوراً في واجهة الاهتمام.','SIGNALS / 14'],
'admin.html':['غرفة القيادة','إدارة الأرشيف','أدوات إدارة المحتوى ومراجعة نشاط المنصة.','COMMAND / 15']
};
const cfg=pages[file];if(!cfg)return;
const main=document.querySelector('main');const banner=document.createElement('section');banner.className='sc-command-hero';
banner.innerHTML='<div class="sc-command-kicker">'+cfg[3]+' · LOANIME FIELD ARCHIVE</div><h1>'+cfg[0]+'</h1><p>'+cfg[2]+'</p><div class="sc-command-stamp" aria-hidden="true"><b>LOANIME</b><span>SURVEY CORPS</span><i>✦</i></div>';
const top=main.querySelector('.neo-topbar');if(top&&top.nextSibling)main.insertBefore(banner,top.nextSibling);else main.prepend(banner);
const crumb=document.querySelector('.neo-crumb');if(crumb)crumb.innerHTML='LOANIME <span>/</span> '+cfg[1];
document.body.classList.add('neo-app','sc-rebirth');
})();