import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
const cors={"Access-Control-Allow-Origin":"*","Access-Control-Allow-Headers":"authorization, x-client-info, apikey, content-type","Access-Control-Allow-Methods":"POST, OPTIONS"};
const json=(body:unknown,status=200)=>new Response(JSON.stringify(body),{status,headers:{...cors,"Content-Type":"application/json"}});
Deno.serve(async(req)=>{
  if(req.method==="OPTIONS") return new Response("ok",{headers:cors});
  if(req.method!=="POST") return json({error:"Method not allowed"},405);
  try {
    const url=Deno.env.get("SUPABASE_URL")!, anon=Deno.env.get("SUPABASE_ANON_KEY")!, service=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const authorization=req.headers.get("Authorization"); if(!authorization) return json({error:"Unauthorized"},401);
    const userClient=createClient(url,anon,{global:{headers:{Authorization:authorization}}});
    const {data:{user},error:authError}=await userClient.auth.getUser(); if(authError||!user) return json({error:"Unauthorized"},401);
    const {business_id}=await req.json(); if(typeof business_id!=="string") return json({error:"Invalid business"},400);
    const admin=createClient(url,service);
    const {data:business,error}=await admin.from("umkm").select("id,owner_id,is_published,name").eq("id",business_id).single();
    if(error||!business||business.owner_id!==user.id||!business.is_published) return json({error:"Business access denied"},403);
    const bytes=new Uint8Array(32); crypto.getRandomValues(bytes);
    const token=Array.from(bytes).map(x=>x.toString(16).padStart(2,"0")).join("");
    const digest=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(token));
    const hash=Array.from(new Uint8Array(digest)).map(x=>x.toString(16).padStart(2,"0")).join("");
    const {error:expireError}=await admin.from("lokal_business_qr_sessions").update({status:"expired"}).eq("business_id",business_id).eq("status","active");
    if(expireError) throw expireError;
    const expires_at=new Date(Date.now()+60*60*1000).toISOString();
    const {data:session,error:insertError}=await admin.from("lokal_business_qr_sessions").insert({business_id,token_hash:hash,expires_at,status:"active"}).select("id,expires_at").single();
    if(insertError) throw insertError;
    return json({token,session_id:session.id,expires_at,business_name:business.name});
  } catch(e) { console.error(e); return json({error:"Could not create shared store QR"},500); }
});
