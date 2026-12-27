const API='https://graphql.anilist.co';
const sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms));
function json(body,status=200,headers={}){
 return new Response(JSON.stringify(body),{status,headers:{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store',...headers}});
}
function fallbackHash(value){
 let h1=0x811c9dc5,h2=0x01000193;
 for(let i=0;i<value.length;i++){h1=Math.imul(h1^value.charCodeAt(i),0x01000193);h2=Math.imul(h2+value.charCodeAt(i),0x85ebca6b);}
 return (h1>>>0).toString(16)+(h2>>>0).toString(16);
}
async function cacheKeyFor(value){
 try{
  if(typeof crypto!=='undefined'&&crypto.subtle){
   const digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(value));
   return [...new Uint8Array(digest)].map(x=>x.toString(16).padStart(2,'0')).join('');
  }
 }catch(error){console.warn('LOANIME AniList cache hash fallback:',error);}
 return fallbackHash(value);
}
export async function onRequestPost({request}){
 try{
  let body;
  try{body=await request.json()}catch{return json({errors:[{message:'Invalid JSON request.'}]},400);}
  const query=typeof body?.query==='string'?body.query:'';
  const variables=body?.variables&&typeof body.variables==='object'&&!Array.isArray(body.variables)?body.variables:{};
  if(!query||query.length>12000)return json({errors:[{message:'Invalid AniList query.'}]},400);
  const payload=JSON.stringify({query,variables});
  let cache=null,cacheRequest=null;
  try{
   cache=globalThis.caches?.default||null;
   if(cache){
    const key=await cacheKeyFor(payload);
    cacheRequest=new Request(new URL('/__loanime_anilist_cache/'+key,request.url).toString(),{method:'GET'});
    const hit=await cache.match(cacheRequest);
    if(hit)return new Response(hit.body,{status:200,headers:{'Content-Type':'application/json; charset=utf-8','Cache-Control':'public, max-age=300','X-LOANIME-Cache':'HIT'}});
   }
  }catch(error){console.warn('LOANIME AniList cache read skipped:',error);cache=null;cacheRequest=null;}
  let upstream,raw='';
  for(let attempt=0;attempt<3;attempt++){
   try{
    const controller=new AbortController();
    const timeout=setTimeout(()=>controller.abort(),18000);
    try{
     upstream=await fetch(API,{method:'POST',headers:{'Content-Type':'application/json','Accept':'application/json','User-Agent':'LOANIME/1.0'},body:payload,signal:controller.signal});
     raw=await upstream.text();
    }finally{clearTimeout(timeout);}
   }catch(error){
    if(attempt===2)return json({errors:[{message:'AniList connection failed: '+String(error?.message||error)}],code:'ANILIST_NETWORK_ERROR'},502);
    await sleep(1000*(attempt+1));
    continue;
   }
   if(upstream.ok)break;
   if((upstream.status===429||upstream.status===502||upstream.status===503)&&attempt<2){
    const retry=Number(upstream.headers.get('Retry-After'));
    await sleep(Number.isFinite(retry)&&retry>0?Math.min(8000,retry*1000):1200*(attempt+1));
    continue;
   }
   return json({errors:[{message:'AniList upstream HTTP '+upstream.status}],upstreamStatus:upstream.status,code:'ANILIST_UPSTREAM_ERROR'},502);
  }
  if(!upstream?.ok)return json({errors:[{message:'AniList is temporarily unavailable.'}],upstreamStatus:upstream?.status||0},502);
  let parsed;
  try{parsed=JSON.parse(raw)}catch{return json({errors:[{message:'AniList returned an invalid response.'}],code:'ANILIST_INVALID_RESPONSE'},502);}
  if(parsed.errors?.length)return json(parsed,200);
  const responseBody=JSON.stringify(parsed);
  if(cache&&cacheRequest){
   try{await cache.put(cacheRequest,new Response(responseBody,{status:200,headers:{'Content-Type':'application/json','Cache-Control':'public, max-age=21600'}}));}
   catch(error){console.warn('LOANIME AniList cache write skipped:',error);}
  }
  return new Response(responseBody,{status:200,headers:{'Content-Type':'application/json; charset=utf-8','Cache-Control':'public, max-age=300','X-LOANIME-Cache':'MISS'}});
 }catch(error){
  console.error('LOANIME AniList proxy fatal error:',error);
  return json({errors:[{message:'LOANIME AniList proxy error: '+String(error?.message||error)}],code:'LOANIME_PROXY_ERROR'},502);
 }
}