const API='https://graphql.anilist.co';
let queue=Promise.resolve();
let blockedUntil=0;
let blockedStatus=0;
let lastUpstreamAt=0;
async function digest(value){
 const bytes=new TextEncoder().encode(value);
 const hash=await crypto.subtle.digest('SHA-256',bytes);
 return [...new Uint8Array(hash)].map(x=>x.toString(16).padStart(2,'0')).join('');
}
export async function onRequestPost({request}){
 const json=(body,status=200,headers={})=>new Response(JSON.stringify(body),{status,headers:{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store',...headers}});
 let body;try{body=await request.json()}catch{return json({errors:[{message:'Invalid JSON'}]},400)}
 const query=typeof body?.query==='string'?body.query:'';
 const variables=body?.variables&&typeof body.variables==='object'?body.variables:{};
 if(!query||query.length>12000)return json({errors:[{message:'Invalid AniList query'}]},400);
 const key=await digest(JSON.stringify({query,variables}));
 const cacheKey=new Request(new URL('/__anilist_cache/'+key,request.url).toString(),{method:'GET'});
 const cache=typeof caches!=='undefined'?caches.default:null;
 if(cache){const hit=await cache.match(cacheKey);if(hit)return new Response(hit.body,{status:200,headers:{'Content-Type':'application/json; charset=utf-8','X-LOANIME-Cache':'HIT','Cache-Control':'public, max-age=60'}})}
 if(Date.now()<blockedUntil)return json({errors:[{message:blockedStatus===403?'AniList is temporarily denying requests. Please retry later.':'AniList rate limit reached. Please retry later.'}],upstreamStatus:blockedStatus,cooldownMs:blockedUntil-Date.now()},503,{'Retry-After':String(Math.max(5,Math.ceil((blockedUntil-Date.now())/1000)))});
 let release;const previous=queue;queue=new Promise(resolve=>release=resolve);await previous;
 try{
  if(cache){const queuedHit=await cache.match(cacheKey);if(queuedHit)return new Response(queuedHit.body,{status:200,headers:{'Content-Type':'application/json; charset=utf-8','X-LOANIME-Cache':'HIT','Cache-Control':'public, max-age=60'}})}
  if(Date.now()<blockedUntil)return json({errors:[{message:'AniList temporary cooldown'}],upstreamStatus:blockedStatus},503,{'Retry-After':'15'});
  const wait=Math.max(0,1100-(Date.now()-lastUpstreamAt));if(wait)await new Promise(resolve=>setTimeout(resolve,wait));lastUpstreamAt=Date.now();
  const response=await fetch(API,{method:'POST',headers:{'Content-Type':'application/json','Accept':'application/json','User-Agent':'LOANIME/1.0 (https://loanime.pages.dev)'},body:JSON.stringify({query,variables})});
  const raw=await response.text();
  if(response.status===429||response.status===403){blockedStatus=response.status;blockedUntil=Date.now()+(response.status===403?120000:20000);return json({errors:[{message:response.status===403?'AniList denied this request (403).':'AniList rate limit reached (429).'}],upstreamStatus:response.status,cooldownMs:blockedUntil-Date.now()},503,{'Retry-After':String(response.status===403?120:20)})}
  if(!response.ok)return json({errors:[{message:'AniList upstream HTTP '+response.status}],upstreamStatus:response.status},502);
  let parsed;try{parsed=JSON.parse(raw)}catch{return json({errors:[{message:'Invalid AniList response'}]},502)}
  if(parsed.errors?.length)return json(parsed,200);
  const result=new Response(JSON.stringify(parsed),{status:200,headers:{'Content-Type':'application/json; charset=utf-8','Cache-Control':'public, max-age=300','X-LOANIME-Cache':'MISS'}});
  if(cache)await cache.put(cacheKey,result.clone());
  return result;
 }catch(error){return json({errors:[{message:'AniList connection failed: '+String(error?.message||error)}]},502)}
 finally{release()}
}