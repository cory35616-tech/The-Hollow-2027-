const {test}=require('node:test');const assert=require('node:assert/strict');const {spawn}=require('node:child_process');const path=require('node:path');
const port=Number(process.env.TEST_PORT||18765);let child,base;
test('launcher API and browser player smoke tests',async t=>{
 child=spawn(process.execPath,['server.js'],{cwd:__dirname,env:{...process.env,PORT:String(port),STREAM_SESSION_API_URL:'',STREAM_SESSION_API_TOKEN:'',PIXEL_STREAMING_PLAYER_URL:''},stdio:'ignore'});
 base='http://127.0.0.1:'+port;
 t.after(()=>child&&child.kill());
 let ready=false;for(let i=0;i<40;i++){try{const r=await fetch(base+'/health');if(r.ok){ready=true;break;}}catch{}await new Promise(r=>setTimeout(r,100));}
 assert.equal(ready,true,'server should become healthy');
 const health=await (await fetch(base+'/health')).json();assert.equal(health.status,'ok');assert.equal(health.streaming.configured,false);
 const caps=await (await fetch(base+'/api/capabilities')).json();assert.ok(caps.platforms.includes('ChromeOS'));assert.equal(caps.controller,'W3C Gamepad API / Unreal Pixel Streaming frontend');
 const status=await (await fetch(base+'/api/stream/status')).json();assert.equal(status.configured,false);
 const session=await fetch(base+'/api/stream/session',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({client:'test',quality:'balanced'})});assert.equal(session.status,503);assert.equal((await session.json()).error,'CLOUD_STREAM_NOT_CONFIGURED');
 const player=await fetch(base+'/play.html');assert.equal(player.status,200);assert.match(await player.text(),/Xbox controller diagnostics/);
 const js=await fetch(base+'/player.js');assert.equal(js.status,200);assert.match(await js.text(),/getGamepads/);
});
