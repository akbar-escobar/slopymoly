// Deprecated: LOKAL now verifies shared hourly business QR sessions.
const cors={"Access-Control-Allow-Origin":"*","Access-Control-Allow-Headers":"authorization, x-client-info, apikey, content-type","Access-Control-Allow-Methods":"POST, OPTIONS"};
Deno.serve(async(req)=>{ if(req.method==="OPTIONS") return new Response("ok",{headers:cors}); return new Response(JSON.stringify({error:"Legacy one-time QR is disabled. Scan the current shared store QR."}),{status:410,headers:{...cors,"Content-Type":"application/json"}}); });
