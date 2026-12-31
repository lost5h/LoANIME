import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const config = window.LOANIME_SUPABASE_CONFIG || {};
const readyConfig = config.url && config.anonKey &&
  !config.url.includes("YOUR_SUPABASE") && !config.anonKey.includes("YOUR_SUPABASE");
const client = readyConfig ? createClient(config.url, config.anonKey, {
  auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true }
}) : null;
let user = null;
let initPromise;

const readLocal = (key, fallback) => {
  try {
    const value = JSON.parse(localStorage.getItem(key) || JSON.stringify(fallback));
    return value;
  } catch { return fallback; }
};
const localSaved = () => {
  const value = readLocal("loanime-work-saved", []);
  return Array.isArray(value) ? value : [];
};
const localRatings = () => {
  const value = readLocal("loanime-ratings", {});
  return value && typeof value === "object" && !Array.isArray(value) ? value : {};
};
const emit = () => window.dispatchEvent(new CustomEvent("loanime:cloud-change"));

async function migrateLocalData() {
  if (!user) return;
  const saved = localSaved();
  const ratings = localRatings();
  if (saved.length) {
    const rows = saved.map(work_id => ({ user_id: user.id, work_id, status: "saved" }));
    const { error } = await client.from("user_library").upsert(rows, { onConflict: "user_id,work_id" });
    if (error) throw error;
  }
  const ratingRows = Object.entries(ratings)
    .filter(([work_id, rating]) => typeof work_id === "string" && Number.isInteger(Number(rating)) && Number(rating) >= 1 && Number(rating) <= 10)
    .map(([work_id, rating]) => ({ user_id: user.id, work_id, rating: Number(rating) }));
  if (ratingRows.length) {
    const { error } = await client.from("user_ratings").upsert(ratingRows, { onConflict: "user_id,work_id" });
    if (error) throw error;
  }
  if (saved.length || Object.keys(ratings).length) {
    localStorage.removeItem("loanime-work-saved");
    localStorage.removeItem("loanime-ratings");
  }
}

async function initialize() {
  if (!client) return;
  const { data, error } = await client.auth.getSession();
  if (error) throw error;
  user = data.session?.user || null;
  if (user) {
    try { await migrateLocalData(); }
    catch (error) {
      window.LOANIME_CLOUD.lastSyncError = error;
      console.error("LOANIME local-data migration deferred:", error);
    }
  }
  client.auth.onAuthStateChange((_event, session) => {
    user = session?.user || null;
    emit();
  });
}
initPromise = initialize();

