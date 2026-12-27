const API='https://graphql.anilist.co';
let queue=Promise.resolve();
let lastUpstreamFinishedAt=0;
const sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms));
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
 if(cache){const hit=await cache.match(cacheKey);if(hit)return new Response(hit.body,{status:200,headers:{'Content-Type':'application/json; charset=utf-8','X-LOANIME-Cache':'HIT','Cache-Control':'public, max-age=300'}})}
 let release;const previous=queue;queue=new Promise(resolve=>release=resolve);await previous;
 try{
  if(cache){const queuedHit=await cache.match(cacheKey);if(queuedHit)return new Response(queuedHit.body,{status:200,headers:{'Content-Type':'application/json; charset=utf-8','X-LOANIME-Cache':'HIT','Cache-Control':'public, max-age=300'}})}
  let response,raw='';
  for(let attempt=0;attempt<3;attempt++){
   const gap=Math.max(0,1800-(Date.now()-lastUpstreamFinishedAt));if(gap)await sleep(gap);
   try{
    response=await fetch(API,{method:'POST',headers:{'Content-Type':'application/json','Accept':'application/json','User-Agent':'LOANIME/1.0 (https://loanime.pages.dev)'},body:JSON.stringify({query,variables})});
    raw=await response.text();
   }catch(error){
    if(attempt===2)throw error;
    await sleep(1500*(attempt+1));continue;
   }
   lastUpstreamFinishedAt=Date.now();
   if(response.ok)break;
   if((response.status===429||response.status===403)&&attempt<2){
    const retryHeader=Number(response.headers.get('Retry-After'));
    const delay=Number.isFinite(retryHeader)&&retryHeader>0?Math.min(12000,retryHeader*1000):response.status===429?3500*(attempt+1):5000*(attempt+1);
    await sleep(delay);continue;
   }
   return json({errors:[{message:'AniList upstream HTTP '+response.status}],upstreamStatus:response.status},502);
  }
  if(!response?.ok)return json({errors:[{message:'AniList is temporarily unavailable after retrying.'}],upstreamStatus:response?.status||0},502);
  let parsed;try{parsed=JSON.parse(raw)}catch{return json({errors:[{message:'Invalid AniList response'}]},502)}
  if(parsed.errors?.length)return json(parsed,200);
  const result=new Response(JSON.stringify(parsed),{status:200,headers:{'Content-Type':'application/json; charset=utf-8','Cache-Control':'public, max-age=21600','X-LOANIME-Cache':'MISS'}});
  if(cache)await cache.put(cacheKey,result.clone());
  return result;
 }catch(error){return json({errors:[{message:'AniList connection failed: '+String(error?.message||error)}]},502)}
 finally{release()}
}