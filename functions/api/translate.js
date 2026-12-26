export async function onRequestPost({ request, env }) {
  const json = (body, status = 200) => new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" }
  });
  if (!env.DEEPL_API_KEY) return json({ error: "Missing DEEPL_API_KEY secret" }, 503);
  let body;
  try { body = await request.json(); } catch { return json({ error: "Invalid JSON" }, 400); }
  const texts = body?.texts;
  if (!Array.isArray(texts) || texts.length < 1 || texts.length > 40 ||
      texts.some(t => typeof t !== "string" || !t.trim() || t.length > 5000)) {
    return json({ error: "Provide 1–40 text strings, each up to 5000 characters." }, 400);
  }
  const params = new URLSearchParams();
  const targetLang = body?.targetLang === "EN" ? "EN" : "AR";
  params.set("target_lang", targetLang);
  params.set("preserve_formatting", "1");
  for (const text of texts) params.append("text", text);
  try {
    const upstream = await fetch("https://api-free.deepl.com/v2/translate", {
      method: "POST",
      headers: {
        "Authorization": `DeepL-Auth-Key ${env.DEEPL_API_KEY}`,
        "Content-Type": "application/x-www-form-urlencoded"
      },
      body: params.toString()
    });
    const payload = await upstream.json();
    if (!upstream.ok) {
      return json({ error: "DeepL request failed", status: upstream.status }, upstream.status === 429 ? 429 : 502);
    }
    if (!Array.isArray(payload.translations)) return json({ error: "Unexpected DeepL response" }, 502);
    return json({ translations: payload.translations.map(item => ({ text: item.text })) });
  } catch {
    return json({ error: "Unable to reach DeepL" }, 502);
  }
}