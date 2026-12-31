import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const config = window.LOANIME_SUPABASE_CONFIG || {};
const configured = config.url && config.anonKey &&
  !config.url.includes("YOUR_SUPABASE") &&
  !config.anonKey.includes("YOUR_SUPABASE");
const $ = (selector) => document.querySelector(selector);
const escapeHTML = value => String(value ?? "").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/\x27/g,"&#39;");
function isVideoCover(url){return /\.(mp4|webm)(?:[?#]|$)/i.test(String(url||''));}
const coverCacheKey=userId=>"loanime-profile-cover:"+String(userId||"");
const lastAccountUserKey="loanime-last-account-user";
function restoreLastAccountCover(){
  try{
    const userId=localStorage.getItem(lastAccountUserKey);
    const cachedCover=userId&&readCachedCover(userId);
    if(cachedCover)mountCoverMedia($("#accountCover"),cachedCover);
  }catch(error){console.debug("Early profile cover restore unavailable:",error);}
}
// The cached cover is restored before the asynchronous Supabase session check.
restoreLastAccountCover();
function readCachedCover(userId){
  try{return localStorage.getItem(coverCacheKey(userId))||"";}catch{return "";}
}
function cacheCover(userId,url){
  try{if(url)localStorage.setItem(coverCacheKey(userId),String(url));else localStorage.removeItem(coverCacheKey(userId));}catch(error){console.debug("Profile cover cache unavailable:",error);}
}
function mountCoverMedia(container,url,videoHint=false){
  if(!container)return;
  const mediaUrl=String(url||"");
  // Keep an already-mounted cover (and its decoded video frame) instead of
  // recreating the media element when several profile requests finish.
  if(mediaUrl&&container.dataset.coverMediaUrl===mediaUrl){
    const existingVideo=container.querySelector(':scope > .account-cover-video');
    if(existingVideo||container.style.backgroundImage)return;
  }
  container.querySelectorAll(':scope > .account-cover-video').forEach(node=>node.remove());
  container.style.backgroundImage='';
  container.dataset.coverMediaUrl=mediaUrl;
  if(!mediaUrl)return;
  const videoFile=videoHint||/\.(mp4|webm)(?:$|[?#])/i.test(mediaUrl.split('/').pop()||'');
  if(videoFile){
    const video=document.createElement('video');
    video.className='account-cover-video';
    video.muted=true;video.defaultMuted=true;video.autoplay=true;video.loop=false;
    video.playsInline=true;video.setAttribute('playsinline','');video.setAttribute('webkit-playsinline','');video.setAttribute('muted','');
    video.preload='metadata';video.disablePictureInPicture=true;
    let observer=null,visible=true;
    const play=()=>{
      if(!video.isConnected||!visible||document.hidden||window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)return;
      // Calling play() starts the media fetch on Safari; waiting for loadedmetadata first can stall.
      const attempt=video.play();if(attempt?.catch)attempt.catch(()=>{});
    };
    video.addEventListener('loadedmetadata',()=>{if(Number.isFinite(video.duration)&&video.duration>0&&video.duration<=5.05)video.loop=true;});
    video.addEventListener('timeupdate',()=>{
      if(!video.loop&&video.currentTime>=5){video.pause();try{video.currentTime=0;}catch{}play();}
    });
    video.addEventListener('ended',()=>{try{video.currentTime=0;}catch{}play();});
    video.addEventListener('error',()=>{container.classList.add('cover-media-error');observer?.disconnect();});
    video.src=mediaUrl;
    container.prepend(video);
    if('IntersectionObserver' in window){
      observer=new IntersectionObserver(entries=>entries.forEach(entry=>{visible=entry.isIntersecting;if(visible)play();else video.pause();}),{threshold:0.01});
      observer.observe(container);
    }else play();
    // Also retry after the account view becomes visible again (SPA/tab navigation).
    document.addEventListener('visibilitychange',()=>{if(document.hidden)video.pause();else play();});
    window.addEventListener('pageshow',play);
    requestAnimationFrame(()=>{if(container.getBoundingClientRect().width&&container.getBoundingClientRect().height)play();});
  }else if(/^(https:\/\/|blob:)/i.test(mediaUrl)){
    container.style.backgroundImage='linear-gradient(90deg,#08071188,#08071122),url("'+mediaUrl.replace(/["\\]/g,'')+'")';
  }
}

const form = $("#authForm");
const message = $("#formMessage");
const authLayout = $("#authLayout");
const accountState = $("#accountState");
let mode = "login";
let supabase = null;

function showMessage(target, text, type = "error") {
  target.textContent = text;
  target.className = "message show " + type;
}
function setMode(next) {
  mode = next;
  document.querySelectorAll("[data-mode]").forEach(button =>
    button.classList.toggle("active", button.dataset.mode === mode)
  );
  $("#nameField").hidden = mode !== "signup";
  $("#password").autocomplete = mode === "signup" ? "new-password" : "current-password";
  $("#formTitle").textContent = mode === "signup" ? "أنشئ حسابك" : "مرحباً بعودتك";
  $("#formSubtitle").textContent = mode === "signup"
    ? "خطوة واحدة لتبدأ بناء مكتبتك الشخصية."
    : "سجّل الدخول لمتابعة رحلتك في LOANIME.";
  $("#submitButton").textContent = mode === "signup" ? "إنشاء الحساب" : "تسجيل الدخول";
  message.className = "message";
  form.reset();
  $("#password").type = "password";
  $("#togglePassword").textContent = "إظهار";
}
function showRecovery() {
  authLayout.hidden = true;
  authLayout.style.display = "none";
  accountState.classList.remove("show");
  $("#recoveryState").hidden = false;
}
let activeAccountUserId="";
function showAccount(user,preserveCoverPreview=false) {
  if(!preserveCoverPreview&&activeAccountUserId===user.id&&accountState.classList.contains("show"))return;
  activeAccountUserId=user.id;
  try{localStorage.setItem(lastAccountUserKey,user.id);}catch{}
  $("#recoveryState").hidden = true;
  authLayout.hidden = true;
  authLayout.style.display = "none";
  accountState.classList.add("show");
  const displayName = user.user_metadata?.display_name || user.email?.split("@")[0] || "عضو LOANIME";
  $("#profileName").textContent = displayName;
  $("#profileEmail").textContent = user.email || "";
  $("#avatar").textContent = [...displayName][0]?.toUpperCase() || "L";
  $("#profileStatus").textContent = "تم تسجيل الدخول. بيانات الحساب مرتبطة بهذا المستخدم.";
  // Restore the last confirmed cover immediately, before network reads finish.
  if(!preserveCoverPreview){
    const cachedCover=readCachedCover(user.id);
    if(cachedCover)mountCoverMedia($("#accountCover"),cachedCover);
  }
  loadMemberProfile(user,preserveCoverPreview).catch(error => {
    console.error("LOANIME profile load failed:", error);
    $("#profileSaveMessage").textContent = "تعذر تحميل الملف الشخصي. تحقق من تحديث قاعدة البيانات.";
  });
  loadAccountPublicProfile(user,preserveCoverPreview).catch(error => {
    console.error("LOANIME public profile load failed:", error);
    $("#accountPublicHero").innerHTML = '<div class="account-public-empty">تعذر تحميل ملفك العام. حاول تحديث الصفحة.</div>';
  });
}
async function loadAccountPublicProfile(user,preserveCoverPreview=false) {
  await import("./cloud-library.js");
  const cloud = window.LOANIME_CLOUD;
  await cloud.ready;
  const [profile, activity, catalog, publicCollections] = await Promise.all([
    cloud.getPublicProfile(user.id), cloud.getMemberActivity(user.id),
    cloud.getCatalog(), cloud.getPublicCollections(user.id).catch(error=>{console.warn('Public collections unavailable:',error);return [];})
  ]);
  if (!profile) throw new Error("لم نعثر على بيانات الملف الشخصي.");
  const works = new Map((window.LOANIME_WORKS || []).map(work => [work.id, work]));
  (catalog || []).forEach(work => works.set(work.id, { ...(works.get(work.id) || {}), ...work }));
  const localMeta = (() => { try { return JSON.parse(localStorage.getItem("loanime-anime-meta") || "{}"); } catch { return {}; } })();
  const allIds = [...(activity.library || []), ...(activity.progress || []), ...(profile.favorite_work_ids || []).map(work_id=>({work_id}))].map(row => row.work_id);
  const aniIds = [...new Set(allIds.map(id => String(id).startsWith("anilist-") ? Number(String(id).slice(7)) : 0).filter(Boolean))];
  const aniMeta = {};
  if (aniIds.length) {
    try {
      const query = "query($ids:[Int]){Page(perPage:50){media(id_in:$ids){id type format episodes chapters title{romaji english} coverImage{large}}}}";
      const response = await fetch("https://graphql.anilist.co", { method:"POST", headers:{"Content-Type":"application/json","Accept":"application/json"}, body:JSON.stringify({query,variables:{ids:aniIds}}) });
      if (response.ok) {
        const result = await response.json();
        for (const item of result.data?.Page?.media || []) aniMeta["anilist-"+item.id] = {
          id:"anilist-"+item.id, titleAr:item.title?.english || item.title?.romaji || "عمل من AniList",
          title:item.title?.romaji || item.title?.english || "", image:item.coverImage?.large || "",
          type:item.type === "MANGA" ? "manga" : "anime", format:item.format, episodes:item.episodes, chapters:item.chapters
        };
      }
    } catch (error) { console.warn("Account profile AniList metadata unavailable:", error); }
  }
  const info = id => works.get(id) || aniMeta[id] || localMeta[id] || {
    id, titleAr:String(id).startsWith("anilist-") ? "عمل من AniList" : "عمل من المكتبة",
    title:String(id), image:"", type:String(id).startsWith("anilist-") ? "anime" : "other"
  };
  const workUrl=(id,work)=>String(id).startsWith("kitsu-")?"anime.html?kitsu="+encodeURIComponent(String(id).slice(6)):String(id).startsWith("anilist-")&&["manga","manhwa","manhua"].includes(String(work?.type||"").toLowerCase())?"work.html?type=manhwa&id="+encodeURIComponent(String(id).slice(7)):String(id).startsWith("anilist-")?"anime.html?anilist="+encodeURIComponent(String(id).slice(7)):"work.html?id="+encodeURIComponent(id);
  const name = profile.display_name || user.user_metadata?.display_name || "عضو LOANIME";
  const savedCover=profile.cover_url||readCachedCover(user.id);
  if(profile.cover_url)cacheCover(user.id,profile.cover_url);
  if(!preserveCoverPreview&&savedCover) mountCoverMedia($("#accountCover"),savedCover);
  const publicHero=$("#accountPublicHero");
  if(profile.cover_url&&!isVideoCover(profile.cover_url)) publicHero.style.backgroundImage='linear-gradient(90deg,#08071188,#08071122),url("'+escapeHTML(profile.cover_url)+'")';
  else if(profile.cover_url&&isVideoCover(profile.cover_url)) publicHero.style.backgroundImage="";
  $("#libraryPublicToggle").checked = profile.library_public !== false;
  $("#progressPublicToggle").checked = profile.progress_public !== false;
  const avatar = profile.avatar_url && /^https:\/\//i.test(profile.avatar_url)
    ? '<img src="'+escapeHTML(profile.avatar_url)+'" alt="">'
    : escapeHTML(Array.from(name)[0] || "L");
  $("#accountPublicHero").innerHTML = '<div class="account-public-avatar">'+avatar+'</div><div class="account-public-identity"><h3>'+escapeHTML(name)+'</h3><p>'+escapeHTML(profile.bio || "لم يضف نبذة شخصية بعد.")+'</p><small>عضو منذ '+new Date(profile.created_at || user.created_at || Date.now()).toLocaleDateString("ar-IQ",{year:"numeric",month:"long"})+'</small></div>';
  if(isVideoCover(profile.cover_url))mountCoverMedia($("#accountPublicHero"),profile.cover_url);
  const progress = activity.progress || [];
  const anime = progress.filter(row => info(row.work_id).type === "anime");
  const manga = progress.filter(row => ["manga","MANGA"].includes(info(row.work_id).type));
  const completedAnime = anime.filter(row => row.status === "completed").length;
  const episodes = anime.reduce((sum,row) => sum + Math.max(0,Number(row.progress_value)||0),0);
  const activeWorks = progress.filter(row => ["watching","reading"].includes(row.status)).length;
  const plannedWorks = progress.filter(row => ["planned","paused"].includes(row.status)).length;
  const stats = [[activity.library?.length || 0,"عمل في مكتبتي"],[completedAnime,"أنمي مكتمل"],[episodes,"حلقة مسجلة"],[activeWorks,"أعمال قيد المتابعة"],[plannedWorks,"أعمال في خطتك"]];
  $("#accountPublicStats").innerHTML = stats.map(([value,label]) => '<div class="account-public-stat"><strong>'+value+'</strong><span>'+label+'</span></div>').join("");
  const favorites = Array.isArray(profile.favorite_work_ids) ? profile.favorite_work_ids : [];
  $("#accountPublicFavoritesCount").textContent = favorites.length+" أعمال";
  $("#accountPublicFavorites").innerHTML = favorites.length ? favorites.map(id=>{const w=info(id),url=workUrl(id,w);return '<a class="account-public-work" href="'+url+'">'+(w.image?'<img loading="lazy" src="'+escapeHTML(w.image)+'" alt="">':'<div class="account-public-placeholder">LO</div>')+'<span>'+escapeHTML(w.titleAr||w.title||id)+'</span></a>'}).join("") : '<p class="account-public-empty">اختر أعمالك المفضلة من محرر الملف الشخصي.</p>';
  const badges = window.LOANIME_ACHIEVEMENTS?.evaluate({library:activity.library||[],progress,works:[...works.values()]})||[];
  $("#accountPublicBadges").innerHTML = badges.filter(x=>x.unlocked).map(x=>'<div class="profile-badge-card"><span>'+x.icon+'</span><b>'+escapeHTML(x.title)+'</b><small>'+escapeHTML(x.description)+'</small></div>').join("")||'<p class="account-public-empty">ابدأ بإضافة الأعمال وتسجيل تقدمك لفتح أول شارة.</p>';
  const library = activity.library || [];
  $("#accountPublicLibraryCount").textContent = library.length+" عمل";
  $("#accountPublicLibrary").innerHTML = library.length ? library.map(row => {
    const work = info(row.work_id), url = workUrl(row.work_id,work);
    return '<a class="account-public-work" href="'+url+'">'+(work.image?'<img loading="lazy" src="'+escapeHTML(work.image)+'" alt="">':'<div class="account-public-placeholder">LO</div>')+'<span>'+escapeHTML(work.titleAr || work.title || row.work_id)+'</span></a>';
  }).join("") : '<p class="account-public-empty">لم تضف أعمالاً إلى مكتبتك بعد.</p>';
  const collectionHost=$("#accountPublicCollections");
  if(collectionHost)collectionHost.innerHTML=publicCollections.length?publicCollections.map(row=>'<a class="account-public-collection" href="collections.html?user='+encodeURIComponent(user.id)+'&collection='+encodeURIComponent(row.id)+'"><span class="account-public-collection-icon">▤</span><span><b>'+escapeHTML(row.name)+'</b><small>'+escapeHTML(row.description||'مجموعة عامة')+' · '+(row.items||[]).length+' أعمال</small></span><i>←</i></a>').join(""):'<p class="account-public-empty">لا توجد مجموعات عامة بعد.</p>';
  const labels = {watching:"يشاهده حالياً",reading:"يقرأه حالياً",completed:"مكتمل",paused:"متوقف مؤقتاً",planned:"ضمن خطته"};
  $("#accountPublicProgressCount").textContent = progress.length+" عمل";
  $("#accountPublicProgress").innerHTML = progress.length ? progress.map(row => {
    const work=info(row.work_id), value=Number(row.progress_value)||0, total=Number(work.episodes||work.chapters)||0;
    const percent=total?Math.min(100,Math.round(value/total*100)):(row.status==="completed"?100:0);
    const unit=["manga","MANGA"].includes(work.type)?"فصل":"حلقة";
    const url=workUrl(row.work_id,work);
    return '<article class="account-public-progress-row">'+(work.image?'<img src="'+escapeHTML(work.image)+'" alt="">':'<div class="account-public-placeholder">LO</div>')+'<div><b><a href="'+url+'">'+escapeHTML(work.titleAr||work.title||row.work_id)+'</a></b><small>'+escapeHTML(labels[row.status]||row.status)+' · '+value+' '+unit+(total?' من '+total:'')+'</small><div class="account-public-meter"><i style="width:'+percent+'%"></i></div></div></article>';
  }).join("") : '<p class="account-public-empty">لم تسجل تقدماً في المشاهدة أو القراءة بعد.</p>';
}
async function loadMemberProfile(user,preserveCoverPreview=false) {
  if (!supabase || !user) return;
  let { data, error } = await supabase.from("profiles")
    .select("display_name,bio,avatar_url,cover_url,favorite_work_ids,library_public,progress_public,role").eq("id", user.id).maybeSingle();
  if(error&&(error.code==="42703"||error.code==="PGRST204"||/schema cache/i.test(error.message||""))){
    // Retry with cover_url retained: another optional profile column must not
    // make an already-saved cover disappear when the account page is reopened.
    const withCover=await supabase.from("profiles").select("display_name,bio,avatar_url,cover_url,role").eq("id",user.id).maybeSingle();
    data=withCover.data;error=withCover.error;
    if(error&&(error.code==="42703"||error.code==="PGRST204"||/schema cache/i.test(error.message||""))){
      const legacy=await supabase.from("profiles").select("display_name,bio,avatar_url,role").eq("id",user.id).maybeSingle();
      data=legacy.data;error=legacy.error;
    }
  }
  if (error) throw error;
  const profile = data || {};
  const savedCover=profile.cover_url||readCachedCover(user.id);
  if(profile.cover_url)cacheCover(user.id,profile.cover_url);
  $("#profileDisplayName").value = profile.display_name || user.user_metadata?.display_name || "";
  $("#profileBio").value = profile.bio || "";
  $("#libraryPublicToggle").checked = profile.library_public !== false;
  $("#progressPublicToggle").checked = profile.progress_public !== false;
  if(!preserveCoverPreview&&savedCover) mountCoverMedia($("#accountCover"),savedCover);
  $("#coverFileName").textContent = savedCover ? "يوجد غلاف محفوظ" : "لم يتم اختيار غلاف جديد";
  const fileInput = $("#profileAvatarFile");
  if (fileInput) fileInput.value = "";
  if (profile.avatar_url && /^https:\/\//i.test(profile.avatar_url)) {
    const safeUrl = escapeHTML(profile.avatar_url);
    $("#avatar").innerHTML = '<img src="' + safeUrl + '" alt="">';
    $("#avatarPreview").src = safeUrl;
    $("#avatarPreview").hidden = false;
    $("#avatarPickerFallback").hidden = true;
  } else {
    const initial = [...($("#profileDisplayName").value || "L")][0].toUpperCase();
    $("#avatar").textContent = initial;
    $("#avatarPickerFallback").textContent = initial;
    $("#avatarPreview").hidden = true;
    $("#avatarPickerFallback").hidden = false;
  }
}
function showAuth() {
  activeAccountUserId="";
  try{localStorage.removeItem(lastAccountUserKey);}catch{}
  mountCoverMedia($("#accountCover"),"");
  accountState.classList.remove("show");
  authLayout.hidden = false;
  authLayout.style.display = "";
}
function readableError(error) {
  const text = String(error?.message || "");
  if (/Invalid login credentials/i.test(text)) return "البريد الإلكتروني أو كلمة المرور غير صحيحة.";
  if (/User already registered/i.test(text)) return "هذا البريد مسجّل مسبقاً. جرّب تسجيل الدخول.";
  if (/Password should be at least/i.test(text)) return "كلمة المرور يجب أن تتكون من 8 أحرف على الأقل.";
  if (/Email not confirmed/i.test(text)) return "تحقق من بريدك الإلكتروني أولاً ثم سجّل الدخول.";
  return text || "حدث خطأ غير متوقع. حاول مرة أخرى.";
}
// Supabase may restore the recovery session before the PASSWORD_RECOVERY
// callback is delivered. Detect the one-time recovery redirect first so the
// normal signed-in profile can never replace the password form during startup.
let recoveryFlowActive = (() => {
  try {
    const query = new URLSearchParams(location.search);
    const hash = new URLSearchParams(location.hash.replace(/^#/, ""));
    return query.get("type") === "recovery" || hash.get("type") === "recovery" || query.has("code");
  } catch { return false; }
})();
async function init() {
  if (!configured) {
    showMessage(message, "نظام الحسابات جاهز، لكنه يحتاج ربط مشروع Supabase أولاً. أضف Project URL و anon/public key في assets/js/supabase-config.js بعد إنشاء المشروع.", "error");
    $("#submitButton").disabled = true;
    return;
  }
  supabase = createClient(config.url, config.anonKey, {
    auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true }
  });
  supabase.auth.onAuthStateChange((event, sessionNow) => {
    if (event === "PASSWORD_RECOVERY") {
      recoveryFlowActive = true;
      showRecovery();
      return;
    }
    if (recoveryFlowActive) {
      showRecovery();
      return;
    }
    if (sessionNow?.user) showAccount(sessionNow.user,event === "USER_UPDATED");
    else showAuth();
  });
  const { data: { session }, error } = await supabase.auth.getSession();
  if (error) console.warn("LOANIME session restore:", error);
  if (recoveryFlowActive) showRecovery();
  else if (session?.user) showAccount(session.user);
}
document.querySelectorAll("[data-mode]").forEach(button =>
  button.addEventListener("click", () => setMode(button.dataset.mode))
);

$("#togglePassword").addEventListener("click", () => {
  const input = $("#password");
  const visible = input.type === "text";
  input.type = visible ? "password" : "text";
  $("#togglePassword").textContent = visible ? "إظهار" : "إخفاء";
  $("#togglePassword").setAttribute("aria-label", visible ? "إظهار كلمة المرور" : "إخفاء كلمة المرور");
});
$("#forgotPassword").addEventListener("click", async () => {
  if (!supabase) return;
  const email = $("#email").value.trim().toLowerCase();
  if (!email) {
    showMessage(message, "اكتب بريدك الإلكتروني أولاً، ثم اضغط نسيت كلمة المرور.", "error");
    $("#email").focus();
    return;
  }
  const button = $("#forgotPassword");
  button.disabled = true;
  button.textContent = "جارٍ إرسال الرابط...";
  try {
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: location.origin + "/account.html"
    });
    if (error) throw error;
    showMessage(message, "إذا كان البريد مرتبطاً بحساب، فستصلك رسالة تحتوي على رابط إعادة تعيين كلمة المرور.", "success");
  } catch (error) {
    showMessage(message, readableError(error), "error");
  } finally {
    button.disabled = false;
    button.textContent = "نسيت كلمة المرور؟";
  }
});

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!supabase) return;
  const button = $("#submitButton");
  button.disabled = true;
  button.textContent = "يرجى الانتظار...";
  message.className = "message";
  const email = $("#email").value.trim();
  const password = $("#password").value;
  try {
    if (mode === "signup") {
      const displayName = $("#displayName").value.trim();
      if (!displayName) throw new Error("اكتب الاسم الذي تريد ظهوره في ملفك.");
      const { data, error } = await supabase.auth.signUp({
        email, password,
        options: { data: { display_name: displayName } }
      });
      if (error) throw error;
      if (data.session) {
        showAccount(data.user);
      } else {
        // Email confirmation is enabled: the account exists, but Supabase
        // will not issue a session until the address is confirmed.
        const enteredEmail = email;
        setMode("login");
        $("#email").value = enteredEmail;
        $("#password").value = "";
        const alreadyRegistered = Array.isArray(data.user?.identities) && data.user.identities.length === 0;
        showMessage(message, alreadyRegistered
          ? "هذا البريد مرتبط بحساب موجود بالفعل. سجّل الدخول مباشرة بكلمة المرور نفسها، ولا تنشئ حساباً جديداً."
          : "تم إنشاء حسابك بنجاح. أكّد بريدك الإلكتروني مرة واحدة فقط، ثم سجّل الدخول بهذا البريد وكلمة المرور في كل مرة.", "success");
      }
    } else {
      const { data, error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) throw error;
      showAccount(data.user);
    }
  } catch (error) {
    showMessage(message, readableError(error), "error");
  } finally {
    button.disabled = false;
    button.textContent = mode === "signup" ? "إنشاء الحساب" : "تسجيل الدخول";
  }
});

$("#recoveryForm").addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!supabase) return;
  const button = $("#recoverySubmit");
  const target = $("#recoveryMessage");
  button.disabled = true;
  button.textContent = "جارٍ الحفظ...";
  try {
    const { data, error } = await supabase.auth.updateUser({ password: $("#newPassword").value });
    if (error) throw error;
    recoveryFlowActive = false;
    // Remove the one-time recovery code/token from the address bar after it
    // has been consumed; the authenticated session remains stored by Supabase.
    try { history.replaceState({}, document.title, location.pathname); } catch {}
    showMessage(target, "تم تحديث كلمة المرور بنجاح. يمكنك الآن تسجيل الدخول بكلمة المرور الجديدة.", "success");
    $("#newPassword").value = "";
    if (data.user) setTimeout(() => showAccount(data.user), 900);
  } catch (error) {
    showMessage(target, readableError(error), "error");
  } finally {
    button.disabled = false;
    button.textContent = "حفظ كلمة المرور";
  }
});

