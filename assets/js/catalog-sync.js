/* LOANIME remote catalog bridge. Static catalog remains the fallback. */
(async()=>{
  try{
    if(!window.LOANIME_CLOUD_READY){
      await import('./cloud-library.js');
      await window.LOANIME_CLOUD.ready;
    }else await window.LOANIME_CLOUD_READY;
    const remote=await window.LOANIME_CLOUD.getCatalog();
    const map=new Map((window.LOANIME_WORKS||[]).map(w=>[w.id,w]));
    remote.forEach(w=>map.set(w.id,{...map.get(w.id),...w}));
    window.LOANIME_WORKS=[...map.values()];
    window.dispatchEvent(new CustomEvent('loanime:catalog-ready',{detail:{count:remote.length}}));
    const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
    const existing=new Set([...document.querySelectorAll('[data-work-id]')].map(x=>x.dataset.workId));
    const grids=['#grid','#results','#featuredWorkGrid'];
    grids.forEach(selector=>{
      const grid=document.querySelector(selector);if(!grid)return;
      remote.filter(w=>!existing.has(w.id)).forEach(w=>{
        const card=document.createElement('a');card.className='card';card.href='work.html?id='+encodeURIComponent(w.id);card.dataset.workId=w.id;
        card.innerHTML='<div class="poster"><img loading="lazy" src="'+esc(w.image)+'" alt="'+esc(w.titleAr)+'"><span class="tag">'+esc(w.typeLabel||w.type)+'</span></div><div class="body"><div class="en">'+esc(w.title)+'</div><h2>'+esc(w.titleAr)+'</h2><div class="genres">'+(w.genre||[]).map(g=>'<span>'+esc(g)+'</span>').join('')+'</div><span class="more">عرض التفاصيل ←</span></div>';
        grid.append(card);existing.add(w.id);
      });
    });
  }catch(error){console.warn('LOANIME remote catalog unavailable; static catalog retained.',error)}
})();
