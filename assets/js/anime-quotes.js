(()=>{'use strict';
const quotes=[
{text:'أنا سأصبح ملك القراصنة!',character:'مونكي دي لوفي',work:'ون بيس',kind:'will'},
{text:'سأصبح الهوكاغي، مهما كان الطريق صعباً.',character:'ناروتو أوزوماكي',work:'ناروتو',kind:'will'},
{text:'لا تتوقف عن التقدم، حتى لو كانت خطواتك صغيرة.',character:'تانجيرو كامادو',work:'قاتل الشياطين',kind:'inspire'},
{text:'من لا يخاطر، لا يستطيع صنع مستقبل جديد.',character:'إدوارد إلريك',work:'الخيميائي المعدني',kind:'will'},
{text:'القوة الحقيقية تظهر عندما تحمي من تحب.',character:'إيرين ييغر',work:'هجوم العمالقة',kind:'life'},
{text:'لا أحد يعرف حدود قدرته قبل أن يحاول.',character:'إيزوكو ميدوريا',work:'أكاديمية بطلي',kind:'inspire'},
{text:'حتى في أحلك الأوقات، يمكن للأمل أن يجد طريقه.',character:'فيوليت إيفرغاردن',work:'فيوليت إيفرغاردن',kind:'life'},
{text:'اصنع طريقك بنفسك، ولا تنتظر أن يرسمه الآخرون.',character:'سينكو إيشيغامي',work:'دكتور ستون',kind:'will'},
{text:'الأصدقاء يجعلون الرحلة الصعبة جديرة بأن تُعاش.',character:'ناتسو دراغنيل',work:'فيري تيل',kind:'life'},
{text:'قد لا نختار ما يحدث لنا، لكننا نختار كيف نواجهه.',character:'ثورفين',work:'ملحمة فينلاند',kind:'life'},
{text:'الحلم الذي تؤمن به يستحق أن تقاتل من أجله.',character:'أستا',work:'بلاك كلوفر',kind:'inspire'},
{text:'ابدأ بما تملكه، ومن حيث أنت، ولا تستسلم.',character:'ريغن',work:'موب سايكو 100',kind:'inspire'}
];
const grid=document.getElementById('quotesGrid'),search=document.getElementById('quoteSearch'),empty=document.getElementById('quotesEmpty'),filters=document.getElementById('quoteFilters');
let filter='all';const key='loanime-favorite-quotes-v1';let favorites=[];try{favorites=JSON.parse(localStorage.getItem(key)||'[]')}catch{}
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function render(){const term=search.value.trim().toLowerCase();const items=quotes.map((q,i)=>({...q,id:i})).filter(q=>(filter==='all'||(filter==='favorite'?favorites.includes(q.id):q.kind===filter))&&(!term||[q.text,q.character,q.work].some(v=>v.toLowerCase().includes(term))));grid.innerHTML=items.map(q=>'<article class="quote-card"><div class="quote-actions"><button type="button" class="favorite '+(favorites.includes(q.id)?'is-favorite':'')+'" data-fav="'+q.id+'" aria-label="إضافة للمفضلة">'+(favorites.includes(q.id)?'♥':'♡')+'</button><button type="button" data-copy="'+q.id+'" aria-label="نسخ الاقتباس">⧉</button></div><span class="quote-mark">“</span><p class="quote-text">'+esc(q.text)+'</p><div class="quote-meta"><strong>'+esc(q.character)+'</strong><span>'+esc(q.work)+'</span></div></article>').join('');empty.hidden=items.length>0}
function feature(){const q=quotes[Math.floor(Math.random()*quotes.length)];document.getElementById('featuredQuote').textContent=q.text;document.getElementById('featuredBy').textContent='— '+q.character+' · '+q.work}
filters.addEventListener('click',e=>{const b=e.target.closest('button[data-filter]');if(!b)return;filter=b.dataset.filter;filters.querySelectorAll('button').forEach(x=>x.classList.toggle('active',x===b));render()});
search.addEventListener('input',render);
grid.addEventListener('click',async e=>{const fav=e.target.closest('[data-fav]');const copy=e.target.closest('[data-copy]');if(fav){const id=Number(fav.dataset.fav);favorites=favorites.includes(id)?favorites.filter(x=>x!==id):[...favorites,id];try{localStorage.setItem(key,JSON.stringify(favorites))}catch{}render()}if(copy){const q=quotes[Number(copy.dataset.copy)];const value='“'+q.text+'” — '+q.character+'، '+q.work;try{await navigator.clipboard.writeText(value);copy.textContent='✓';setTimeout(()=>{if(copy.isConnected)copy.textContent='⧉'},1200)}catch{copy.textContent='!'}}});
document.getElementById('shuffleQuote').addEventListener('click',feature);document.getElementById('quotesCount').textContent=quotes.length;feature();render();
})();