const avatarFileInput = $("#profileAvatarFile");
const coverFileInput = $("#profileCoverFile");
coverFileInput?.addEventListener("change",()=>{
  const file=coverFileInput.files?.[0];
  const name=$("#coverFileName");
  if(selectedCoverPreviewUrl){URL.revokeObjectURL(selectedCoverPreviewUrl);selectedCoverPreviewUrl="";}
  if(!file){name.textContent="لم يتم اختيار غلاف جديد";return;}
  if(!["image/png","image/jpeg","image/webp","video/mp4","video/webm"].includes(file.type)||file.size>(file.type.startsWith("video/")?10:5)*1024*1024){
    coverFileInput.value="";name.textContent="صيغة أو حجم الملف غير مدعوم";
    $("#profileSaveMessage").textContent="الصورة حتى 5 ميغابايت، والفيديو MP4 أو WebM حتى 10 ميغابايت.";return;
  }
  selectedCoverPreviewUrl=URL.createObjectURL(file);
  mountCoverMedia($("#accountCover"),selectedCoverPreviewUrl,file.type.startsWith("video/"));
  name.textContent=file.name+(file.type.startsWith("video/")?" · معاينة فيديو (أول 5 ثوانٍ)":" · معاينة الغلاف");
});
let selectedCoverPreviewUrl="";
const avatarPreviewWrap = $("#avatarPreviewWrap");
const avatarPreview = $("#avatarPreview");
let selectedAvatarPreviewUrl = "";
avatarFileInput?.addEventListener("change", () => {
  const file = avatarFileInput.files?.[0];
  if (selectedAvatarPreviewUrl) URL.revokeObjectURL(selectedAvatarPreviewUrl);
  selectedAvatarPreviewUrl = "";
  if (!file) { avatarPreview.hidden = true; $("#avatarPickerFallback").hidden = false; return; }
  if (!["image/png","image/jpeg","image/webp","image/gif"].includes(file.type) || file.size > 5 * 1024 * 1024) {
    avatarFileInput.value = "";
    avatarPreview.hidden = true; $("#avatarPickerFallback").hidden = false;
    $("#profileSaveMessage").textContent = "اختر صورة PNG أو JPG أو WEBP أو GIF بحجم لا يتجاوز 5 ميغابايت.";
    return;
  }
  selectedAvatarPreviewUrl = URL.createObjectURL(file);
  avatarPreview.src = selectedAvatarPreviewUrl;
  avatarPreview.hidden = false; $("#avatarPickerFallback").hidden = true;
});
$("#saveProfile").addEventListener("click", async () => {
  if (!supabase) return;
  const button = $("#saveProfile"), target = $("#profileSaveMessage");
  const display_name = $("#profileDisplayName").value.trim();
  const bio = $("#profileBio").value.trim();
  const file = avatarFileInput?.files?.[0] || null;
  const coverFile = coverFileInput?.files?.[0] || null;
  if (!display_name) { target.textContent = "اكتب اسماً ظاهراً أولاً."; return; }
  if (file && (!["image/png","image/jpeg","image/webp","image/gif"].includes(file.type) || file.size > 5 * 1024 * 1024)) {
    target.textContent = "اختر صورة PNG أو JPG أو WEBP أو GIF بحجم لا يتجاوز 5 ميغابايت."; return;
  }
  button.disabled = true; button.textContent = "جارٍ الحفظ..."; target.textContent = "";
  try {
    const { data: { user }, error: userError } = await supabase.auth.getUser();
    if (userError || !user) throw userError || new Error("انتهت جلسة الدخول. سجّل الدخول مجدداً.");
    let avatar_url = "";
    let { data: currentProfile, error: profileReadError } = await supabase.from("profiles")
      .select("avatar_url,cover_url,favorite_work_ids").eq("id", user.id).maybeSingle();
    let profileSchemaReady=true;
    if(profileReadError&&profileReadError.code==="42703"){
      const legacy=await supabase.from("profiles").select("avatar_url").eq("id",user.id).maybeSingle();
      currentProfile=legacy.data;profileReadError=legacy.error;profileSchemaReady=false;
    }
    if (profileReadError) throw profileReadError;
    avatar_url = currentProfile?.avatar_url || "";
    let cover_url = currentProfile?.cover_url || "";
    const favorite_work_ids = Array.isArray(currentProfile?.favorite_work_ids) ? currentProfile.favorite_work_ids : [];
    if (file) {
      const extension = ({ "image/png":"png", "image/jpeg":"jpg", "image/webp":"webp", "image/gif":"gif" })[file.type];
      const path = user.id + "/avatar-" + Date.now() + "." + extension;
      const { error: uploadError } = await supabase.storage.from("avatars").upload(path, file, {
        cacheControl: "3600", upsert: true, contentType: file.type
      });
      if (uploadError) throw uploadError;
      const { data: publicUrlData } = supabase.storage.from("avatars").getPublicUrl(path);
      avatar_url = publicUrlData.publicUrl;
    }
    if(coverFile&&!profileSchemaReady){
      throw new Error("لم يتم العثور على أعمدة الغلاف في قاعدة البيانات. شغّل ملف supabase/profile-expansion.sql أولاً، ثم أعد حفظ الغلاف.");
    }
    if(coverFile&&profileSchemaReady){
      const allowed=["image/png","image/jpeg","image/webp","video/mp4","video/webm"];
      if(!allowed.includes(coverFile.type)||coverFile.size>(coverFile.type.startsWith("video/")?10:5)*1024*1024)throw new Error("الصورة حتى 5 ميغابايت، والفيديو MP4 أو WebM حتى 10 ميغابايت.");
      const ext=({"image/png":"png","image/jpeg":"jpg","image/webp":"webp","video/mp4":"mp4","video/webm":"webm"})[coverFile.type],path=user.id+"/cover-"+Date.now()+"."+ext;
      const {error:coverError}=await supabase.storage.from("profile-covers").upload(path,coverFile,{cacheControl:"3600",upsert:true,contentType:coverFile.type});
      if(coverError)throw coverError;
      cover_url=supabase.storage.from("profile-covers").getPublicUrl(path).data.publicUrl;
    }
    const profilePayload={display_name,bio,avatar_url,updated_at:new Date().toISOString()};
    if(profileSchemaReady)Object.assign(profilePayload,{cover_url,favorite_work_ids,library_public:$("#libraryPublicToggle").checked,progress_public:$("#progressPublicToggle").checked});
    const { error } = await supabase.from("profiles").update(profilePayload).eq("id", user.id);
    if (error) throw error;
    // Confirm that Supabase actually persisted the new cover URL before clearing the local preview.
    if(coverFile){
      const {data:verifiedProfile,error:verifyError}=await supabase.from("profiles").select("cover_url").eq("id",user.id).maybeSingle();
      if(verifyError)throw new Error("تم رفع ملف الغلاف، لكن تعذرت قراءة رابط الغلاف المحفوظ: "+verifyError.message);
      if(!verifiedProfile?.cover_url||verifiedProfile.cover_url!==cover_url)throw new Error("تم رفع الملف لكن لم يتم تثبيت رابط الغلاف في الملف الشخصي. تحقق من صلاحية تحديث cover_url في Supabase.");
      cover_url=verifiedProfile.cover_url;
    }
    // Keep a durable local fallback so the cover is restored immediately on return.
    if(coverFile)cacheCover(user.id,cover_url);
    await supabase.auth.updateUser({ data: { display_name } });
    $("#profileName").textContent = display_name;
    // Keep the already-playing local preview in place after save. Replacing it immediately
    // with the remote Storage URL can make Safari briefly show an empty cover while it
    // reconnects to the uploaded video.
    if(!coverFile) mountCoverMedia($("#accountCover"),cover_url);
    if(coverFileInput)coverFileInput.value="";
    $("#coverFileName").textContent=cover_url?"تم حفظ الغلاف":"لم يتم اختيار غلاف جديد";
    // Do not revoke selectedCoverPreviewUrl here: the visible video may still be using it.
    // It is released when another cover is selected or the page is closed.
    loadAccountPublicProfile(user,!!coverFile).catch(error => console.warn("Public profile refresh failed:", error));
    if (avatar_url && /^https:\/\//i.test(avatar_url)) {
      const safeAvatarUrl = escapeHTML(avatar_url);
      $("#avatar").innerHTML = '<img src="' + safeAvatarUrl + '" alt="">';
    } else $("#avatar").textContent = [...display_name][0].toUpperCase();
    avatarFileInput.value = "";
    if (avatar_url && /^https:\/\//i.test(avatar_url)) {
      avatarPreview.src = escapeHTML(avatar_url);
      avatarPreview.hidden = false;
      $("#avatarPickerFallback").hidden = true;
    } else {
      avatarPreview.hidden = true;
      $("#avatarPickerFallback").hidden = false;
    }
    if (selectedAvatarPreviewUrl) URL.revokeObjectURL(selectedAvatarPreviewUrl);
    selectedAvatarPreviewUrl = "";
    target.textContent = profileSchemaReady ? "تم تحديث ملفك الشخصي وحفظ الصورة." : "حُفظت بياناتك الأساسية. شغّل ملف profile-expansion.sql لتفعيل الغلاف والمفضلة والخصوصية.";
    $("#avatarPickerFallback").textContent = [...display_name][0].toUpperCase();
  } catch (error) {
    console.error("LOANIME profile update failed:", error);
    target.textContent = error.message || "تعذر حفظ الملف الشخصي.";
  } finally { button.disabled = false; button.textContent = "حفظ التغييرات"; }
});
$("#librarySlidePrev")?.addEventListener("click", () => $("#accountPublicLibrary")?.scrollBy({left: -300, behavior:"smooth"}));
$("#librarySlideNext")?.addEventListener("click", () => $("#accountPublicLibrary")?.scrollBy({left: 300, behavior:"smooth"}));
$("#signOut").addEventListener("click", async () => {
  if (!supabase) return;
  const { error } = await supabase.auth.signOut();
  if (error) showMessage($("#accountMessage"), readableError(error), "error");
});

