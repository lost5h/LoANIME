const BASE='https://api.comick.dev';
const json=(data,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'public, max-age=300, s-maxage=900'}});
function safe(value,max=120){return String(value||'').trim().slice(0,max)}
export async function onRequestGet({request}){
 const u=new URL(request.url),mode=u.searchParams.get('mode')||'search',q=safe(u.searchParams.get('query'),100),slug=safe(u.searchParams.get('slug'),160),page=Math.max(1,Math.min(200,Number(u.searchParams.get('page')||1))),limit=Math.max(1,Math.min(30,Number(u.searchParams.get('limit')||20))),origin=u.searchParams.get('origin')||'all';
 let path='';
 if(mode==='search'){
  const p=new URLSearchParams({type:'comic',page:String(page),limit:String(limit),sort:'view',tachiyomi:'true',t:'true'});
  if(q)p.set('q',q);
  if(origin==='ko')p.set('country','kr');else if(origin==='zh')p.set('country','cn');
  path='/v1.0/search?'+p.toString();
 }else if(mode==='details'&&slug&&/^[\w-]+$/.test(slug)){
  path='/comic/'+encodeURIComponent(slug)+'?tachiyomi=true';
 }else return json({error:'Invalid Comick request'},400);
 try{
  const response=await fetch(BASE+path,{headers:{Accept:'application/json','User-Agent':'LOANIME/2.0'}});
  const raw=await response.text();let data;try{data=raw?JSON.parse(raw):{}}catch{data={message:raw.slice(0,200)}}
  if(!response.ok)return json({error:'Comick upstream HTTP '+response.status,message:data.message||data.error||'Catalog request failed'},response.status===404?404:502);
  const rows=Array.isArray(data)?data:(data.data||data.results||data.comics||[]);
  return json({data:rows,meta:data.meta||{},raw:mode==='details'?data:undefined});
 }catch(error){return json({error:'Comick request failed',message:error.message},502)}
}