async function requireReady() { await Promise.race([initPromise.catch(error=>{console.warn('LOANIME session initialization deferred:',error);}),new Promise(resolve=>setTimeout(resolve,2500))]); }
function openAuthModal(message) {
  const show=()=>{if(window.LOANIME_AUTH_GATE?.open)window.LOANIME_AUTH_GATE.open(message);else window.dispatchEvent(new CustomEvent("loanime:auth-required",{detail:{message}}));};
  if(window.LOANIME_AUTH_GATE?.open){show();return;}
  let script=document.querySelector('script[src*="/assets/js/auth-gate.js"]');
  if(!script){script=document.createElement("script");script.src="/assets/js/auth-gate.js";script.onload=show;script.onerror=()=>window.dispatchEvent(new CustomEvent("loanime:auth-required",{detail:{message}}));document.head.append(script);return;}
  script.addEventListener("load",show,{once:true});
}
function accountRequired(message="سجّل الدخول لاستخدام هذه الميزة.") {
  const error=new Error(message);error.code="LOANIME_AUTH_REQUIRED";
  openAuthModal(message);return error;
}
async function requestSignIn(message="سجّل الدخول للمتابعة.") {
  if(user)return true;
  // Never let a slow Supabase session check block the UI or prevent the login dialog.
  await Promise.race([requireReady().catch(()=>{}),new Promise(resolve=>setTimeout(resolve,900))]);
  if(user)return true;
  openAuthModal(message);
  return false;
}
async function signIn(email,password) {
  if(!client)throw new Error("إعدادات تسجيل الدخول غير مكتملة حالياً.");
  const {data,error}=await client.auth.signInWithPassword({email:String(email||"").trim().toLowerCase(),password:String(password||"")});
  if(error)throw error;user=data.user||data.session?.user||null;emit();return data;
}
async function resetPasswordForEmail(email,redirectTo=location.origin+"/account.html") {
  if(!client)throw new Error("إعدادات استعادة كلمة المرور غير مكتملة حالياً.");
  const address=String(email||"").trim().toLowerCase();if(!address)throw new Error("اكتب بريدك الإلكتروني أولاً.");
  const {error}=await client.auth.resetPasswordForEmail(address,{redirectTo});if(error)throw error;return true;
}
async function signUp(email,password,displayName) {
  if(!client)throw new Error("إعدادات تسجيل الحساب غير مكتملة حالياً.");
  const {data,error}=await client.auth.signUp({email:String(email||"").trim(),password:String(password||""),options:{data:{display_name:String(displayName||"").trim().slice(0,40)}}});
  if(error)throw error;if(data.user&&data.session)user=data.user;emit();return data;
}
async function getSavedIds() {
  await requireReady();
  if (!user) return localSaved();
  try {
    const { data, error } = await client.from("user_library")
      .select("work_id").eq("user_id", user.id).eq("status", "saved")
      .order("created_at", { ascending: false }).limit(1000);
    if (error) throw error;
    const remote = (data || []).map(row => row.work_id).filter(Boolean);
    // Cloud data is authoritative for signed-in users; merge pending local-only IDs.
    const merged = [...new Set([...remote, ...localSaved()])];
    localStorage.setItem("loanime-work-saved", JSON.stringify(merged));
    window.LOANIME_CLOUD.lastSyncError = null;
    return merged;
  } catch (error) {
    window.LOANIME_CLOUD.lastSyncError = error;
    console.error("LOANIME library read failed; showing local copy:", error);
    return localSaved();
  }
}
async function getRatings() {
  await requireReady();
  if (!user) return localRatings();
  let remote = {};
  try {
    const { data, error } = await client.from("user_ratings").select("work_id,rating").eq("user_id", user.id);
    if (error) throw error;
    remote = Object.fromEntries((data || []).map(row => [row.work_id, row.rating]));
    window.LOANIME_CLOUD.lastSyncError = null;
  } catch (error) {
    window.LOANIME_CLOUD.lastSyncError = error;
    console.error("LOANIME ratings read failed; showing local copy:", error);
    return localRatings();
  }
  const merged = { ...localRatings(), ...remote };
  localStorage.setItem("loanime-ratings", JSON.stringify(merged));
  return merged;
}
async function toggleSaved(workId) {
  await requireReady();
  const id = String(workId || "").trim();
  if (!id) throw new Error("معرّف العمل غير صحيح.");
  if (!user) throw accountRequired("سجّل الدخول لإضافة الأعمال إلى قائمتك الشخصية.");

  // Read this work's row first. Update an existing row or insert a new one;
  // this avoids relying on an ON CONFLICT constraint that may be absent in older databases.
  const { data: existing, error: readError } = await client.from("user_library")
    .select("work_id,status").eq("user_id", user.id).eq("work_id", id).maybeSingle();
  if (readError) throw readError;

  if (existing?.status === "saved") {
    const { error } = await client.from("user_library").delete()
      .eq("user_id", user.id).eq("work_id", id);
    if (error) throw error;
  } else if (existing) {
    const { error } = await client.from("user_library").update({ status: "saved", updated_at: new Date().toISOString() })
      .eq("user_id", user.id).eq("work_id", id);
    if (error) throw error;
  } else {
    const { error } = await client.from("user_library").insert({ user_id: user.id, work_id: id, status: "saved" });
    if (error) throw error;
  }

  const { data: rows, error: listError } = await client.from("user_library")
    .select("work_id").eq("user_id", user.id).eq("status", "saved").order("created_at", { ascending: false }).limit(1000);
  if (listError) throw listError;
  localStorage.setItem("loanime-work-saved", JSON.stringify([...new Set((rows || []).map(x => x.work_id))]));
  window.LOANIME_CLOUD.lastSyncError = null;
  emit();
  return existing?.status !== "saved";
}
async function removeSaved(workId) {
  await requireReady();
  if (!user) throw accountRequired("سجّل الدخول لإدارة قائمتك الشخصية.");
  localStorage.setItem("loanime-work-saved", JSON.stringify(localSaved().filter(id => id !== workId)));
  const { error } = await client.from("user_library").delete().eq("user_id", user.id).eq("work_id", workId).eq("status", "saved");
  if (error) {
    window.LOANIME_CLOUD.lastSyncError = error;
    console.error("LOANIME remove sync failed:", error);
  }
  emit();
}
async function setRating(workId, rating) {
  await requireReady();
  const value = Number(rating);
  if (!Number.isInteger(value) || value < 1 || value > 10) throw new Error("التقييم يجب أن يكون من 1 إلى 10.");
  const all = localRatings();
  all[workId] = value;
  localStorage.setItem("loanime-ratings", JSON.stringify(all));
  if (!user) return;
  const { error } = await client.from("user_ratings").upsert({ user_id: user.id, work_id: workId, rating: value }, { onConflict: "user_id,work_id" });
  if (error) {
    window.LOANIME_CLOUD.lastSyncError = error;
    console.error("LOANIME rating cloud sync failed; local copy retained:", error);
  } else window.LOANIME_CLOUD.lastSyncError = null;
}

