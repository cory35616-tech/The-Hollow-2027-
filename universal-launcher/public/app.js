const $=s=>document.querySelector(s);let installPrompt=null;
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();installPrompt=e;$('#install').hidden=false});
$('#install').addEventListener('click',async()=>{if(!installPrompt)return;installPrompt.prompt();await installPrompt.userChoice;installPrompt=null;$('#install').hidden=true});
const detect=()=>{const ua=navigator.userAgent;const platform=/CrOS/i.test(ua)?'ChromeOS':/Win/i.test(ua)?'Windows':/Mac/i.test(ua)?'macOS':/Linux/i.test(ua)?'Linux':'Browser';const cores=navigator.hardwareConcurrency||2;const memory=navigator.deviceMemory||4;let profile=cores>=8&&memory>=8?'high':cores>=4&&memory>=4?'balanced':'compatibility';$('#device').textContent=platform+' · '+cores+' CPU threads · '+memory+' GB reported RAM';$('#recommend').textContent=profile;return profile};
const recommended=detect();$('#quality').value='auto';$('#save').onclick=()=>{const q=$('#quality').value==='auto'?recommended:$('#quality').value;localStorage.setItem('sakura-quality',q);$('#recommend').textContent=q+' · applied';};
function pollPad(){const p=[...navigator.getGamepads()].find(Boolean);$('#pad').textContent=p?'Connected: '+p.id+' · '+p.buttons.length+' buttons':'No controller detected';}window.addEventListener('gamepadconnected',pollPad);window.addEventListener('gamepaddisconnected',pollPad);setInterval(pollPad,1000);
async function streamStatus(){try{const r=await fetch('/api/stream/status');const s=await r.json();const label=document.querySelector('.warn');if(label)label.textContent=s.configured?'GPU provider configured':'Not configured';$('#launch-state').textContent=s.configured?'GPU stream available · Launch to connect':'Launcher ready · Cloud Unreal stream awaits GPU provider setup';}catch{}}
$('#play').onclick=()=>{window.location.href='/play';};
streamStatus();
if('serviceWorker'in navigator)navigator.serviceWorker.register('/sw.js').catch(()=>{});
