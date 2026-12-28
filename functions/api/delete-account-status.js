export async function onRequestGet({env}) {
  const configured = {
    SUPABASE_URL: Boolean(String(env.SUPABASE_URL || "").trim()),
    SUPABASE_SERVICE_ROLE_KEY: Boolean(String(env.SUPABASE_SERVICE_ROLE_KEY || "").trim())
  };
  return new Response(JSON.stringify({
    configured,
    ready: configured.SUPABASE_URL && configured.SUPABASE_SERVICE_ROLE_KEY,
    branch: env.CF_PAGES_BRANCH || null
  }), {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store"
    }
  });
}
