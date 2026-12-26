import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const config = window.LOANIME_SUPABASE_CONFIG || {};
const configured = config.url && config.anonKey &&
  !config.url.includes("YOUR_SUPABASE") &&
  !config.anonKey.includes("YOUR_SUPABASE");
const $ = (selector) => document.querySelector(selector);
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
function showAccount(user) {
  $("#recoveryState").hidden = true;
  authLayout.hidden = true;
  authLayout.style.display = "none";
  accountState.classList.add("show");
  const displayName = user.user_metadata?.display_name || user.email?.split("@")[0] || "عضو LOANIME";
  $("#publicProfileLink").href = "member.html?id=" + encodeURIComponent(user.id);
  $("#profileName").textContent = displayName;
  $("#profileEmail").textContent = user.email || "";
  $("#avatar").textContent = [...displayName][0]?.toUpperCase() || "L";
  $("#profileStatus").textContent = "تم تسجيل الدخول. بيانات الحساب مرتبطة بهذا المستخدم.";
  loadMemberProfile(user).catch(error => {
    console.error("LOANIME profile load failed:", error);
    $("#profileSaveMessage").textContent = "تعذر تحميل الملف الشخصي. تحقق من تحديث قاعدة البيانات.";
  });
}
async function loadMemberProfile(user) {
  if (!supabase || !user) return;
  const { data, error } = await supabase.from("profiles")
    .select("display_name,bio,avatar_url,role").eq("id", user.id).maybeSingle();
  if (error) throw error;
  const profile = data || {};
  $("#profileDisplayName").value = profile.display_name || user.user_metadata?.display_name || "";
  $("#profileBio").value = profile.bio || "";
  const fileInput = $("#profileAvatarFile");
  if (fileInput) fileInput.value = "";
  if (profile.avatar_url && /^https:\/\//i.test(profile.avatar_url)) {
    $("#avatar").innerHTML = '<img src="' + String(profile.avatar_url).replace(/&/g,"&amp;").replace(/"/g,"&quot;").replace(/</g,"&lt;") + '" alt="" style="display:block!important;width:100%!important;height:100%!important;object-fit:cover!important;object-position:50% 50%!important;border-radius:50%!important;max-width:none!important;margin:0!important;padding:0!important;border:0!important">';
  } else {
    $("#avatar").textContent = [...($("#profileDisplayName").value || "L")][0].toUpperCase();
  }
  $("#adminDashboardLink").hidden = profile.role !== "admin";
}
function showAuth() {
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
async function init() {
  if (!configured) {
    showMessage(message, "نظام الحسابات جاهز، لكنه يحتاج ربط مشروع Supabase أولاً. أضف Project URL و anon/public key في assets/js/supabase-config.js بعد إنشاء المشروع.", "error");
    $("#submitButton").disabled = true;
    return;
  }
  supabase = createClient(config.url, config.anonKey, {
    auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true }
  });
  const { data: { session } } = await supabase.auth.getSession();
  if (session?.user) showAccount(session.user);
  supabase.auth.onAuthStateChange((event, sessionNow) => {
    if (event === "PASSWORD_RECOVERY") { showRecovery(); return; }
    if (sessionNow?.user) showAccount(sessionNow.user);
    else showAuth();
  });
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
  const email = $("#email").value.trim();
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
      if (data.session) showAccount(data.user);
      else showMessage(message, "تم إنشاء طلب الحساب. افتح رسالة التأكيد التي أرسلناها إلى بريدك الإلكتروني، ثم عد لتسجيل الدخول.", "success");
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
    showMessage(target, "تم تحديث كلمة المرور بنجاح. يمكنك متابعة استخدام حسابك.", "success");
    if (data.user) setTimeout(() => showAccount(data.user), 900);
  } catch (error) {
    showMessage(target, readableError(error), "error");
  } finally {
    button.disabled = false;
    button.textContent = "حفظ كلمة المرور";
  }
});

