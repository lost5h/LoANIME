function json(body,status=200){return new Response(JSON.stringify(body),{status,headers:{"Content-Type":"application/json; charset=utf-8","Cache-Control":"no-store"}});}
export async function onRequestPost({request,env}){
 try{
  const url=String(env.SUPABASE_URL||"").replace(/\/+$/,"");
  const serviceKey=String(env.SUPABASE_SERVICE_ROLE_KEY||"");
  if(!url||!serviceKey){const missing=[];if(!url)missing.push("SUPABASE_URL");if(!serviceKey)missing.push("SUPABASE_SERVICE_ROLE_KEY");return json({error:"إعدادات حذف الحساب غير متاحة في بيئة Production لدى Cloudflare.",missing},503);}
  const authorization=request.headers.get("Authorization")||"";
  const token=authorization.match(/^Bearer\s+(.+)$/i)?.[1];
  if(!token)return json({error:"جلسة الدخول غير صالحة. سجّل الدخول مجدداً."},401);
  let body={};try{body=await request.json();}catch{return json({error:"طلب غير صالح."},400);}
  if(body.confirmation!=="حذف حسابي")return json({error:"لم يتم تأكيد حذف الحساب."},400);
  const headers={apikey:serviceKey,Authorization:"Bearer "+serviceKey};
  const verify=await fetch(url+"/auth/v1/user",{headers:{apikey:serviceKey,Authorization:"Bearer "+token}});
  if(!verify.ok)return json({error:"تعذر التحقق من هوية الحساب. سجّل الدخول مجدداً."},401);
  const identity=await verify.json();
  if(!identity?.id)return json({error:"تعذر تحديد الحساب المطلوب."},401);
  // Remove this user's uploaded media from the known LOANIME storage buckets first.
  for(const bucket of ["avatars","profile-covers","collection-covers"]){
   let offset=0;
   while(true){
    const listing=await fetch(url+"/storage/v1/object/list/"+bucket,{method:"POST",headers:{...headers,"Content-Type":"application/json"},body:JSON.stringify({prefix:identity.id,limit:500,offset,sortBy:{column:"name",order:"asc"}})});
    if(listing.status===404)break;
    if(!listing.ok)return json({error:"تعذر تنظيف ملفات الحساب من مساحة التخزين. لم يُحذف الحساب؛ حاول مجدداً."},502);
    const entries=await listing.json();
    if(!Array.isArray(entries)||!entries.length)break;
    const files=entries.filter(item=>item&&item.id&&item.name).map(item=>identity.id+"/"+item.name);
    if(files.length){
     const removed=await fetch(url+"/storage/v1/object/"+bucket,{method:"DELETE",headers:{...headers,"Content-Type":"application/json"},body:JSON.stringify({prefixes:files})});
     if(!removed.ok)return json({error:"تعذر حذف بعض ملفات الحساب. لم يُحذف الحساب؛ حاول مجدداً."},502);
    }
    if(entries.length<500)break;
    offset+=entries.length;
   }
  }
  const deletion=await fetch(url+"/auth/v1/admin/users/"+encodeURIComponent(identity.id),{method:"DELETE",headers});
  if(!deletion.ok){
   let detail="تعذر حذف الحساب من مزود المصادقة.";
   try{const data=await deletion.json();detail=data.msg||data.message||data.error_description||detail;}catch{}
   return json({error:detail},502);
  }
  return json({success:true});
 }catch(error){
  console.error("LOANIME account deletion failed:",error);
  return json({error:"حدث خطأ أثناء حذف الحساب. لم نتمكن من تأكيد اكتمال العملية."},500);
 }
}