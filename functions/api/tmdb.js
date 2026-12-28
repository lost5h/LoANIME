const BASE='https://api.themoviedb.org/3';
export async function onRequestGet({request,env}) {
 const token=env.TMDB_READ_ACCESS_TOKEN||env.TMDB_BEARER_TOKEN;
 if(!token)return new Response(JSON.stringify({error:'TMDB token is not configured'}),{status:503,headers:{'Content-Type':'application/json','Cache-Control':'no-store'}});
 const u=new URL(request.url),kind=u.searchParams.get('kind')||'trending',media=u.searchParams.get('media')||'all',page=Math.max(1,Math.min(500,Number(u.searchParams.get('page')||1))),query=(u.searchParams.get('query')||'').trim().slice(0,120);
 const headers={Authorization:'Bearer '+token,accept:'application/json'};
 const fetchJson=async path=>{const r=await fetch(BASE+path,{headers});if(!r.ok)throw new Error('TMDB '+r.status);return r.json()};
 try{
  let data;
  if(kind==='details'){
   if(!['movie','tv'].includes(media)||!/^[0-9]+$/.test(u.searchParams.get('id')||''))return Response.json({error:'Invalid media details request'},{status:400});
   data=await fetchJson('/'+media+'/'+u.searchParams.get('id')+'?language=ar-IQ&append_to_response=credits,videos');
  }else if(kind==='season'){
   if(media!=='tv'||!/^[0-9]+$/.test(u.searchParams.get('id')||'')||!/^[1-9][0-9]*$/.test(u.searchParams.get('season')||''))return Response.json({error:'Invalid TV season request'},{status:400});
   data=await fetchJson('/tv/'+u.searchParams.get('id')+'/season/'+u.searchParams.get('season')+'?language=ar-IQ');
  }else if(kind==='search'){
   if(!query)return Response.json({results:[],total_pages:0});
   data=await fetchJson('/search/multi?query='+encodeURIComponent(query)+'&include_adult=false&language=ar-IQ&page='+page);
   data.results=(data.results||[]).filter(x=>(x.media_type==='movie'||x.media_type==='tv')&&(media==='all'||x.media_type===media));
  }else if(kind==='upcoming'){
   if(!['movie','tv'].includes(media))return Response.json({error:'Invalid upcoming media type'},{status:400});
   if(media==='movie')data=await fetchJson('/movie/upcoming?language=ar-IQ&page='+page);else{const today=new Date().toISOString().slice(0,10);data=await fetchJson('/discover/tv?first_air_date.gte='+today+'&sort_by=first_air_date.asc&language=ar-IQ&page='+page);}
   data.results=(data.results||[]).map(x=>({...x,media_type:media}));
  }else if(kind==='latest'){
   if(!['movie','tv'].includes(media))return Response.json({error:'Invalid latest media type'},{status:400});
   data=await fetchJson('/'+media+'/'+(media==='movie'?'now_playing':'on_the_air')+'?language=ar-IQ&page='+page);
   data.results=(data.results||[]).map(x=>({...x,media_type:media}));
  }else if(kind==='popular'||kind==='top'){
   const types=media==='all'?['movie','tv']:[media];
   const results=await Promise.all(types.map(t=>fetchJson('/'+t+'/'+(kind==='top'?'top_rated':'popular')+'?language=ar-IQ&page='+page)));
   data={results:results.flatMap((r,i)=>(r.results||[]).map(x=>({...x,media_type:types[i]}))).sort((a,b)=>(b.vote_average||0)-(a.vote_average||0)),total_pages:Math.max(...results.map(r=>r.total_pages||1))};
  }else{
   data=await fetchJson('/trending/'+(media==='all'?'all':media)+'/week?language=ar-IQ&page='+page);
  }
  return Response.json(data,{headers:{'Cache-Control':'public, max-age=300, s-maxage=900'}});
 }catch(error){return Response.json({error:'TMDB request failed',message:error.message},{status:502,headers:{'Cache-Control':'no-store'}})}
}