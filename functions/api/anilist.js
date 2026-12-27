const API='https://graphql.anilist.co';
export async function onRequestPost({request}) {
 const json=(body,status=200,headers={})=>new Response(JSON.stringify(body),{status,headers:{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store',...headers}});
 let body;try{body=await request.json()}catch{return json({errors:[{message:'Invalid JSON'}]},400)}
 const query=typeof body?.query==='string'?body.query:'';const variables=body?.variables&&typeof body.variables==='object'?body.variables:{};
 if(!query||query.length>12000)return json({errors:[{message:'Invalid AniList query'}]},400);
 for(let attempt=0;attempt<4;attempt++){
  try{
   const response=await fetch(API,{method:'POST',headers:{'Content-Type':'application/json','Accept':'application/json'},body:JSON.stringify({query,variables})});
   const text=await response.text();
   if(response.status===429||response.status>=500){if(attempt<3){await new Promise(resolve=>setTimeout(resolve,500*(attempt+1)));continue}return json({errors:[{message:'AniList is temporarily unavailable'}]},503,{'Retry-After':'3'})}
   return new Response(text,{status:response.status,headers:{'Content-Type':'application/json; charset=utf-8','Cache-Control':response.ok?'public, max-age=120, s-maxage=300':'no-store','Access-Control-Allow-Origin':'*'}});
  }catch(error){if(attempt===3)return json({errors:[{message:'AniList connection failed',detail:String(error?.message||error)}]},502);await new Promise(resolve=>setTimeout(resolve,500*(attempt+1)))}
 }
 return json({errors:[{message:'AniList unavailable'}]},503);
}