const CACHE='loanime-platform-v65';
const CORE=['/','/index.html','/category.html','/work.html','/watchlist.html','/discover.html','/trending.html','/account.html','/admin.html','/progress.html','/member.html','/data.js','/assets/css/enhancements.css','/assets/css/neon-anime.css','/assets/css/neon-layout.css','/assets/js/neon-shell.js','/assets/js/experience.js','/assets/js/enhancements.js','/assets/js/account.js','/assets/js/supabase-config.js','/assets/js/cloud-library.js','/assets/js/platform-ui.js','/assets/js/catalog-sync.js','/assets/js/anipm-integration.js','/assets/js/anime-live-catalog.js','/assets/js/source-catalogs.js','/assets/js/explore-hub.js','/assets/js/discovery-source-catalogs.js','/assets/js/external-work-details.js','/assets/js/anilist-manhwa-details.js','/assets/js/anime-news.js','/anime.html','/anime-news.html','/manifest.webmanifest'];
self.addEventListener('install',event=>event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(CORE)).then(()=>self.skipWaiting())));
self.addEventListener('activate',event=>event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(key=>key!==CACHE).map(key=>caches.delete(key)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',event=>{
 const req=event.request;
 if(req.method!=='GET'||new URL(req.url).origin!==location.origin)return;
 const url=new URL(req.url);
 if(req.mode==='navigate'){
  event.respondWith(fetch(req).catch(()=>caches.match(url.pathname+url.search).then(hit=>hit||caches.match('/index.html'))));
  return;
 }
 event.respondWith(caches.match(req).then(cached=>cached||fetch(req).then(response=>{
  if(response.ok&&!response.redirected&&response.type==='basic'){
   const copy=response.clone();
   caches.open(CACHE).then(cache=>cache.put(req,copy));
  }
  return response;
 })));
});
