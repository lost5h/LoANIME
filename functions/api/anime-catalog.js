export async function onRequestPost({request}) {
  try {
    const input = await request.json();
    const page = Math.max(1, Math.min(500, Number(input.page) || 1));
    const sortMap = {
      popular: "POPULARITY_DESC",
      trending: "TRENDING_DESC",
      score: "SCORE_DESC",
      airing: "POPULARITY_DESC",
      upcoming: "START_DATE"
    };
    const sort = sortMap[input.sort] || "POPULARITY_DESC";
    const search = typeof input.search === "string" ? input.search.trim().slice(0, 100) : "";
    const state = input.sort === "airing" ? ", status: RELEASING" :
      input.sort === "upcoming" ? ", status: NOT_YET_RELEASED" : "";
    const gql = `query ($page: Int, $search: String) {
      Page(page: $page, perPage: 50) {
        pageInfo { currentPage hasNextPage total }
        media(type: ANIME, isAdult: false, search: $search, sort: ${sort}${state}) {
          id idMal title { romaji english native }
          coverImage { extraLarge large } averageScore popularity
          episodes format status seasonYear genres
        }
      }
    }`;
    const keyUrl = new URL(request.url);
    keyUrl.search = new URLSearchParams({page:String(page),sort,search}).toString();
    const cacheKey = new Request(keyUrl.toString(), {method:"GET"});
    const cache = caches.default;
    const cached = await cache.match(cacheKey);
    if (cached) return cached;
    const upstream = await fetch("https://graphql.anilist.co", {
      method:"POST",
      headers:{"content-type":"application/json","accept":"application/json"},
      body:JSON.stringify({query:gql,variables:{page,search:search||null}})
    });
    const body = await upstream.text();
    const response = new Response(body, {
      status:upstream.status,
      headers:{"content-type":"application/json; charset=utf-8","cache-control":upstream.ok?"public, max-age=21600":"no-store"}
    });
    if (upstream.ok) await cache.put(cacheKey, response.clone());
    return response;
  } catch (error) {
    return Response.json({error:"تعذر جلب مكتبة الأنمي حالياً."},{status:500});
  }
}