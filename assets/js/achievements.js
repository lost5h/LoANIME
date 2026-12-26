(()=>{'use strict';
const rules=[
{id:'first-save',icon:'✦',title:'البداية',description:'أضفت أول عمل إلى مكتبتك.',test:x=>x.library>=1},
{id:'collector-10',icon:'▣',title:'جامع الأعمال',description:'وصلت إلى 10 أعمال في مكتبتك.',test:x=>x.library>=10},
{id:'collector-50',icon:'◈',title:'أرشيف ضخم',description:'وصلت إلى 50 عملاً في مكتبتك.',test:x=>x.library>=50},
{id:'first-finish',icon:'★',title:'النهاية الأولى',description:'أكملت أول عمل.',test:x=>x.completed>=1},
{id:'marathon',icon:'⚡',title:'مشاهد مثابر',description:'سجلت 100 حلقة مشاهدة.',test:x=>x.episodes>=100},
{id:'explorer',icon:'◇',title:'مستكشف الأنواع',description:'أضفت أعمالاً من 4 تصنيفات مختلفة.',test:x=>x.types>=4},
{id:'tracker',icon:'◷',title:'مواظب',description:'سجلت تقدمك في 5 أعمال.',test:x=>x.tracked>=5}
];
window.LOANIME_ACHIEVEMENTS={evaluate({library=[],progress=[],works=[]}={}){
const map=new Map(works.map(w=>[String(w.id),w])),typeOf=id=>{const work=map.get(String(id))||{},t=String(work.type||'').toLowerCase(),format=String(work.format||'').toLowerCase();if(t==='anime')return 'anime';if(!t&&String(id).startsWith('anilist-'))return 'anime';if(t==='manga'&&format.includes('manhwa'))return 'manhwa';if(t==='manga'&&format.includes('manhua'))return 'manhua';if(t==='manga')return 'manga';if(t==='manhwa')return 'manhwa';if(t==='manhua')return 'manhua';if(t==='cinema')return 'cinema';return t||'other'};
const episodes=progress.filter(p=>typeOf(p.work_id)==='anime').reduce((s,p)=>s+Math.max(0,Number(p.progress_value)||0),0);
const state={library:library.length,completed:progress.filter(p=>p.status==='completed').length,episodes,tracked:progress.length,types:new Set([...library.map(x=>x.work_id),...progress.map(x=>x.work_id)].map(typeOf)).size};
return rules.map(r=>({...r,unlocked:!!r.test(state)}));
}};
})();