async function getProfile() {
  await requireReady();
  if (!user) return null;
  const { data, error } = await client.from("profiles")
    .select("id,display_name,bio,avatar_url,cover_url,favorite_work_ids,library_public,progress_public,role,created_at")
    .eq("id", user.id).maybeSingle();
  if (error) {
    if(!["42703","PGRST204"].includes(error.code)&&!/column .* does not exist|schema cache/i.test(error.message||""))throw error;
    // Preserve cover_url when only another optional profile column is missing.
    const withCover=await client.from("profiles").select("id,display_name,bio,avatar_url,cover_url,role,created_at").eq("id",user.id).maybeSingle();
    if(!withCover.error)return {...(withCover.data||{}),favorite_work_ids:[],library_public:true,progress_public:true};
    const legacy=await client.from("profiles").select("id,display_name,bio,avatar_url,role,created_at").eq("id",user.id).maybeSingle();
    if(legacy.error)throw legacy.error;
    return {...(legacy.data||{}),cover_url:"",favorite_work_ids:[],library_public:true,progress_public:true};
  }
  return data;
}
async function updateProfile(values) {
  await requireReady();
  if (!user) throw accountRequired("سجّل الدخول أولاً.");
  const payload = {
    display_name: String(values.display_name || "").trim().slice(0,40),
    bio: String(values.bio || "").trim().slice(0,240),
    avatar_url: String(values.avatar_url || "").trim().slice(0,500),
    cover_url: String(values.cover_url || "").trim().slice(0,700),
    favorite_work_ids: [...new Set((Array.isArray(values.favorite_work_ids)?values.favorite_work_ids:[]).map(x=>String(x).trim()).filter(Boolean))],
    library_public: values.library_public !== false,
    progress_public: values.progress_public !== false,
    updated_at: new Date().toISOString()
  };
  if (!payload.display_name) throw new Error("اكتب اسماً لملفك الشخصي.");
  const { data, error } = await client.from("profiles")
    .update(payload).eq("id",user.id)
    .select("id,display_name,bio,avatar_url,cover_url,favorite_work_ids,library_public,progress_public,role,created_at").single();
  if (error) throw error;
  await client.auth.updateUser({ data:{ display_name:payload.display_name } });
  emit();
  return data;
}
async function isAdmin() {
  await requireReady();
  if(!user)throw accountRequired("سجّل الدخول إلى حسابك للوصول إلى لوحة الإدارة.");
  const profile = await getProfile().catch(error => {
    console.warn("LOANIME admin profile lookup failed:", error);
    return null;
  });
  // Support the role labels used for the site owner and administrators.
  // app_metadata is server-controlled by Supabase; user_metadata is intentionally
  // not trusted for authorization.
  const roles = [
    profile?.role,
    user?.app_metadata?.role,
    ...(Array.isArray(user?.app_metadata?.roles) ? user.app_metadata.roles : [])
  ].map(value => String(value || "").trim().toLowerCase());
  return roles.some(role => ["admin", "owner", "super_admin", "administrator"].includes(role));
}
async function getReviews(workId) {
  await requireReady();
  if (!client) return [];
  const key=String(workId??"").trim();
  if(!key) throw new Error("تعذر تحديد العمل لتحميل مراجعات المجتمع.");
  const { data, error } = await client.from("user_reviews")
    .select("id,user_id,work_id,rating,review_text,contains_spoilers,status,created_at,profiles(display_name,avatar_url)")
    .eq("work_id", key).eq("status","visible")
    .order("created_at",{ascending:false}).limit(50);
  if (error) throw error;
  return data || [];
}
async function submitReview(workId, rating, reviewText, containsSpoilers) {
  await requireReady();
  if (!user) throw accountRequired("سجّل الدخول لنشر مراجعتك.");
  const key=String(workId??"").trim();
  if(!key) throw new Error("تعذر تحديد العمل الذي تريد نشر المراجعة عنه.");
  const value=Number(rating), body=String(reviewText||"").trim();
  if (!Number.isInteger(value)||value<1||value>10) throw new Error("اختر تقييماً من 1 إلى 10.");
  if (body.length<10||body.length>1600) throw new Error("المراجعة يجب أن تكون بين 10 و1600 حرف.");
  // Every submission is a separate community review, including repeat reviews by the same member.
  const {data,error}=await client.from("user_reviews").insert({
    user_id:user.id,work_id:key,rating:value,review_text:body,
    contains_spoilers:!!containsSpoilers,status:"visible"
  }).select("id").single();
  if(error) throw error;
  return data;
}

