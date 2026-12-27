const API='https://graphql.anilist.co';
let queue=Promise.resolve();
let lastRequestAt=0;
const sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms));
function json(body,status=200,headers={}){
 return new Response(JSON.stringify(body),{status,headers:{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store',...headers}});
}
function fallbackHash(value){
 let h=2166136261;
 for(let i=0;i<value.length;i++)h=Math.imul(h^value.charCodeAt(i),16777619);
 return (h>>>0).toString(16);
}
async function cacheKeyFor(value){
 try{
  if(globalThis.crypto?.subtle){
   const digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(value));
   return [...new Uint8Array(digest)].map(x=>x.toString(16).padStart(2,'0')).join('');
  }
 }catch(error){console.warn('AniList cache hash:',error);}
 return fallbackHash(value);
}
export async function onRequestPost({request}){
 try{
  let body;try{body=await request.json()}catch{return json({errors:[{message:'Invalid JSON request.'}]},400);}
  const query=typeof body?.query==='string'?body.query:'';
  const variables=body?.variables&&typeof body.variables==='object'&&!Array.isArray(body.variables)?body.variables:{};
  if(!query||query.length>12000)return json({errors:[{message:'Invalid AniList query.'}]},400);
  const payload=JSON.stringify({query,variables});
  let cache=null,cacheRequest=null;
  try{
   cache=globalThis.caches?.default||null;
   if(cache){
    const key=await cacheKeyFor(payload);
    cacheRequest=new Request(new URL('/__loanime_anilist_cache/'+key,request.url).toString());
    const hit=await cache.match(cacheRequest);
    if(hit)return new Response(hit.body,{status:200,headers:{'Content-Type':'application/json; charset=utf-8','Cache-Control':'public, max-age=300','X-LOANIME-Cache':'HIT'}});
   }
  }catch(error){console.warn('AniList cache read skipped:',error);cache=null;cacheRequest=null;}
  // Serialize requests within each Pages isolate. AniList is currently operating
  // with a reduced API rate limit, so keep a conservative gap between requests.
  let release;const previous=queue;queue=new Promise(resolve=>release=resolve);await previous;
  try{
   if(cache&&cacheRequest){
    try{const hit=await cache.match(cacheRequest);if(hit)return new Response(hit.body,{status:200,headers:{'Content-Type':'application/json; charset=utf-8','Cache-Control':'public, max-age=300','X-LOANIME-Cache':'HIT'}})}catch{}
   }
   let upstream,raw='';
   for(let attempt=0;attempt<3;attempt++){
    const wait=Math.max(0,2300-(Date.now()-lastRequestAt));
    if(wait)await sleep(wait);
    try{
     const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),20000);
     try{
      upstream=await fetch(API,{method:'POST',headers:{'Content-Type':'application/json','Accept':'application/json','User-Agent':'LOANIME/1.0'},body:payload,signal:controller.signal});
      raw=await upstream.text();
     }finally{clearTimeout(timeout);}
    }catch(error){
     lastRequestAt=Date.now();
     if(attempt===2)return json({errors:[{message:'AniList network request failed: '+String(error?.message||error)}],code:'ANILIST_NETWORK_ERROR'},502);
     await sleep(1500*(attempt+1));continue;
    }
    lastRequestAt=Date.now();
    if(upstream.ok)break;
    const status=upstream.status;
    if([429,500,502,503,504].includes(status)&&attempt<2){
     const retry=Number(upstream.headers.get('Retry-After'));
     const reset=Number(upstream.headers.get('X-RateLimit-Reset'));
     const resetWait=reset>0?Math.max(0,reset*1000-Date.now()):0;
     const delay=status===429?Math.min(65000,Math.max(retry>0?retry*1000:0,resetWait,12000)):1800*(attempt+1);
     await sleep(delay);continue;
    }
    let detail=raw.slice(0,500);
    try{const parsed=JSON.parse(raw);detail=(parsed.errors||[]).map(x=>x.message).filter(Boolean).join('; ')||detail;}catch{}
    return json({errors:[{message:'AniList upstream HTTP '+status+(detail?' — '+detail:'')}],upstreamStatus:status,code:'ANILIST_UPSTREAM_ERROR'},502);
   }
   if(!upstream?.ok)return json({errors:[{message:'AniList remained unavailable after retries.'}],upstreamStatus:upstream?.status||0},502);
   let parsed;try{parsed=JSON.parse(raw)}catch{return json({errors:[{message:'AniList returned invalid JSON.'}]},502);}
   if(parsed.errors?.length)return json(parsed,200);
   const result=new Response(JSON.stringify(parsed),{status:200,headers:{'Content-Type':'application/json; charset=utf-8','Cache-Control':'public, max-age=21600'}});
   if(cache&&cacheRequest){try{await cache.put(cacheRequest,result.clone())}catch(error){console.warn('AniList cache write skipped:',error);}}
   return new Response(result.body,{status:200,headers:{'Content-Type':'application/json; charset=utf-8','Cache-Control':'public, max-age=300','X-LOANIME-Cache':'MISS'}});
  }finally{release();}
 }catch(error){
  console.error('LOANIME AniList proxy fatal error:',error);
  return json({errors:[{message:'LOANIME proxy error: '+String(error?.message||error)}],code:'LOANIME_PROXY_ERROR'},502);
 }
}