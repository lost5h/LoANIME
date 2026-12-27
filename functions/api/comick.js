const BASE='https://api.comick.dev';
const json=(data,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'public, max-age=300, s-maxage=900'}});
function safe(value,max=120){return String(value||'').trim().slice(0,max)}
async function searchCountry({query,page,limit,country,sort}){
 const p=new URLSearchParams({type:'comic',page:String(page),limit:String(limit),sort,tachiyomi:'true',t:'true'});
 if(query)p.set('q',query);
 if(country)p.set('country',country);
 const response=await fetch(BASE+'/v1.0/search?'+p.toString(),{headers:{Accept:'application/json','User-Agent':'LOANIME/2.0'}});
 const raw=await response.text();let data;try{data=raw?JSON.parse(raw):{}}catch{data={message:raw.slice(0,200)}}
 if(!response.ok)throw Object.assign(new Error(data.message||data.error||'Comick HTTP '+response.status),{status:response.status});
 return Array.isArray(data)?data:(data.data||data.results||data.comics||[]);
}
export async function onRequestGet({request}){
 const u=new URL(request.url),mode=u.searchParams.get('mode')||'search',query=safe(u.searchParams.get('query'),100),slug=safe(u.searchParams.get('slug'),160),page=Math.max(1,Math.min(200,Number(u.searchParams.get('page')||1))),limit=Math.max(1,Math.min(30,Number(u.searchParams.get('limit')||20))),origin=u.searchParams.get('origin')||'all',sortRaw=u.searchParams.get('sort')||'followedCount';
 if(mode==='details'&&slug&&/^[\w-]+$/.test(slug)){
  try{
   const response=await fetch(BASE+'/comic/'+encodeURIComponent(slug)+'?tachiyomi=true',{headers:{Accept:'application/json','User-Agent':'LOANIME/2.0'}});
   const raw=await response.text();let data;try{data=raw?JSON.parse(raw):{}}catch{data={message:raw.slice(0,200)}}
   if(!response.ok)return json({error:'Comick upstream HTTP '+response.status,message:data.message||data.error||'Catalog details unavailable'},response.status===404?404:502);
   return json({data:[],raw:data});
  }catch(error){return json({error:'Comick request failed',message:error.message},502)}
 }
 if(mode!=='search')return json({error:'Invalid Comick request'},400);
 const countries=origin==='ko'?['kr']:origin==='zh'?['cn']:['kr','cn'];
 const perCountry=Math.max(1,Math.ceil(limit/countries.length));
 const sort=sortRaw==='createdAt'?'created':sortRaw==='updatedAt'?'updated':'view';
 try{
  const batches=await Promise.all(countries.map(country=>searchCountry({query,page,limit:perCountry,country,sort})));
  const rows=batches.flat().filter(x=>x&&typeof x==='object');
  return json({data:rows,meta:{page,limit,countries,hasNextPage:batches.some(x=>x.length>=perCountry)}});
 }catch(error){return json({error:'Comick request failed',message:error.message,status:error.status||502},502)}
}