const avatarFileInput = $("#profileAvatarFile");
const avatarPreviewWrap = $("#avatarPreviewWrap");
const avatarPreview = $("#avatarPreview");
let selectedAvatarPreviewUrl = "";
avatarFileInput?.addEventListener("change", () => {
  const file = avatarFileInput.files?.[0];
  if (selectedAvatarPreviewUrl) URL.revokeObjectURL(selectedAvatarPreviewUrl);
  selectedAvatarPreviewUrl = "";
  if (!file) { avatarPreviewWrap.hidden = true; return; }
  if (!["image/png","image/jpeg","image/webp","image/gif"].includes(file.type) || file.size > 5 * 1024 * 1024) {
    avatarFileInput.value = "";
    avatarPreviewWrap.hidden = true;
    $("#profileSaveMessage").textContent = "اختر صورة PNG أو JPG أو WEBP أو GIF بحجم لا يتجاوز 5 ميغابايت.";
    return;
  }
  selectedAvatarPreviewUrl = URL.createObjectURL(file);
  avatarPreview.src = selectedAvatarPreviewUrl;
  avatarPreviewWrap.hidden = false;
});
$("#saveProfile").addEventListener("click", async () => {
  if (!supabase) return;
  const button = $("#saveProfile"), target = $("#profileSaveMessage");
  const display_name = $("#profileDisplayName").value.trim();
  const bio = $("#profileBio").value.trim();
  const file = avatarFileInput?.files?.[0] || null;
  if (!display_name) { target.textContent = "اكتب اسماً ظاهراً أولاً."; return; }
  if (file && (!["image/png","image/jpeg","image/webp","image/gif"].includes(file.type) || file.size > 5 * 1024 * 1024)) {
    target.textContent = "اختر صورة PNG أو JPG أو WEBP أو GIF بحجم لا يتجاوز 5 ميغابايت."; return;
  }
  button.disabled = true; button.textContent = "جارٍ الحفظ..."; target.textContent = "";
  try {
    const { data: { user }, error: userError } = await supabase.auth.getUser();
    if (userError || !user) throw userError || new Error("انتهت جلسة الدخول. سجّل الدخول مجدداً.");
    let avatar_url = "";
    const { data: currentProfile, error: profileReadError } = await supabase.from("profiles")
      .select("avatar_url").eq("id", user.id).maybeSingle();
    if (profileReadError) throw profileReadError;
    avatar_url = currentProfile?.avatar_url || "";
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
    const { error } = await supabase.from("profiles").update({
      display_name, bio, avatar_url, updated_at: new Date().toISOString()
    }).eq("id", user.id);
    if (error) throw error;
    await supabase.auth.updateUser({ data: { display_name } });
    $("#profileName").textContent = display_name;
    if (avatar_url && /^https:\/\//i.test(avatar_url)) {
      $("#avatar").innerHTML = '<img src="' + avatar_url.replace(/&/g,"&amp;").replace(/"/g,"&quot;").replace(/</g,"&lt;") + '" alt="" style="display:block!important;width:100%!important;height:100%!important;object-fit:cover!important;object-position:50% 50%!important;border-radius:50%!important;max-width:none!important;margin:0!important;padding:0!important;border:0!important">';
    } else $("#avatar").textContent = [...display_name][0].toUpperCase();
    avatarFileInput.value = "";
    avatarPreviewWrap.hidden = true;
    if (selectedAvatarPreviewUrl) URL.revokeObjectURL(selectedAvatarPreviewUrl);
    selectedAvatarPreviewUrl = "";
    target.textContent = "تم تحديث ملفك الشخصي وحفظ الصورة.";
  } catch (error) {
    console.error("LOANIME profile update failed:", error);
    target.textContent = error.message || "تعذر حفظ الملف الشخصي.";
  } finally { button.disabled = false; button.textContent = "حفظ الملف الشخصي"; }
});
$("#signOut").addEventListener("click", async () => {
  if (!supabase) return;
  const { error } = await supabase.auth.signOut();
  if (error) showMessage($("#accountMessage"), readableError(error), "error");
});
init().catch(error => showMessage(message, readableError(error), "error"));