async function getPublicProfile(profileId) {
  await requireReady();
  const {data,error}=await client.from("profiles")
    .select("id,display_name,bio,avatar_url,cover_url,favorite_work_ids,library_public,progress_public,created_at")
    .eq("id",profileId).maybeSingle();
  if(error){
    if(!["42703","PGRST204"].includes(error.code)&&!/column .* does not exist|schema cache/i.test(error.message||""))throw error;
    // Keep the saved cover even if a different optional profile field is absent.
    const withCover=await client.from("profiles").select("id,display_name,bio,avatar_url,cover_url,created_at").eq("id",profileId).maybeSingle();
    if(!withCover.error)return {...(withCover.data||{}),favorite_work_ids:[],library_public:true,progress_public:true};
    const legacy=await client.from("profiles").select("id,display_name,bio,avatar_url,created_at").eq("id",profileId).maybeSingle();
    if(legacy.error)throw legacy.error;
    return {...(legacy.data||{}),cover_url:"",favorite_work_ids:[],library_public:true,progress_public:true};
  }
  return data;
}
async function getMemberActivity(profileId) {
  await requireReady();
  if(!profileId)throw new Error("معرّف العضو غير صحيح.");
  const profile=await getPublicProfile(profileId);
  const isSelf=user?.id===profileId;
  const showLibrary=isSelf||profile?.library_public!==false;
  const showProgress=isSelf||profile?.progress_public!==false;
  const [libraryResult,progressResult]=await Promise.all([
    showLibrary?client.from("user_library").select("work_id,status,created_at").eq("user_id",profileId).order("created_at",{ascending:false}).limit(500):Promise.resolve({data:[],error:null}),
    showProgress?client.from("work_progress").select("work_id,status,progress_value,progress_label,updated_at").eq("user_id",profileId).order("updated_at",{ascending:false}).limit(500):Promise.resolve({data:[],error:null})
  ]);
  if(libraryResult.error)throw libraryResult.error;
  if(progressResult.error)throw progressResult.error;
  return {library:libraryResult.data||[],progress:progressResult.data||[],library_public:showLibrary,progress_public:showProgress};
}
async function getFavoriteIds(profileId) {
  await requireReady();
  const target=profileId||user?.id;
  if(!target)return [];
  const profile=target===user?.id?await getProfile():await getPublicProfile(target);
  return Array.isArray(profile?.favorite_work_ids)?profile.favorite_work_ids:[];
}
async function toggleFavorite(workId) {
  await requireReady();
  if(!user)throw accountRequired("سجّل الدخول لإضافة الأعمال إلى مفضلتك.");
  const current=await getFavoriteIds(user.id),id=String(workId||"").trim();
  if(!id)throw new Error("معرّف العمل غير صحيح.");
  const next=current.includes(id)?current.filter(x=>x!==id):[...current,id];
  const {error}=await client.from("profiles").update({favorite_work_ids:next,updated_at:new Date().toISOString()}).eq("id",user.id);
  if(error)throw error;
  emit();
  return {favorite:next.includes(id),ids:next};
}

async function getMemberReviews(profileId) {
  await requireReady();
  const {data,error}=await client.from("user_reviews")
    .select("id,user_id,work_id,rating,review_text,contains_spoilers,status,created_at")
    .eq("user_id",profileId).eq("status","visible")
    .order("created_at",{ascending:false}).limit(50);
  if(error) throw error;
  return data||[];
}

