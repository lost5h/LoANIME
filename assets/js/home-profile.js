import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
const slot=document.getElementById("homeUserSlot");
if(slot){
 const config=window.LOANIME_SUPABASE_CONFIG||{};
 const fallback={name:"حسابي",detail:"تسجيل الدخول / ملفك",avatar:"L"};
 const paint=(name,detail,avatarUrl)=>{
  const safe=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  slot.innerHTML='<a class="home-user-card" href="account.html" aria-label="فتح حسابك"><span class="home-user-avatar">'+(avatarUrl?'<img src="'+safe(avatarUrl)+'" alt="">':safe([...name][0]||"L"))+'</span><span class="home-user-copy"><b>'+safe(name)+'</b><small>'+safe(detail)+'</small></span><span class="home-user-arrow">↗</span></a>';
 };
 paint(fallback.name,fallback.detail,"");
 if(config.url&&config.anonKey){
  try{
   const client=createClient(config.url,config.anonKey);
   const {data:{session}}=await client.auth.getSession();
   if(session?.user){
    const user=session.user;
    let name=user.user_metadata?.display_name||user.email?.split("@")[0]||"عضو LOANIME";
    let avatar="";
    const {data:profile}=await client.from("profiles").select("display_name,avatar_url").eq("id",user.id).maybeSingle();
    if(profile?.display_name)name=profile.display_name;
    if(profile?.avatar_url&&/^https:\/\//i.test(profile.avatar_url))avatar=profile.avatar_url;
    paint(name,"مرحباً بعودتك",avatar);
    client.auth.onAuthStateChange((_event,nextSession)=>{
     if(!nextSession?.user){paint(fallback.name,fallback.detail,"");return;}
     const next=nextSession.user;
     paint(next.user_metadata?.display_name||next.email?.split("@")[0]||"عضو LOANIME","حسابك الشخصي",avatar);
    });
   }
  }catch(error){console.warn("Homepage profile card unavailable:",error);}
 }
}