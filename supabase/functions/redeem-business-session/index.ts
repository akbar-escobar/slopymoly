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
    const {token}=await req.json(); if(typeof token!=="string"||token.length!==64) return json({error:"Invalid QR token"},400);
    const digest=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(token));
    const hash=Array.from(new Uint8Array(digest)).map(x=>x.toString(16).padStart(2,"0")).join("");
    const admin=createClient(url,service);
    const {data,error}=await admin.rpc("lokal_redeem_business_session",{p_token_hash:hash,p_consumer_id:user.id});
    if(error) { const known=error.message.match(/QR_INVALID|QR_EXPIRED|BUSINESS_UNAVAILABLE/)?.[0]; return json({error:known||"Check-in failed"},known?409:400); }
    return json({result:data});
  } catch(e) { console.error(e); return json({error:"Check-in failed"},500); }
});
