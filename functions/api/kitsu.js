const BASE='https://kitsu.io/api/edge';
const json=(data,status=200,extra={})=>Response.json(data,{status,headers:{'Cache-Control':'public, max-age=300, s-maxage=900',...extra}});
const pickTitle=a=>({english:a.titles?.en||a.canonicalTitle||'',romaji:a.titles?.en_jp||a.canonicalTitle||'',native:a.titles?.ja_jp||''});
function normalize(resource,included=[]){
 const a=resource?.attributes||{},id=String(resource?.id||'');
 const mappings=included.filter(x=>x.type==='mappings'&&x.attributes).map(x=>x.attributes);
 const mediaType=resource?.type==='manga'?'manga':'anime';
 const mal=mappings.find(x=>x.externalSite==='myanimelist/'+mediaType)?.externalId||'';
 const ani=mappings.find(x=>x.externalSite==='anilist/'+mediaType)?.externalId||'';
 const cats=included.filter(x=>x.type==='categories'&&x.attributes).map(x=>x.attributes.title||x.attributes.slug).filter(Boolean);
 const score=Number(a.averageRating||0);
 return {id,idMal:mal,legacyId:ani?('anilist-'+ani):'',title:pickTitle(a),description:a.description||a.synopsis||'',coverImage:{extraLarge:a.posterImage?.large||a.posterImage?.original||'',large:a.posterImage?.medium||a.posterImage?.large||''},bannerImage:a.coverImage?.large||'',averageScore:Number.isFinite(score)?score:0,popularity:Number(a.userCount||0),seasonYear:Number((a.startDate||'').slice(0,4))||null,season:String(a.season||'').toUpperCase(),format:String(a.subtype||'').toUpperCase(),episodes:Number(a.episodeCount||0),chapters:Number(a.chapterCount||0),volumes:Number(a.volumeCount||0),duration:Number(a.episodeLength||0),favourites:Number(a.favoritesCount||0),status:a.status==='current'?'RELEASING':a.status==='upcoming'?'NOT_YET_RELEASED':a.status==='finished'?'FINISHED':a.status||'',startDate:a.startDate||null,endDate:a.endDate||null,ageRating:a.ageRating||'',genres:cats,slug:a.slug||''};
}
async function upstream(path,signal){
 const response=await fetch(BASE+path,{headers:{Accept:'application/vnd.api+json','Content-Type':'application/vnd.api+json','User-Agent':'LOANIME/2.0'},signal});
 const raw=await response.text();let data={};try{data=raw?JSON.parse(raw):{}}catch{}
 if(!response.ok)throw Object.assign(new Error(data.errors?.[0]?.detail||data.errors?.[0]?.title||'Kitsu HTTP '+response.status),{status:response.status});
 return data;
}
export async function onRequestGet({request}){
 const u=new URL(request.url),mode=u.searchParams.get('mode')||'collection',type=u.searchParams.get('type')||'anime',id=(u.searchParams.get('id')||'').trim(),page=Math.max(1,Math.min(100,Number(u.searchParams.get('page')||1))),limit=Math.max(1,Math.min(20,Number(u.searchParams.get('limit')||20))),query=(u.searchParams.get('query')||'').trim().slice(0,100),sort=u.searchParams.get('sort')||'popular';
 if(!['anime','manga'].includes(type))return json({error:'Invalid Kitsu resource type'},400);
 if(mode==='details'&&!/^\d{1,12}$/.test(id))return json({error:'Invalid Kitsu id'},400);
 if(mode==='relations'&&!/^\d{1,12}$/.test(id))return json({error:'Invalid Kitsu id'},400);
 try{
  let path='',payload;
  if(mode==='mapping'){
   if(!/^\d{1,12}$/.test(id))return json({error:'Invalid external id'},400);
   const site=u.searchParams.get('site')==='myanimelist/'+type?'myanimelist/'+type:'anilist/'+type;
   const params=new URLSearchParams({ 'filter[externalSite]':site,'filter[externalId]':id,include:'item' });
   payload=await upstream('/mappings?'+params.toString());
   const included=payload.included||[];
   const itemRef=(payload.data||[]).map(x=>x.relationships?.item?.data).find(Boolean);
   const item=itemRef?included.find(x=>x.type==='anime'&&String(x.id)===String(itemRef.id)):null;
   if(!item)return json({data:null},404);
   const include=type==='anime'?'mappings,categories,mediaRelationships.source,mediaRelationships.destination':'mappings,categories';
   const all=await upstream('/'+type+'/'+encodeURIComponent(item.id)+'?include='+include);
   return json({data:normalize(all.data,all.included||[]),mappings:(all.included||[]).filter(x=>x.type==='mappings').map(x=>x.attributes||{}),relations:[]});
  }
  if(mode==='details'||mode==='relations'){
   const include='mappings,categories,mediaRelationships.source,mediaRelationships.destination';
   const rootPayload=await upstream('/'+type+'/'+encodeURIComponent(id)+'?include='+include);
   if(!rootPayload.data)return json({error:'Kitsu title not found'},404);
   const rootResource=rootPayload.data;
   // Walk the complete franchise chain in both directions, but only through
   // continuity-preserving Kitsu roles. This lets a later season discover earlier
   // and subsequent seasons without importing unrelated character/alternative works.
   const allowedRoles=new Set(['prequel','sequel','parent','side story']);
   const nodes=new Map([[String(id),rootResource]]);
   const includedMap=new Map();
   const relationRoles=new Map();
   const absorb=(payload)=>{
    for(const item of payload?.included||[]){
     includedMap.set(item.type+':'+String(item.id),item);
     if(item.type!=='mediaRelationships')continue;
     const role=String(item.attributes?.role||'').trim().toLowerCase().replace(/[_-]+/g,' ');
     if(!allowedRoles.has(role))continue;
     for(const side of ['source','destination']){
      const ref=item.relationships?.[side]?.data;
      if(ref?.type==='anime'&&ref.id&&String(ref.id)!==String(id)){
       const key=String(ref.id);
       if(!relationRoles.has(key))relationRoles.set(key,role);
       if(!nodes.has(key))pending.add(key);
      }
     }
    }
   };
   const pending=new Set();
   absorb(rootPayload);
   let rounds=0;
   while(pending.size&&nodes.size<100&&rounds<12){
    const batch=[...pending].slice(0,Math.min(10,100-nodes.size));
    batch.forEach(key=>pending.delete(key));rounds++;
    const responses=await Promise.all(batch.map(async relatedId=>{
     try{return{relatedId,payload:await upstream('/anime/'+encodeURIComponent(relatedId)+'?include=mappings,categories,mediaRelationships.source,mediaRelationships.destination')}}catch{return null}
    }));
    for(const result of responses){
     if(!result?.payload?.data)continue;
     nodes.set(String(result.relatedId),result.payload.data);
     absorb(result.payload);
    }
   }
   const allIncluded=[...includedMap.values()];
   const relations=[...nodes.entries()].filter(([key])=>key!==String(id)).map(([key,item])=>({...normalize(item,allIncluded),relationType:relationRoles.get(key)||''}));
   const normalized=normalize(rootResource,allIncluded);
   if(mode==='relations')return json({data:relations});
   return json({data:normalized,mappings:allIncluded.filter(x=>x.type==='mappings').map(x=>x.attributes||{}),relations});
  }
  if(mode!=='collection')return json({error:'Unsupported Kitsu mode'},400);
  const params=new URLSearchParams();
  params.set('page[limit]',String(limit));params.set('page[offset]',String((page-1)*limit));
  params.set('include','mappings,categories');
  if(query)params.set('filter[text]',query);
  if(type==='anime'){
   if(sort==='airing')params.set('filter[status]','current');
   if(sort==='upcoming')params.set('filter[status]','upcoming');
   if(sort==='seasonal'){
    const season=u.searchParams.get('season');const year=u.searchParams.get('year');
    if(['winter','spring','summer','fall'].includes(season))params.set('filter[season]',season);
    if(/^20\d\d$/.test(year||''))params.set('filter[seasonYear]',year);
   }
   params.set('sort',sort==='score'?'-averageRating':sort==='popular'?'-userCount':sort==='upcoming'?'startDate':sort==='trending'?'-userCount':'-userCount');
  }else params.set('sort',sort==='score'?'-averageRating':'-userCount');
  path='/'+type+'?'+params.toString();
  payload=await upstream(path);
  const included=payload.included||[];
  const rows=(payload.data||[]).map(x=>normalize(x,included));
  const total=Number(payload.meta?.count||0);
  return json({data:rows,pageInfo:{currentPage:page,hasNextPage:!!payload.links?.next,total},meta:payload.meta||{}});
 }catch(error){return json({error:'Kitsu request failed',message:error.message,status:error.status||502},error.status||502,{'Cache-Control':'no-store'});}
}
