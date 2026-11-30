'use strict';
const http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const root=path.join(__dirname,'public'),port=Number(process.env.PORT||8080);
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json; charset=utf-8','.webmanifest':'application/manifest+json; charset=utf-8','.svg':'image/svg+xml'};
const send=(res,status,data)=>{res.writeHead(status,{'content-type':'application/json; charset=utf-8','cache-control':'no-store'});res.end(JSON.stringify(data));};
async function streamStatus(){return {provider:process.env.STREAM_PROVIDER||null,configured:!!(process.env.STREAM_SESSION_API_URL&&process.env.STREAM_SESSION_API_TOKEN&&process.env.PIXEL_STREAMING_PLAYER_URL),playerConfigured:!!process.env.PIXEL_STREAMING_PLAYER_URL,sessionApiConfigured:!!(process.env.STREAM_SESSION_API_URL&&process.env.STREAM_SESSION_API_TOKEN),engine:'Unreal Engine 5.5 Pixel Streaming 2',note:'Railway hosts launcher/API only; GPU rendering runs on a separate GPU host.'};}

async function seeleRequest(pathname,options={}){
 if(!process.env.SEELE_API_KEY) return {httpStatus:503,body:{ok:false,error:{code:'SEELE_KEY_NOT_CONFIGURED',message:'SEELE_API_KEY is not configured on the Railway service.'}}};
 const response=await fetch('https://openapi.seeles.ai/v2/api'+pathname,{...options,headers:{'authorization':'Bearer '+process.env.SEELE_API_KEY,'content-type':'application/json',...(options.headers||{})}});
 let body={};try{body=await response.json();}catch{body={ok:false,error:{code:'INVALID_PROVIDER_RESPONSE',message:'Seele returned a non-JSON response.'}};}
 return {httpStatus:response.status,body};
}
async function seeleStatus(){
 if(!process.env.SEELE_API_KEY)return {configured:false,authenticated:false,engine:'unreal',message:'Set SEELE_API_KEY in Railway service variables.'};
 try{
  const r=await seeleRequest('/generation_models');
  if(r.httpStatus===401)return {configured:true,authenticated:false,engine:'unreal',message:'Seele rejected the configured API key.'};
  if(!r.body.ok)return {configured:true,authenticated:false,engine:'unreal',message:r.body.error?.message||'Seele API check failed.'};
  const models=r.body.data?.generation_models||[];
  return {configured:true,authenticated:true,engine:'unreal',modelCatalogAvailable:true,availableModelCount:models.length,worldAnd3dModels:models.filter(m=>(m.tags||[]).some(t=>t==='world'||t==='3d')).map(m=>({id:m.id,label:m.label,required_plan_tier:m.required_plan_tier})),unrealEntitlement:'not verified; Seele requires a subscription for Unreal jobs',message:'Seele API key authenticated. Unreal job entitlement is checked when a job is submitted.'};
 }catch(e){return {configured:true,authenticated:false,engine:'unreal',message:'Could not reach Seele API: '+e.message};}
}
async function createSeeleJob(input){
 if(input.confirmKoinUse!==true)return {httpStatus:400,body:{ok:false,error:{code:'KOIN_CONFIRMATION_REQUIRED',message:'Confirm that you want to submit a Seele generation job; the provider may consume Koins.'}}};
 const prompt=typeof input.prompt==='string'?input.prompt.trim():'';
 if(prompt.length<20||prompt.length>100000)return {httpStatus:400,body:{ok:false,error:{code:'INVALID_PROMPT',message:'Prompt must be between 20 and 100000 characters.'}}};
 const r=await seeleRequest('/jobs',{method:'POST',body:JSON.stringify({prompt,model:'Seele02-flash',engine:'unreal'})});
 return {httpStatus:r.httpStatus,body:r.body};
}
async function createStreamSession(body){
 const status=await streamStatus();
 if(!status.configured) return {error:'CLOUD_STREAM_NOT_CONFIGURED',message:'A GPU streaming host, session API URL/token, player URL and packaged Unreal build must be configured before a cloud session can start.',status};
 const response=await fetch(process.env.STREAM_SESSION_API_URL,{method:'POST',headers:{'content-type':'application/json','authorization':'Bearer '+process.env.STREAM_SESSION_API_TOKEN},body:JSON.stringify({game:'tokyo-empire-of-sakura',engine:'ue5.5-pixel-streaming-2',quality:body.quality||'balanced',controller:'gamepad',client:body.client||'browser'})});
 if(!response.ok) throw new Error('GPU provider session API returned HTTP '+response.status);
 const session=await response.json();
 const playerUrl=session.playerUrl||session.player_url||process.env.PIXEL_STREAMING_PLAYER_URL;
 if(!playerUrl) throw new Error('GPU provider response did not include playerUrl and PIXEL_STREAMING_PLAYER_URL is unset');
 const parsed=new URL(playerUrl);
 if(parsed.protocol!=='https:'&&parsed.hostname!=='localhost') throw new Error('Player URL must use HTTPS');
 return {sessionId:session.sessionId||session.id||null,playerUrl,expiresAt:session.expiresAt||null,provider:status.provider||'custom-gpu-provider'};
}
const server=http.createServer(async(req,res)=>{
 const url=new URL(req.url,'http://localhost');
 if(req.method==='GET'&&(url.pathname==='/health'||url.pathname==='/api/health'))return send(res,200,{status:'ok',service:'sakura-universal-launcher',version:'1.1.0',launcher:'ready',streaming:await streamStatus(),gamePackage:'not-built'});
 if(req.method==='GET'&&url.pathname==='/api/capabilities')return send(res,200,{platforms:['ChromeOS','Windows','macOS','Linux','Android'],controller:'W3C Gamepad API / Unreal Pixel Streaming frontend',graphicsProfiles:['compatibility','balanced','high','ultra'],cloudStreaming:await streamStatus(),sameContent:true,identicalPerformance:false});
 if(req.method==='GET'&&url.pathname==='/api/stream/status')return send(res,200,await streamStatus());
 if(req.method==='GET'&&url.pathname==='/api/seele/status')return send(res,200,await seeleStatus());
 if(req.method==='POST'&&url.pathname==='/api/seele/jobs'){
  let body='';req.on('data',c=>{body+=c;if(body.length>120000)req.destroy();});
  req.on('end',async()=>{try{const result=await createSeeleJob(body?JSON.parse(body):{});return send(res,result.httpStatus,result.body);}catch(e){return send(res,502,{ok:false,error:{code:'SEELE_UPSTREAM_ERROR',message:e.message}});}});
  return;
 }
 if(req.method==='GET'&&url.pathname.startsWith('/api/seele/jobs/')){
  const jobId=decodeURIComponent(url.pathname.slice('/api/seele/jobs/'.length));
  if(!/^[A-Za-z0-9_-]{1,128}$/.test(jobId))return send(res,400,{ok:false,error:{code:'INVALID_JOB_ID',message:'Invalid Seele job identifier.'}});
  const result=await seeleRequest('/jobs/'+encodeURIComponent(jobId));
  return send(res,result.httpStatus,result.body);
 }

 if(req.method==='POST'&&url.pathname==='/api/stream/session'){
  let body='';req.on('data',c=>{body+=c;if(body.length>16384)req.destroy();});
  req.on('end',async()=>{try{const input=body?JSON.parse(body):{};const session=await createStreamSession(input);if(session.error)return send(res,503,session);return send(res,201,session);}catch(e){return send(res,502,{error:'STREAM_PROVIDER_ERROR',message:e.message});}});
  return;
 }
 if(req.method==='POST'&&url.pathname==='/api/stream/session/end')return send(res,501,{error:'SESSION_TERMINATION_NOT_CONFIGURED',message:'Configure a provider-specific termination endpoint before ending remote GPU sessions.'});
 let pathname;try{pathname=decodeURIComponent(url.pathname==='/ '?'/index.html':url.pathname);}catch{return send(res,400,{error:'BAD_REQUEST'});}
 if(pathname==='/')pathname='/index.html';
 if(pathname==='/play')pathname='/play.html';
 const file=path.resolve(root,'.'+pathname);
 if(!file.startsWith(root+path.sep)){res.writeHead(403);return res.end('Forbidden');}
 fs.stat(file,(err,stat)=>{if(err||!stat.isFile()){res.writeHead(404);return res.end('Not found');}
 const ext=path.extname(file).toLowerCase();res.writeHead(200,{'content-type':types[ext]||'application/octet-stream','x-content-type-options':'nosniff','cache-control':ext==='.html'||ext==='.webmanifest'?'no-cache':'public,max-age=3600'});fs.createReadStream(file).pipe(res);});
});
server.listen(port,'0.0.0.0',()=>console.log('Sakura launcher listening on '+port));
