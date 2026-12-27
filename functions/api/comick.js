const BASE='https://api.comick.dev';
const json=(data,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'public, max-age=300, s-maxage=900'}});
function safe(value,max=120){return String(value||'').trim().slice(0,max)}
export async function onRequestGet({request}){
 const u=new URL(request.url),mode=u.searchParams.get('mode')||'search',query=safe(u.searchParams.get('query'),100),slug=safe(u.searchParams.get('slug'),160),page=Math.max(1,Math.min(50,Number(u.searchParams.get('page')||1))),limit=Math.max(1,Math.min(30,Number(u.searchParams.get('limit')||20))),origin=u.searchParams.get('origin')||'all',sortRaw=u.searchParams.get('sort')||'followedCount';
 if(mode==='details'&&slug&&/^[\w-]+$/.test(slug)){
  try{
   const response=await fetch(BASE+'/comic/'+encodeURIComponent(slug)+'?tachiyomi=true',{headers:{Accept:'application/json','User-Agent':'Mozilla/5.0 (compatible; LOANIME/2.0; +https://loanime.pages.dev/)'}});
   const raw=await response.text();let data;try{data=raw?JSON.parse(raw):{}}catch{data={message:raw.slice(0,200)}}
   if(!response.ok)return json({error:'Comick upstream HTTP '+response.status,message:data.message||data.error||'Catalog details unavailable'},response.status===404?404:502);
   return json({data:[],raw:data});
  }catch(error){return json({error:'Comick request failed',message:error.message},502)}
 }
 if(mode!=='search')return json({error:'Invalid Comick request'},400);
 const sort=sortRaw==='createdAt'?'created_at':sortRaw==='updatedAt'?'uploaded':sortRaw==='followedCount'?'user_follow_count':'view';
 const params=new URLSearchParams({type:'comic',page:String(page),limit:String(limit),sort,tachiyomi:'true',showall:'true'});
 if(query)params.set('q',query);
 try{
  let response=await fetch(BASE+'/v1.0/search/?'+params.toString(),{headers:{Accept:'application/json','User-Agent':'LOANIME/2.0'}});
  let raw=await response.text(),payload;try{payload=raw?JSON.parse(raw):{}}catch{payload={message:raw.slice(0,200)}}
  if(!response.ok&&response.status!==429&&response.status!==503){
   const fallback=new URLSearchParams({type:'comic',page:String(page),limit:String(limit),sort:'view',showall:'true',tachiyomi:'true'});
   if(query)fallback.set('q',query);
   response=await fetch(BASE+'/v1.0/search/?'+fallback.toString(),{headers:{Accept:'application/json','User-Agent':'LOANIME/2.0'}});
   raw=await response.text();try{payload=raw?JSON.parse(raw):{}}catch{payload={message:raw.slice(0,200)}}
  }
  if(!response.ok)return json({error:'Comick upstream HTTP '+response.status,message:payload.message||payload.error||'Catalog search unavailable'},502);
  let rawRows=Array.isArray(payload)?payload:(Array.isArray(payload.data)?payload.data:Array.isArray(payload.data?.results)?payload.data.results:Array.isArray(payload.results)?payload.results:Array.isArray(payload.comics)?payload.comics:[]);
  if(!rawRows.length&&sort!=='view'&&response.ok){
   const fallback=new URLSearchParams({type:'comic',page:String(page),limit:String(limit),sort:'view',showall:'true',tachiyomi:'true'});if(query)fallback.set('q',query);
   const retry=await fetch(BASE+'/v1.0/search/?'+fallback.toString(),{headers:{Accept:'application/json','User-Agent':'LOANIME/2.0'}});
   if(retry.ok){const retryRaw=await retry.text();let retryPayload={};try{retryPayload=retryRaw?JSON.parse(retryRaw):{}}catch{};rawRows=Array.isArray(retryPayload)?retryPayload:(Array.isArray(retryPayload.data)?retryPayload.data:Array.isArray(retryPayload.results)?retryPayload.results:Array.isArray(retryPayload.comics)?retryPayload.comics:[])}
  }
  const all=rawRows.map(x=>x?.comic||x).filter(Boolean);
  const rows=all.filter(x=>{
   const country=String(x.country||x.country_code||x.countryOfOrigin||'').toLowerCase();
   if(!country)return true;
   return origin==='ko'?country==='kr':origin==='zh'?country==='cn':['kr','cn'].includes(country);
  });
  return json({data:rows,meta:{page,limit,hasNextPage:rawRows.length>=limit,sourceCount:rawRows.length,returnedCount:rows.length}});
 }catch(error){return json({error:'Comick request failed',message:error.message},502)}
}
