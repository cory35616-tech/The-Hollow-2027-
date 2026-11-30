'use strict';
const http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const root=path.join(__dirname,'public'),port=Number(process.env.PORT||8080);
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json; charset=utf-8','.webmanifest':'application/manifest+json; charset=utf-8','.svg':'image/svg+xml'};
const server=http.createServer((req,res)=>{
 const url=new URL(req.url,'http://localhost');
 if(url.pathname==='/health'||url.pathname==='/api/health'){res.writeHead(200,{'content-type':'application/json','cache-control':'no-store'});return res.end(JSON.stringify({status:'ok',service:'sakura-universal-launcher',version:'1.0.0',launcher:'ready',gameRuntime:'browser-demo',unrealCloudStreaming:'not-configured',gpuCompatibility:'adaptive-profile-not-driver'}));}
 if(url.pathname==='/api/capabilities'){res.writeHead(200,{'content-type':'application/json','access-control-allow-origin':'*'});return res.end(JSON.stringify({platforms:['ChromeOS','Windows','macOS','Linux','Android'],controller:'W3C Gamepad API',graphicsProfiles:['compatibility','balanced','high','ultra'],cloudStreaming:{configured:false,reason:'A GPU streaming provider and packaged Unreal build must be connected.'},sameContent:true,identicalPerformance:false}));}
 let pathname;try{pathname=decodeURIComponent(url.pathname==='/ ' ? '/index.html':url.pathname);}catch{res.writeHead(400);return res.end('Bad request');}
 if(pathname==='/')pathname='/index.html';
 const file=path.resolve(root,'.'+pathname);
 if(!file.startsWith(root+path.sep)){res.writeHead(403);return res.end('Forbidden');}
 fs.stat(file,(err,stat)=>{if(err||!stat.isFile()){res.writeHead(404);return res.end('Not found');}
 const ext=path.extname(file).toLowerCase();res.writeHead(200,{'content-type':types[ext]||'application/octet-stream','x-content-type-options':'nosniff','cache-control':ext==='.html'||ext==='.webmanifest'?'no-cache':'public,max-age=3600'});fs.createReadStream(file).pipe(res);});
});
server.listen(port,'0.0.0.0',()=>console.log('Sakura launcher listening on '+port));