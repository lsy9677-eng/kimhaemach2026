
const fs=require('node:fs'),os=require('node:os'),path=require('node:path'),{spawnSync}=require('node:child_process');
const css=fs.readFileSync('index.html','utf8').match(/<style>(@media\(min-width:769px\)\{\.event-standing-row.+?)<\/style>/)?.[1];
if(!css)throw Error('Desktop standings rules missing');
const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'jangyu-standings-')),html=path.join(tmp,'check.html');
const markup='<div class="event-standing-row" style="display:flex;gap:8px;width:200px;font:13px sans-serif"><span>-</span><span class="event-standing-name"><span class="event-standing-player">가나다</span><span class="event-standing-sep"> / </span><span class="event-standing-player">라마바</span></span><span class="event-standing-record">0승 0패</span><span class="event-standing-diff">득실 미입력</span></div>';
fs.writeFileSync(html,'<!doctype html><meta charset="utf-8"><style>'+css+'</style>'+markup+'<script>const row=document.querySelector(".event-standing-row"),players=[...row.querySelectorAll(".event-standing-player")].map(x=>x.getBoundingClientRect()),rec=row.querySelector(".event-standing-record").getBoundingClientRect(),diff=row.querySelector(".event-standing-diff").getBoundingClientRect();const desktop=getComputedStyle(row).display==="grid"&&players[0].top<players[1].top&&players.every(p=>p.right<=rec.left)&&rec.top<diff.top;document.body.setAttribute("data-layout",desktop?"desktop-pass":getComputedStyle(row).display==="flex"?"mobile-pass":"bad");</script>');
const chrome=process.argv[2]||'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
for(const [w,label] of [[1229,'desktop-pass'],[640,'mobile-pass']]){
 const result=spawnSync(chrome,['--headless','--disable-gpu','--no-first-run','--window-size='+w+',820','--user-data-dir='+path.join(tmp,'profile'+w),'--dump-dom',require('node:url').pathToFileURL(html).href],{encoding:'utf8',timeout:20000,windowsHide:true});
 if(result.status!==0||!result.stdout?.includes('data-layout="'+label+'"'))throw Error(label+' '+result.error+' '+result.stdout?.slice(0,200));
 console.log(w,label);
}
