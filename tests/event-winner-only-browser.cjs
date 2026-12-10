const fs=require('node:fs'),os=require('node:os'),path=require('node:path'),{spawnSync}=require('node:child_process'),{pathToFileURL}=require('node:url');
const src=fs.readFileSync('assets/js/app.js','utf8');
const clip=(a,b)=>{const start=src.indexOf(a),end=src.indexOf(b,start+1);if(start<0||end<0)throw Error(a);return src.slice(start,end);};
const logic=[
 clip('function eventPairNode(','function eventPairSelect('),
 clip('function parseEventGameScore(','function openM3('),
 clip('function openSimpleMatchDetail(','function toggleCompactMatchDetail('),
 clip('function teamTieFingerprint(','function eventGroupNeedsTieDecision('),
 clip('function calcGS(','function getMatchDoublesCount('),
 clip('function getMatchResultState(','function estimateMainBracketSize('),
 clip('function getPrelimResolvedLabelMap(','function propagateResolvedMainAdvancements(')
].join('\n');
const testSource=`
const key='e_event',G={tournaments:[{id:'e'}],teams:{[key]:[{players:['가','나']},{players:['다','라']},{players:['마','바']}]},matches:{},draws:{[key]:{groups:[{teams:[0,1,2]}],advance:2,eventPairDraw:true}}};
let AD=true, OP=false, auth=true, rejectSave=false, writes=0, levels=0, groupSyncs=0;
const ge=id=>document.getElementById(id),tdn=t=>t.players.join(' / ');
const getMatchTeamObjects=(k,m)=>({t1:G.teams[k][m.t1],t2:G.teams[k][m.t2]});
const getMatchDoublesCount=()=>1,normalizeSimpleResult=()=>null,isIndividualByKey=()=>false,isEventPairMatch=()=>true;
const getIndividualTieAge=()=>0,analyzeRubberScore=()=>null,getRubberScoreErrorMessage=()=>null;
const getMainEntryBracketLabel=x=>x.gn+'조 '+x.rk+'위',_k2td=()=>({tid:'e',div:'event'}),gDS=()=>({advance:2});
const syncIndividualMainBracketFromPrelim=()=>{groupSyncs++;return false;};
const cm=id=>ge(id)?.classList.remove('open'),toast=()=>{},renderBracket=()=>{},confirm=()=>true,confirmEventOrganizer=async()=>auth;
const persistSingleMatchDoc=async(k,m)=>{if(rejectSave)throw Error('mock failure');writes++;};
const autoAdv=async(k,id)=>{levels++;const m=G.matches[k].find(x=>x.id===id);if(G.matches[k][1])G.matches[k][1].t1=m.winner;};
const openM3=(k,id,edit)=>openEventScoreEditor(k,G.matches[k].find(x=>x.id===id));
const assert=(x,why)=>{if(!x)throw Error(why);};
const tick=async()=>{for(let i=0;i<12;i++)await Promise.resolve();};
const win=side=>[...ge('eventGameScoreDialog').querySelectorAll('button')].filter(b=>b.textContent.endsWith(' 승'))[side];
const score=(side,n)=>[...ge('eventGameScoreDialog').querySelectorAll('[data-score="'+n+'"]')][side];
const submit=()=>ge('eventGameScoreDialog').querySelector('button[type=submit]');
const game=(id,t1,t2,phase='group',round=0)=>({id,t1,t2,phase,round,slot:0,group:0,rubbers:[],winner:null});
(async()=>{
 const a=game('a',0,1),b=game('b',1,2),c=game('c',2,0);G.matches[key]=[a,b,c];
 openMatchOperations(key,a.id);assert(ge('eventGameScoreDialog').open&&!!win(0),'quick winner missing');
 assert([...ge('eventGameScoreDialog').querySelectorAll('input')].every(i=>i.value===''),'scores not empty');
 auth=false;win(0).click();await tick();assert(writes===0&&a.winner===null,'auth bypass');
 auth=true;rejectSave=true;win(0).click();await tick();assert(writes===0&&a.winner===null&&!Object.hasOwn(a,'simpleResult'),'rollback failed');
 rejectSave=false;win(0).click();await tick();
 const st=getMatchResultState(key,a);assert(writes===1&&st.done&&st.winner===0&&st.winnerOnly&&st.disp1==='-'&&!a.rubbers.length,'scoreless result invalid');
 assert(calcGS(key,0,[0,1,2],G.teams[key]).find(r=>r.ti===0).w===1&&groupSyncs===1,'win not counted');
 for(const match of [b,c]){openMatchOperations(key,match.id);win(0).click();await tick();}
 assert(calcGS(key,0,[0,1,2],G.teams[key]).every(r=>r.tiePending&&!r.gameScoresReady),'tie was incorrectly resolved without scores');
 assert(!Object.keys(getPrelimResolvedLabelMap(key)).length,'unresolved teams seeded');
 openMatchOperations(key,a.id);assert(ge('mSimpleMatchDetailBody').textContent.includes('점수 미입력'),'detail missing unscored label');
 openMatchOperationsEdit(key,a.id);score(1,2).click();submit().click();await tick();
 assert(!a.simpleResult&&a.rubbers[0].score1===6&&a.rubbers[0].score2===2&&a.winner===0,'score supplement failed');
 openMatchOperationsEdit(key,a.id);assert(!win(0),'scored match can be erased via quick winner');
 ge('eventGameScoreDialog').close();
 const m=game('m',0,1,'main'),n=game('n',null,2,'main',1);G.matches[key]=[m,n];
 openMatchOperations(key,m.id);win(1).click();await tick();assert(m.winner===1&&n.t1===1&&levels===1,'winner did not advance');
 n.winner=1;n.simpleResult={confirmed:true,winnerOnly:true};
 openMatchOperationsEdit(key,m.id);win(0).click();await tick();
 assert(m.winner===1&&levels===1&&ge('eventGameScoreDialog').textContent.includes('승리팀을 바꿀 수 없습니다'),'started next round overwritten');
 score(0,3).click();submit().click();await tick();assert(m.winner===1&&m.rubbers[0].score2===6&&levels===1,'late same-winner score failed');
 document.querySelector('#result').textContent='PASS';
})().catch(e=>document.querySelector('#result').textContent='FAIL: '+e.message);
`;
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'event-winner-'));
const page=path.join(dir,'index.html');
fs.writeFileSync(page,'<!doctype html><meta charset="utf-8"><p id="result"></p><script>'+logic+testSource+'</script>');
const chrome=process.env.CHROME_BIN||'C:/Program Files/Google/Chrome/Application/chrome.exe';
const r=spawnSync(chrome,['--headless=new','--disable-background-networking','--disable-gpu','--window-size=390,850','--user-data-dir='+path.join(dir,'profile'),'--dump-dom',pathToFileURL(page).href],{encoding:'utf8',timeout:30000,maxBuffer:4000000});
const answer=r.stdout?.match(/<p id="result">([^<]*)/);console.log(answer?.[1]||r.error||r.stderr);
if(answer?.[1]!=='PASS')process.exitCode=1;
