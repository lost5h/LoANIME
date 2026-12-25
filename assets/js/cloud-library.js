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
  if (user) await migrateLocalData();
  client.auth.onAuthStateChange((_event, session) => {
    user = session?.user || null;
    emit();
  });
}
initPromise = initialize();

async function requireReady() { await initPromise; }
async function getSavedIds() {
  await requireReady();
  if (!user) return localSaved();
  const { data, error } = await client.from("user_library").select("work_id").eq("user_id", user.id).eq("status", "saved");
  if (error) throw error;
  return (data || []).map(row => row.work_id);
}
async function getRatings() {
  await requireReady();
  if (!user) return localRatings();
  const { data, error } = await client.from("user_ratings").select("work_id,rating").eq("user_id", user.id);
  if (error) throw error;
  return Object.fromEntries((data || []).map(row => [row.work_id, row.rating]));
}
async function toggleSaved(workId) {
  await requireReady();
  if (!user) {
    const list = localSaved();
    const exists = list.includes(workId);
    const next = exists ? list.filter(id => id !== workId) : [...list, workId];
    localStorage.setItem("loanime-work-saved", JSON.stringify(next));
    return !exists;
  }
  const { data, error } = await client.from("user_library").select("id").eq("user_id", user.id).eq("work_id", workId).eq("status", "saved").maybeSingle();
  if (error) throw error;
  if (data) {
    const result = await client.from("user_library").delete().eq("user_id", user.id).eq("work_id", workId).eq("status", "saved");
    if (result.error) throw result.error;
    return false;
  }
  const result = await client.from("user_library").upsert({ user_id: user.id, work_id: workId, status: "saved" }, { onConflict: "user_id,work_id" });
  if (result.error) throw result.error;
  return true;
}
async function removeSaved(workId) {
  await requireReady();
  if (!user) {
    localStorage.setItem("loanime-work-saved", JSON.stringify(localSaved().filter(id => id !== workId)));
    return;
  }
  const { error } = await client.from("user_library").delete().eq("user_id", user.id).eq("work_id", workId).eq("status", "saved");
  if (error) throw error;
}
async function setRating(workId, rating) {
  await requireReady();
  const value = Number(rating);
  if (!Number.isInteger(value) || value < 1 || value > 10) throw new Error("التقييم يجب أن يكون من 1 إلى 10.");
  if (!user) {
    const all = localRatings();
    all[workId] = value;
    localStorage.setItem("loanime-ratings", JSON.stringify(all));
    return;
  }
  const { error } = await client.from("user_ratings").upsert({ user_id: user.id, work_id: workId, rating: value }, { onConflict: "user_id,work_id" });
  if (error) throw error;
}
window.LOANIME_CLOUD = {
  ready: initPromise,
  isSignedIn: async () => { await requireReady(); return !!user; },
  getSavedIds, getRatings, toggleSaved, removeSaved, setRating
};
