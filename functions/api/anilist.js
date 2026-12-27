const API='https://graphql.anilist.co';
export async function onRequestPost({request}) {
 const json=(body,status=200,headers={})=>new Response(JSON.stringify(body),{status,headers:{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store',...headers}});
 let body;try{body=await request.json()}catch{return json({errors:[{message:'Invalid JSON'}]},400)}
 const query=typeof body?.query==='string'?body.query:'';const variables=body?.variables&&typeof body.variables==='object'?body.variables:{};
 if(!query||query.length>12000)return json({errors:[{message:'Invalid AniList query'}]},400);
 let lastStatus=502,lastBody='';
 for(let attempt=0;attempt<4;attempt++){
  try{
   const response=await fetch(API,{method:'POST',headers:{'Content-Type':'application/json','Accept':'application/json','User-Agent':'Mozilla/5.0 (compatible; LOANIME/1.0; +https://loanime.pages.dev)','Referer':'https://anilist.co/','Origin':'https://anilist.co'},body:JSON.stringify({query,variables})});
   lastStatus=response.status;lastBody=await response.text();
   if(response.ok)return new Response(lastBody,{status:200,headers:{'Content-Type':'application/json; charset=utf-8','Cache-Control':'public, max-age=120, s-maxage=300'}});
   if([403,429,500,502,503,504].includes(response.status)&&attempt<3){await new Promise(resolve=>setTimeout(resolve,700*(attempt+1)));continue}
   return json({errors:[{message:response.status===403?'AniList denied the request (403). Please retry shortly.':'AniList request failed ('+response.status+')'}],upstreamStatus:response.status,detail:lastBody.slice(0,500)},502,{'Retry-After':'3'});
  }catch(error){lastBody=String(error?.message||error);if(attempt<3){await new Promise(resolve=>setTimeout(resolve,600*(attempt+1)));continue}}
 }
 return json({errors:[{message:'AniList connection failed after retries',detail:lastBody.slice(0,500)}],upstreamStatus:lastStatus},502,{'Retry-After':'3'});
}