async function getModerationQueue() {
  await requireReady();
  if (!(await isAdmin())) throw new Error("هذه الصفحة مخصصة للإدارة.");
  const {data,error}=await client.from("user_reviews")
    .select("id,user_id,work_id,rating,review_text,contains_spoilers,status,created_at,reviewed_at,profiles(display_name)")
    .order("created_at",{ascending:false}).limit(200);
  if(error) throw error;
  return data||[];
}
async function moderateReview(reviewId,status) {
  await requireReady();
  if (!(await isAdmin())) throw new Error("لا تملك صلاحية الإدارة.");
  if(!["visible","hidden","pending"].includes(status)) throw new Error("حالة مراجعة غير صالحة.");
  const now=new Date().toISOString();
  const {data,error}=await client.from("user_reviews").update({status,reviewed_at:now,updated_at:now}).eq("id",reviewId).select("id,status,reviewed_at").maybeSingle();
  if(error) throw error;
  if(!data) throw new Error("لم يتم تحديث المراجعة. تحقق من صلاحيات Supabase.");
  return data;
}
async function deleteReview(reviewId, fallback={}) {
  await requireReady();
  if (!user) throw accountRequired("سجّل الدخول لحذف مشاركتك.");
  const admin=await isAdmin();
  const reviewKey=String(reviewId??"").trim();
  const reviewNumber=Number(reviewKey);
  let query=client.from("user_reviews").delete();
  if(reviewKey && reviewKey!=="undefined" && reviewKey!=="null" && Number.isSafeInteger(reviewNumber) && reviewNumber>0) {
    query=query.eq("id",reviewNumber);
  } else {
    const ownerId=String(fallback?.user_id??"").trim();
    const workKey=String(fallback?.work_id??"").trim();
    const reviewText=String(fallback?.review_text??"").trim();
    const createdAt=String(fallback?.created_at??"").trim();
    const rating=Number(fallback?.rating);
    // Prefer the complete row identity; if a work key is absent, match the
    // review's owner and immutable creation details instead of blocking deletion.
    if(workKey) query=query.eq("work_id",workKey);
    if(ownerId) query=query.eq("user_id",ownerId);
    else if(!admin) query=query.eq("user_id",user.id);
    if(reviewText) query=query.eq("review_text",reviewText);
    if(createdAt) query=query.eq("created_at",createdAt);
    if(Number.isFinite(rating)) query=query.eq("rating",rating);
    // Never delete by work id alone: a member may have multiple reviews on one work.
    // A fallback deletion must identify one concrete row using owner + work + immutable fields.
    const hasUniqueFallback=!!(workKey && ownerId && reviewText && createdAt && Number.isFinite(rating));
    if(!hasUniqueFallback) {
      throw new Error("بيانات المراجعة غير مكتملة للحذف الآمن. حدّث الصفحة وحاول مجدداً.");
    }
  }
  if(!admin) query=query.eq("user_id",user.id);
  const {data,error}=await query.select("id").limit(1);
  if(error) throw error;
  if(!data || !data.length) throw new Error("لم تُحذف المراجعة. تحقق من صلاحيات Supabase أو ملكية المراجعة.");
  return true;
}

