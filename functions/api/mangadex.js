const API='https://api.mangadex.org/manga';
export async function onRequestGet({request}) {
 const incoming=new URL(request.url),id=incoming.searchParams.get('id'),target=new URL(id?API+'/'+encodeURIComponent(id):API);
 const allowed=['limit','offset','title','includes[]','contentRating[]','originalLanguage[]','order[followedCount]','order[createdAt]','order[updatedAt]'];
 for(const key of allowed) for(const value of incoming.searchParams.getAll(key)) target.searchParams.append(key,value);
 if(!target.searchParams.has('limit'))target.searchParams.set('limit','20');
 try {
  const response=await fetch(target.toString(),{headers:{Accept:'application/json','User-Agent':'LOANIME/1.0 (catalog)'}});
  const body=await response.text();
  return new Response(body,{status:response.status,headers:{'Content-Type':response.headers.get('Content-Type')||'application/json','Cache-Control':response.ok?'public, max-age=180, s-maxage=300':'no-store','Access-Control-Allow-Origin':'*'}});
 } catch(error) {
  return Response.json({error:'MangaDex upstream request failed',message:error.message},{status:502,headers:{'Cache-Control':'no-store'}});
 }
}
