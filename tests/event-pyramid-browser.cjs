
const fs=require('fs'),os=require('os'),p=require('path'),cp=require('child_process');
const s=fs.readFileSync('assets/js/app.js','utf8'),src=s.slice(s.indexOf('function outputBottomUpTreeHtml('),s.indexOf('function outputPreDrawPyramidSkeleton('));
const html='<!doctype html><meta charset=utf-8><style>*{box-sizing:border-box}body{margin:0;font-family:sans-serif}#b{overflow:auto}</style><div id=b></div><p id=result></p>';
const stub=`
const key='e_d',G={matches:{},teams:{}},AD=true,OP=false;
const outputResolveDivision=(t,d)=>d,bracketPhasePublished=()=>true,isEventPairMatch=()=>true,isMainPyramidMatch=m=>m.phase==='main';
const outputEsc=s=>String(s??'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/"/g,'&quot;');
const getMatchResultState=()=>({done:false}),getThirdPlaceModeByKey=()=>'',outputTeamName=(key,t)=>t==null?'미정':G.teams[key][t],canEditMatchByClubMember=()=>false;
const assert=(v,m)=>{if(!v)throw Error(m);};
const host=document.querySelector('#b');
try{
  for(const n of [8,16,32]){
    G.teams[key]=Array.from({length:n},()=> '긴성이름테스트 / Alexander-Christopher');
    G.matches[key]=Array.from({length:n/2},(_,i)=>({id:'m'+i,phase:'main',round:0,slot:i,t1:i*2,t2:i===0?null:i*2+1,source1Label:'1조 1위',source2Label:'2조 3위'}));
    host.innerHTML=outputBottomUpTreeHtml('e','d',false,true);
    const content=host.querySelector('.pyramid-scroll-content');
    for(const zoom of [1,.4]){
      content.style.zoom=String(zoom);
      const pairLabels=[...host.querySelectorAll('.pyramid-pair-names')];assert(pairLabels.length===n,'wrong slot count');
      assert(pairLabels[0].children.length===2&&pairLabels[1].textContent==='미정','pair or pending label missing');
      pairLabels.forEach(label=>{
        const outer=label.parentElement.getBoundingClientRect(),tree=content.getBoundingClientRect();
        const lines=[...label.children];
        for(const line of lines){
          const b=line.getBoundingClientRect();
          assert(b.top>=outer.top&&b.bottom<=outer.bottom+.1&&b.left>=outer.left&&b.right<=outer.right+.1&&outer.bottom<=tree.bottom+.1,'name overflow in '+n+' bracket at '+zoom);
          assert(line.scrollWidth<=line.clientWidth+1,'name exceeds available width');
        }
      });
    }
    host.innerHTML=outputBottomUpTreeHtml('e','d',true,false);
    assert(!host.textContent.includes('Alexander')&&!host.querySelector('.pyramid-pair-names'),'handwritten sheet leaked names');
  }
  document.querySelector('#result').textContent='PASS';
}catch(e){document.querySelector('#result').textContent='FAIL: '+e.message;}
`;
const d=fs.mkdtempSync(p.join(os.tmpdir(),'event-pyramid-'));const f=p.join(d,'index.html');
fs.writeFileSync(f,html+'<script>'+src+stub+'</script>');
const r=cp.spawnSync('C:/Program Files/Google/Chrome/Application/chrome.exe',['--headless=new','--disable-background-networking','--disable-gpu','--window-size=500,850','--user-data-dir='+p.join(d,'profile'),'--dump-dom',require('url').pathToFileURL(f).href],{encoding:'utf8',timeout:30000,maxBuffer:4000000});
const m=r.stdout?.match(/<p id="result">([^<]*)/);console.log(m?.[1]||r.stderr);if(m?.[1]!=='PASS')process.exitCode=1;