async function getCatalog() {
  await requireReady();
  if(!client) return [];
  const {data,error}=await client.from("catalog_items").select("id,data,updated_at").order("updated_at",{ascending:false});
  if(error) throw error;
  return (data||[]).map(row=>({...row.data,id:row.id}));
}
async function saveCatalogItem(item) {
  await requireReady();
  if(!(await isAdmin())) throw new Error("هذه العملية متاحة للمدير فقط.");
  const id=String(item.id||"").trim().toLowerCase().replace(/[^a-z0-9-]/g,"-").replace(/-+/g,"-").slice(0,80);
  if(id.length<2) throw new Error("معرّف العمل يجب أن يتكون من حرفين على الأقل.");
  const type=String(item.type||"");
  if(!["anime","manga","manhwa","cinema","gaming"].includes(type)) throw new Error("اختر تصنيفاً صحيحاً.");
  const data={
    title:String(item.title||"").trim().slice(0,140),
    titleAr:String(item.titleAr||"").trim().slice(0,140),
    type,typeLabel:({anime:"أنمي",manga:"مانغا",manhwa:"مانهوا",cinema:"مسلسل / فيلم",gaming:"لعبة"})[type],
    genre:Array.isArray(item.genre)?item.genre.map(x=>String(x).trim()).filter(Boolean).slice(0,12):String(item.genre||"").split(",").map(x=>x.trim()).filter(Boolean).slice(0,12),
    year:String(item.year||"").trim().slice(0,12),status:String(item.status||"مستمر").trim().slice(0,40),
    image:String(item.image||"").trim().slice(0,1000),
    synopsis:String(item.synopsis||"").trim().slice(0,700),
    studio:String(item.studio||"").trim().slice(0,180),
    description:String(item.description||item.synopsis||"").trim().slice(0,3000)
  };
  if(!data.title||!data.titleAr||!data.image||!/^https:\/\//i.test(data.image)||!data.synopsis) throw new Error("أكمل الاسمَين والصورة (رابط HTTPS) والنبذة.");
  const {error}=await client.from("catalog_items").upsert({id,data,created_by:user.id,updated_at:new Date().toISOString()},{onConflict:"id"});
  if(error) throw error;
  return {...data,id};
}
async function deleteCatalogItem(id) {
  await requireReady();
  if(!(await isAdmin())) throw new Error("هذه العملية متاحة للمدير فقط.");
  const {error}=await client.from("catalog_items").delete().eq("id",String(id));
  if(error) throw error;
  return true;
}
async function getProgress(workId) {
  await requireReady();
  const local=readLocal("loanime-progress",{});
  if(!user) return local[workId]||null;
  const {data,error}=await client.from("work_progress").select("status,progress_value,progress_label,updated_at").eq("user_id",user.id).eq("work_id",workId).maybeSingle();
  if(error){console.warn("LOANIME progress sync unavailable; using this device's copy:",error);return local[workId]||null;}
  if(data){local[workId]=data;localStorage.setItem("loanime-progress",JSON.stringify(local));}
  return data||local[workId]||null;
}
async function saveProgress(workId,values) {
  await requireReady();
  const value={...(user?{user_id:user.id}:{}),work_id:workId,status:values.status,progress_value:Math.max(0,Math.min(100000,Number(values.progress_value)||0)),progress_label:String(values.progress_label||"").slice(0,80),updated_at:new Date().toISOString()};
  if(!["watching","reading","completed","paused","planned"].includes(value.status)) throw new Error("حالة المتابعة غير صحيحة.");
  const local=readLocal("loanime-progress",{});
  if(!user){local[workId]=value;localStorage.setItem("loanime-progress",JSON.stringify(local));emit();return {...value,local_only:true};}
  const {data,error}=await client.from("work_progress").upsert(value,{onConflict:"user_id,work_id"}).select().single();
  if(error){local[workId]=value;localStorage.setItem("loanime-progress",JSON.stringify(local));console.warn("LOANIME progress saved locally; cloud sync failed:",error);emit();return {...value,local_only:true,sync_failed:true};}
  local[workId]=data;localStorage.setItem("loanime-progress",JSON.stringify(local));emit();
  return data;
}
async function deleteProgress(workId) {
  await requireReady();
  const local=readLocal("loanime-progress",{});
  delete local[workId];
  localStorage.setItem("loanime-progress",JSON.stringify(local));
  if(user){
    const {error}=await client.from("work_progress").delete().eq("user_id",user.id).eq("work_id",workId);
    if(error)throw error;
  }
  emit();
  return true;
}
async function followMember(profileId) {
  await requireReady();if(!user) throw accountRequired("سجّل الدخول لمتابعة الأعضاء.");
  if(profileId===user.id) throw new Error("لا يمكنك متابعة حسابك.");
  const {error}=await client.from("user_follows").upsert({follower_id:user.id,following_id:profileId},{onConflict:"follower_id,following_id"});
  if(error) throw error;return true;
}
async function unfollowMember(profileId) {
  await requireReady();if(!user) throw accountRequired("سجّل الدخول أولاً.");
  const {error}=await client.from("user_follows").delete().eq("follower_id",user.id).eq("following_id",profileId);
  if(error) throw error;return true;
}
async function getFollowInfo(profileId) {
  await requireReady();
  const [{count:followers,error:e1},{count:following,error:e2}]=await Promise.all([
    client.from("user_follows").select("*",{count:"exact",head:true}).eq("following_id",profileId),
    client.from("user_follows").select("*",{count:"exact",head:true}).eq("follower_id",profileId)
  ]);
  if(e1) throw e1;if(e2) throw e2;
  let isFollowing=false;
  if(user){const {data,error}=await client.from("user_follows").select("following_id").eq("follower_id",user.id).eq("following_id",profileId).maybeSingle();if(error)throw error;isFollowing=!!data;}
  return {followers:followers||0,following:following||0,isFollowing,isSelf:user?.id===profileId};
}
async function attachCommentProfiles(rows) {
  const ids=[...new Set((rows||[]).map(row=>row.user_id).filter(Boolean))];
  if(!ids.length)return rows||[];
  const {data,error}=await client.from("profiles").select("id,display_name,avatar_url").in("id",ids);
  if(error){console.warn("Comment profile names unavailable:",error);return rows||[];}
  const profiles=new Map((data||[]).map(profile=>[profile.id,profile]));
  return (rows||[]).map(row=>({...row,profiles:profiles.get(row.user_id)||null}));
}
async function getComments(workId) {
  await requireReady();
  const key=String(workId??"").trim();
  if(!key) throw new Error("تعذر تحديد العمل لتحميل النقاش.");
  const {data,error}=await client.from("work_comments").select("id,user_id,work_id,comment_text,status,created_at").eq("work_id",key).eq("status","visible").order("created_at",{ascending:false}).order("id",{ascending:false}).range(0,199);
  if(error)throw error;
  return attachCommentProfiles(data||[]);
}
async function submitComment(workId,commentText) {
  await requireReady();if(!user)throw accountRequired("سجّل الدخول للمشاركة في النقاش.");
  const key=String(workId??"").trim();if(!key)throw new Error("تعذر تحديد العمل الذي تريد التعليق عليه.");
  const body=String(commentText||"").trim();if(body.length<2||body.length>1000)throw new Error("التعليق يجب أن يكون بين حرفين و1000 حرف.");
  const {data,error}=await client.from("work_comments").insert({user_id:user.id,work_id:key,comment_text:body,status:"visible"}).select("id").single();
  if(error)throw error;return data;
}
async function getCommentQueue() {
  await requireReady();if(!(await isAdmin()))throw new Error("هذه الصفحة مخصصة للإدارة.");
  const rows=[];let from=0,batch=500;
  while(true){
    const {data,error}=await client.from("work_comments").select("id,user_id,work_id,comment_text,status,created_at").order("created_at",{ascending:false}).order("id",{ascending:false}).range(from,from+batch-1);
    if(error)throw error;
    rows.push(...(data||[]));
    if(!data||data.length<batch)break;
    from+=batch;
    if(from>=5000)break;
  }
  return attachCommentProfiles(rows);
}
async function deleteComment(id) {
  await requireReady();
  if(!user) throw accountRequired("سجّل الدخول لحذف تعليقك.");
  const rawId=String(id??"").trim();
  const commentNumber=Number(rawId);
  if(!rawId || rawId==="undefined" || rawId==="null" || !Number.isSafeInteger(commentNumber) || commentNumber<=0) {
    throw new Error("تعذر قراءة معرّف التعليق من البطاقة. أعد تحميل تفاصيل العمل ثم حاول مجدداً.");
  }
  const admin=await isAdmin();
  let query=client.from("work_comments").delete().eq("id",commentNumber);
  if(!admin) query=query.eq("user_id",user.id);
  const {data,error}=await query.select("id").maybeSingle();
  if(error) throw error;
  if(!data) throw new Error("لم يُحذف التعليق. تحقق من صلاحيات Supabase أو ملكية التعليق.");
  return true;
}async function getAllProgress() {
  await requireReady();
  const local=readLocal("loanime-progress",{});
  if(!user)return Object.values(local).sort((a,b)=>new Date(b.updated_at||0)-new Date(a.updated_at||0));
  const {data,error}=await client.from("work_progress").select("work_id,status,progress_value,progress_label,updated_at").eq("user_id",user.id).order("updated_at",{ascending:false}).limit(500);
  if(error){console.warn("LOANIME progress list unavailable; using local records:",error);return Object.values(local).sort((a,b)=>new Date(b.updated_at||0)-new Date(a.updated_at||0));}
  (data||[]).forEach(row=>{local[row.work_id]=row});
  localStorage.setItem("loanime-progress",JSON.stringify(local));
  return Object.values(local).sort((a,b)=>new Date(b.updated_at||0)-new Date(a.updated_at||0));
}


const COLLECTION_LOCAL_KEY="loanime-personal-collections";
function localCollections(){const rows=readLocal(COLLECTION_LOCAL_KEY,[]);return Array.isArray(rows)?rows:[];}
async function getCollections(){
 await requireReady();if(!user)return localCollections();
 const {data,error}=await client.from("user_collections").select("id,user_id,name,description,cover_url,is_public,created_at,updated_at").eq("user_id",user.id).order("updated_at",{ascending:false}).limit(100);
 if(error)throw error;const ids=(data||[]).map(x=>x.id);let items=[];
 if(ids.length){const result=await client.from("user_collection_items").select("id,collection_id,work_id,work_data,created_at").in("collection_id",ids).order("created_at",{ascending:false});if(result.error)throw result.error;items=result.data||[];}
 return (data||[]).map(row=>({...row,items:items.filter(item=>item.collection_id===row.id)}));
}
async function getPublicCollections(profileId){
 await requireReady();const id=String(profileId||"").trim();if(!id)return [];
 const {data,error}=await client.from("user_collections").select("id,user_id,name,description,cover_url,is_public,created_at,updated_at").eq("user_id",id).eq("is_public",true).order("updated_at",{ascending:false}).limit(100);
 if(error)throw error;const ids=(data||[]).map(x=>x.id);let items=[];
 if(ids.length){const result=await client.from("user_collection_items").select("id,collection_id,work_id,work_data,created_at").in("collection_id",ids).order("created_at",{ascending:false});if(result.error)throw result.error;items=result.data||[];}
 return (data||[]).map(row=>({...row,items:items.filter(item=>item.collection_id===row.id)}));
}
async function createCollection(values={}){
 await requireReady();if(!user)throw accountRequired("سجّل الدخول لإنشاء مجموعات متزامنة.");
 const name=String(values.name||"").trim().slice(0,40);if(name.length<2)throw new Error("اسم المجموعة يجب أن يكون حرفين على الأقل.");
 const payload={user_id:user.id,name,description:String(values.description||"").trim().slice(0,180),cover_url:String(values.cover_url||"").trim().slice(0,700),is_public:values.is_public===true,updated_at:new Date().toISOString()};
 const {data,error}=await client.from("user_collections").insert(payload).select("id,user_id,name,description,cover_url,is_public,created_at,updated_at").single();
 if(error)throw error;emit();return {...data,items:[]};
}
async function updateCollection(id,values={}){
 await requireReady();if(!user)throw accountRequired("سجّل الدخول أولاً.");const payload={updated_at:new Date().toISOString()};
 if(values.name!==undefined){const name=String(values.name||"").trim().slice(0,40);if(name.length<2)throw new Error("اسم المجموعة يجب أن يكون حرفين على الأقل.");payload.name=name;}
 if(values.description!==undefined)payload.description=String(values.description||"").trim().slice(0,180);
 if(values.cover_url!==undefined)payload.cover_url=String(values.cover_url||"").trim().slice(0,700);
 if(values.is_public!==undefined)payload.is_public=!!values.is_public;
 const {data,error}=await client.from("user_collections").update(payload).eq("id",id).eq("user_id",user.id).select("id,user_id,name,description,cover_url,is_public,created_at,updated_at").single();
 if(error)throw error;emit();return data;
}
async function deleteCollection(id){await requireReady();if(!user)throw accountRequired("سجّل الدخول أولاً.");const {error}=await client.from("user_collections").delete().eq("id",id).eq("user_id",user.id);if(error)throw error;emit();return true;}
async function uploadCollectionCover(file){
 await requireReady();if(!user)throw accountRequired("سجّل الدخول أولاً.");
 if(!(file instanceof File)||!file.type.startsWith("image/"))throw new Error("الملف المختار ليس صورة صالحة.");
 if(file.size>4*1024*1024)throw new Error("حجم الصورة يجب ألا يتجاوز 4 ميجابايت.");
 const ext=({ "image/jpeg":"jpg","image/png":"png","image/webp":"webp","image/gif":"gif","image/avif":"avif" })[file.type];
 if(!ext)throw new Error("الصيغ المدعومة: JPG وPNG وWebP وGIF وAVIF.");
 const path=user.id+"/"+crypto.randomUUID()+"."+ext;
 const {data,error}=await client.storage.from("collection-covers").upload(path,file,{upsert:false,contentType:file.type,cacheControl:"3600"});
 if(error)throw error;
 return client.storage.from("collection-covers").getPublicUrl(data.path).data.publicUrl;
}
async function addToCollection(collectionId,workId,workData={}){
 await requireReady();if(!user)throw accountRequired("سجّل الدخول لإضافة الأعمال إلى مجموعاتك.");const id=String(workId||"").trim();if(!id)throw new Error("معرّف العمل غير صحيح.");
 const {data:owner,error:ownerError}=await client.from("user_collections").select("id").eq("id",collectionId).eq("user_id",user.id).maybeSingle();
 if(ownerError)throw ownerError;if(!owner)throw new Error("هذه المجموعة غير متاحة لحسابك.");
 const metadata={title:String(workData.title||"").slice(0,180),titleAr:String(workData.titleAr||workData.title||"").slice(0,180),image:/^https?:\/\//i.test(String(workData.image||""))?String(workData.image).slice(0,700):"",type:String(workData.type||"").slice(0,30),kitsuId:String(workData.kitsuId||"").slice(0,30),anilistId:String(workData.anilistId||"").slice(0,30),url:String(workData.url||"").slice(0,300)};
 const {error}=await client.from("user_collection_items").upsert({collection_id:collectionId,work_id:id,work_data:metadata},{onConflict:"collection_id,work_id"});if(error)throw error;
 await client.from("user_collections").update({updated_at:new Date().toISOString()}).eq("id",collectionId).eq("user_id",user.id);emit();return true;
}
async function removeFromCollection(collectionId,workId){
 await requireReady();if(!user)throw accountRequired("سجّل الدخول أولاً.");const {data:owner,error:ownerError}=await client.from("user_collections").select("id").eq("id",collectionId).eq("user_id",user.id).maybeSingle();
 if(ownerError)throw ownerError;if(!owner)throw new Error("هذه المجموعة غير متاحة لحسابك.");
 const {error}=await client.from("user_collection_items").delete().eq("collection_id",collectionId).eq("work_id",String(workId));if(error)throw error;emit();return true;
}

window.LOANIME_CLOUD = {
  ready: initPromise,
  isSignedIn: async () => { await requireReady(); return !!user; },
  requestSignIn, signIn, signUp, resetPasswordForEmail,
  getSavedIds, getRatings, toggleSaved, removeSaved, setRating,
  getProfile, updateProfile, getFavoriteIds, toggleFavorite, isAdmin, getReviews, submitReview, getPublicProfile, getMemberReviews, getMemberActivity, getModerationQueue, moderateReview, deleteReview,
  getCatalog, saveCatalogItem, deleteCatalogItem, getProgress, getAllProgress, saveProgress, deleteProgress, followMember, unfollowMember, getFollowInfo, getComments, submitComment, getCommentQueue, deleteComment,
  getCollections, getPublicCollections, createCollection, updateCollection, deleteCollection, addToCollection, removeFromCollection, uploadCollectionCover
};
