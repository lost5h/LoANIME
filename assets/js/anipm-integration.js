(() => {
  'use strict';
  const API = 'https://ani.pm/api/partner/v1';
  const ORIGIN = 'https://ani.pm';
  const app = document.getElementById('app');
  if (!app) return;

  const esc = value => String(value ?? '').replace(/[&<>"']/g, ch => ({
    '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'
  }[ch]));
  const json = async url => {
    const response = await fetch(url, { headers: { Accept: 'application/json' } });
    if (!response.ok) throw new Error('تعذر الاتصال بمكتبة ani.pm (' + response.status + ')');
    const body = await response.json();
    if (body.error) throw new Error(body.error.message || 'حدث خطأ من المزوّد');
    return body.data ?? body;
  };

  function install() {
    if (document.getElementById('anipm-tab') || !document.getElementById('panel-guide')) return false;
    const tabs = document.querySelector('.tabs');
    if (!tabs) return false;
    const tab = document.createElement('button');
    tab.type = 'button';
    tab.className = 'tab';
    tab.id = 'anipm-tab';
    tab.dataset.tab = 'watch';
    tab.textContent = 'المشاهدة';
    tabs.appendChild(tab);

    const panel = document.createElement('section');
    panel.className = 'panel';
    panel.id = 'panel-watch';
    panel.hidden = true;
    panel.innerHTML = `
      <div class="anipm-hero"><div><span class="anipm-kicker">LOANIME WATCH</span><h2 id="anipm-work-title">مشاهدة العمل</h2><p>اختر الحلقة لتبدأ المشاهدة مباشرة.</p></div><span class="anipm-provider">ANI.PM PLAYER</span></div>
      <div id="anipm-status" class="anipm-status" aria-live="polite">جارٍ تجهيز مشغّل المشاهدة...</div>
      <div id="anipm-results" class="anipm-results"></div>
      <div id="anipm-episodes" class="anipm-episodes" hidden></div>
      <div id="anipm-player-wrap" class="anipm-player-wrap" hidden></div>
      <p class="anipm-footnote">يُعرض مشغّل ani.pm الأصلي دون تعديل أو استخراج روابط الفيديو. لا تضمن LOANIME توفر كل حلقة أو استمرار مصادر الطرف الثالث.</p>`;
    document.getElementById('app').appendChild(panel);

    tabs.addEventListener('click', event => {
      const button = event.target.closest('[data-tab]');
      if (!button) return;
      document.querySelectorAll('[data-tab]').forEach(item => item.classList.toggle('active', item === button));
      document.querySelectorAll('.panel').forEach(item => item.hidden = item.id !== 'panel-' + button.dataset.tab);
    });

    const status = panel.querySelector('#anipm-status');
    const results = panel.querySelector('#anipm-results');
    const episodes = panel.querySelector('#anipm-episodes');
    const playerWrap = panel.querySelector('#anipm-player-wrap');
    const current = window.LOANIME_WORKS?.find(work => work.id === new URLSearchParams(location.search).get('id'));
    panel.querySelector('#anipm-work-title').textContent = current?.titleAr || current?.title || 'مشاهدة العمل';

    async function search() {
      const query = current?.title || current?.titleAr || '';
      if (query.length < 2) { status.textContent = 'اسم هذا العمل غير متوفر للبحث لدى المزوّد.'; return; }
      status.textContent = 'جارٍ البحث عن العمل...';
      results.innerHTML = ''; episodes.hidden = true; playerWrap.hidden = true; playerWrap.innerHTML = '';
      try {
        const payload = await json(API + '/titles?q=' + encodeURIComponent(query) + '&limit=12&adult=0');
        const list = Array.isArray(payload) ? payload : (payload.results || payload.titles || []);
        if (!list.length) { status.textContent = 'لم نعثر على نتائج. جرّب الاسم الإنجليزي أو الياباني.'; return; }
        const normalize = value => String(value || '').toLowerCase().replace(/[^a-z0-9\u0600-\u06ff]/g, '');
        const wanted = normalize(current?.title || current?.titleAr);
        const chosen = list.find(item => [item.title, item.titleEnglish, item.titleRomaji, item.name].some(title => normalize(title) === wanted)) || list[0];
        status.textContent = 'تم العثور على العمل. جارٍ تجهيز الحلقات...';
        results.innerHTML = list.map((item, index) => {
          const id = item.anilistId || item.id || item.malId;
          const poster = item.poster || item.cover || '';
          const title = item.title || item.titleEnglish || item.name || 'عمل بدون عنوان';
          return '<button type="button" class="anipm-result" data-index="' + index + '">'
            + (poster ? '<img loading="lazy" src="' + esc(poster) + '" alt="">' : '')
            + '<span><b>' + esc(title) + '</b><small>' + esc([item.year, item.format, item.status].filter(Boolean).join(' · ')) + '</small></span></button>';
        }).join('');
        results._items = list;
        await loadTitle(chosen);
      } catch (error) { status.textContent = error.message || 'تعذر البحث حالياً.'; }
    }

    async function loadTitle(item) {
      const id = item.anilistId || item.id || (item.malId ? 'mal-' + item.malId : '');
      if (!id) { status.textContent = 'لم يوفّر المزوّد معرّفاً صالحاً لهذا العمل.'; return; }
      status.textContent = 'جارٍ تحميل قائمة الحلقات...';
      results.innerHTML = ''; episodes.hidden = true; playerWrap.hidden = true; playerWrap.innerHTML = '';
      try {
        const data = await json(API + '/series/' + encodeURIComponent(id));
        const list = data.episodeList || data.episodesList || data.episodes?.list || [];
        if (!Array.isArray(list) || !list.length) { status.textContent = 'لم يوفّر المزوّد قائمة حلقات لهذا العمل.'; return; }
        status.textContent = 'الحلقات المتاحة — اضغط على أي حلقة لبدء التشغيل.';
        episodes.hidden = false;
        episodes.innerHTML = list.map((ep, index) => {
          const number = ep.number ?? ep.episode ?? ep.episodeNumber ?? index + 1;
          const lang = 'sub';
          return '<button type="button" class="anipm-episode" data-episode="' + index + '" data-lang="' + lang + '"><span class="anipm-episode-number">' + esc(String(number).padStart(2,'0')) + '</span><span class="anipm-episode-copy"><b>الحلقة ' + esc(number) + '</b><small>' + (lang === 'dub' ? 'دبلجة' : 'ترجمة') + ' · تشغيل مباشر</small></span><span class="anipm-play">▶</span></button>';
        }).join('');
        episodes._items = list;
        episodes._animeId = id;
      } catch (error) { status.textContent = error.message || 'تعذر تحميل الحلقات.'; }
    }

    results.addEventListener('click', event => {
      const button = event.target.closest('[data-index]');
      if (button && results._items) loadTitle(results._items[Number(button.dataset.index)]);
    });
    episodes.addEventListener('click', event => {
      const button = event.target.closest('[data-episode]');
      if (!button || !episodes._items) return;
      const ep = episodes._items[Number(button.dataset.episode)];
      const lang = 'sub';
      let embed = ep?.embed?.[lang];
      if (!embed && typeof ep?.embed === 'string') embed = ep.embed;
      if (!embed && typeof ep?.[lang] === 'string') embed = ep[lang];
      const number = ep.number ?? ep.episode ?? ep.episodeNumber ?? Number(button.dataset.episode) + 1;
      if (!embed) embed = ORIGIN + '/embed/ani/' + encodeURIComponent(episodes._animeId) + '/' + encodeURIComponent(number) + '/' + lang;
      let url;
      try { url = new URL(embed, ORIGIN); } catch { status.textContent = 'رابط المشغّل غير صالح.'; return; }
      if (url.origin !== ORIGIN || !url.pathname.startsWith('/embed/')) { status.textContent = 'رفضنا رابط مشغّل خارج النطاق الرسمي للمزوّد.'; return; }
      url.searchParams.set('subtitles', 'ar');
      playerWrap.hidden = false;
      playerWrap.innerHTML = '<iframe title="مشغّل ani.pm — الحلقة ' + esc(number) + '" src="' + esc(url.href) + '" allow="autoplay; fullscreen; picture-in-picture; encrypted-media; screen-wake-lock" allowfullscreen loading="lazy"></iframe>';
      playerWrap.scrollIntoView({ behavior: 'smooth', block: 'start' });
      if (typeof window.LOANIME_PROGRESS_TRACKER === 'function') window.LOANIME_PROGRESS_TRACKER(Number(number), episodes._items.length);
      status.textContent = 'يتم فتح الحلقة ' + number + ' (' + 'ترجمة عربية مع الصوت الياباني' + '). إذا لم تتوفر ترجمة عربية لهذه الحلقة فقد يعرض المشغّل الترجمة الإنجليزية كبديل.';
    });
    search();
    return true;
  }

  if (!install()) {
    const observer = new MutationObserver(() => { if (install()) observer.disconnect(); });
    observer.observe(app, { childList: true, subtree: true });
    setTimeout(() => observer.disconnect(), 15000);
  }
})();