const deleteDialog=$("#deleteAccountDialog");
const closeDeleteDialog=()=>{
  if(!deleteDialog)return;
  deleteDialog.classList.remove("open");deleteDialog.setAttribute("aria-hidden","true");document.body.style.overflow="";
  $("#deleteAccountMessage").textContent="";
  const button=$("#deleteAccountConfirm");if(button){button.disabled=false;button.textContent="نعم، احذف حسابي";}
};
$("#deleteAccountOpen")?.addEventListener("click",()=>{
  if(!supabase||!activeAccountUserId)return;
  deleteDialog.classList.add("open");deleteDialog.setAttribute("aria-hidden","false");document.body.style.overflow="hidden";
  $("#deleteAccountCancel")?.focus();
});
$("#deleteAccountCancel")?.addEventListener("click",closeDeleteDialog);
deleteDialog?.addEventListener("click",event=>{if(event.target===deleteDialog)closeDeleteDialog();});
document.addEventListener("keydown",event=>{if(event.key==="Escape"&&deleteDialog?.classList.contains("open"))closeDeleteDialog();});
$("#deleteAccountConfirm")?.addEventListener("click",async()=>{
  const button=$("#deleteAccountConfirm"),status=$("#deleteAccountMessage");
  if(!supabase||!activeAccountUserId)return;
  button.disabled=true;button.textContent="جارٍ حذف الحساب...";status.textContent="جارٍ حذف الحساب وبياناته المرتبطة...";
  try{
    const {data:{user},error:userError}=await supabase.auth.getUser();
    if(userError||!user)throw userError||new Error("انتهت جلسة الدخول. سجّل الدخول مجدداً.");
    const {data:{session},error:sessionError}=await supabase.auth.getSession();
    if(sessionError||!session?.access_token)throw sessionError||new Error("تعذر التحقق من جلسة الحساب. سجّل الدخول مجدداً.");
    const response=await fetch("/api/delete-account",{method:"POST",headers:{"Authorization":"Bearer "+session.access_token,"Content-Type":"application/json"},body:JSON.stringify({confirmation:"حذف حسابي"})});
    let result={};try{result=await response.json();}catch{}
    if(!response.ok)throw new Error(result.error||"تعذر حذف الحساب. حاول مجدداً.");
    const userId=user.id;await supabase.auth.signOut({scope:"local"});
    try{localStorage.removeItem(lastAccountUserKey);localStorage.removeItem(coverCacheKey(userId));}catch{}
    status.textContent="تم حذف حسابك بنجاح.";
    setTimeout(()=>location.replace("account.html?account-deleted=1"),700);
  }catch(error){
    status.textContent=readableError(error);button.disabled=false;button.textContent="نعم، احذف حسابي";
  }
});
init().catch(error => showMessage(message, readableError(error), "error"));
