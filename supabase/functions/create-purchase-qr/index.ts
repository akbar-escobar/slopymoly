// Deprecated endpoint. LOKAL now uses the shared one-hour business QR session.
const cors={"Access-Control-Allow-Origin":"*","Access-Control-Allow-Headers":"authorization, x-client-info, apikey, content-type","Access-Control-Allow-Methods":"POST, OPTIONS"};
Deno.serve(async(req)=>{if(req.method==="OPTIONS")return new Response("ok",{headers:cors});return new Response(JSON.stringify({error:"Legacy one-time QR is disabled. Use the shared hourly store QR."}),{status:410,headers:{...cors,"Content-Type":"application/json"}});});
