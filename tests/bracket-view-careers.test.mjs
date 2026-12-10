
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {formatCareerMonths,isBeginnerEventDivision} from '../assets/js/event-pair-draw.js';
const source=fs.readFileSync(new URL('../assets/js/app.js',import.meta.url),'utf8');
function setup(){
  const reads=[],body={innerHTML:''},draw={eventPairDraw:true,eventPairConfirmedAt:'stamp',groups:[{teams:[0]}]};
  const team={players:['가람','나래']},entries=[{name:'가람',club:'능동테니스클럽',careerMonths:11},{name:'나래',club:'테사모클럽',careerMonths:38}];
  const c={reads,entries,body,admin:true,published:true,stamp:'stamp',
    G:{tournaments:[{id:'t',type:'event_pair_draw',divisions:['테린이부','개나리부']}],
      teams:{t_테린이부:[team],t_개나리부:[team]},draws:{t_테린이부:draw,t_개나리부:draw}},
    eventPairIs:()=>false,eventPairManager:t=>c.admin&&t?.type==='event_pair_draw',ge:()=>body,
    eventPairRef:(...parts)=>parts,getDocFromServer:async key=>{reads.push(key);return {data:()=>({entries,finalizedAt:c.stamp})}},
    formatCareerMonths,isBeginnerEventDivision,gDS:()=>({}),bracketPhasePublished:()=>c.published,
    getDrawAllowedCourts:()=>[],getGroupAssignedCourts:()=>[],outputEsc:s=>String(s).replaceAll('<','&lt;'),
    dl:s=>s,outputTeamName:()=>team.players.join(' / '),renderActualMainPyramidForDiv:(_t,_d,_s,roster)=>roster?.size?'<div data-finals-roster="'+roster.size+'"></div>':'',bracketPublicationNotice:()=>'공개 전',
    fetchTournamentBundle:async()=>{},ensureHtml2CanvasForExport:async()=>{},toast:()=>{},
    document:{fonts:{ready:Promise.resolve()},body:{appendChild:el=>{c.exported=el;}},createElement:()=>({style:{},querySelectorAll:()=>[],getBoundingClientRect:()=>({width:1200,height:500}),remove:()=>{}})},
    window:{html2canvas:async el=>{c.captured=el.innerHTML;return {toBlob:fn=>fn('png')}}},
    requestAnimationFrame:fn=>fn(),fitOutputPyramids:()=>{},downloadOutputBlob:(blob,name)=>{c.download={blob,name}}
  };
  vm.createContext(c);
  vm.runInContext(source.slice(source.indexOf('function eventClubDisplay('),source.indexOf('function eventCareerText('))+source.slice(source.indexOf('let BV ='),source.indexOf('async function openBracketView('))+source.slice(source.indexOf('function bracketViewDivisions('),source.indexOf('function getRoundTheme(')),c);
  return c;
}
test('the admin preview and downloaded image share exact months and pair total only for the beginner event',async()=>{
  const c=setup();
  vm.runInContext("BV.tid='t'; BV.div='__ALL__'",c);
  await vm.runInContext("loadBracketViewCareers('t',bracketViewDivisions('t')).then(x=>{BV.careers=x;renderBracketView('t','__ALL__')})",c);
  assert.match(c.body.innerHTML,/가람<\/b> <span>\(능동테니스\)<\/span> · 11개월/);
  assert.match(c.body.innerHTML,/나래<\/b> <span>\(테사모\)<\/span> · 3년 2개월/);
  assert.match(c.body.innerHTML,/합산 구력 4년 1개월/);
  assert.equal(c.body.innerHTML.match(/합산 구력/g).length,1);
  await c.saveBracketViewImage();
  assert.equal(c.captured.match(/합산 구력 4년 1개월/g).length,1);
  assert.match(c.download.name,/전체.*\.png$/);
  assert.equal(c.download.blob,'png');
  assert.deepEqual([...new Set(c.reads.map(key=>key.join('/')))].sort(),['t/개나리부','t/테린이부']);
  assert.equal((c.captured.match(/\(테사모\)/g)||[]).length,2);
  assert.doesNotMatch(c.captured,/테사모클럽|능동테니스클럽/);
  assert.equal(c.entries[0].club,'능동테니스클럽');
  assert.equal((c.captured.match(/data-finals-roster="2"/g)||[]).length,2);
});
test('no roster fetch or career exposure for public viewers, or if prelim section is hidden',async()=>{
  const c=setup();
  c.admin=false;
  assert.equal((await c.loadBracketViewCareers('t',['테린이부'])).size,0);
  c.admin=true;c.published=false;
  assert.equal((await c.loadBracketViewCareers('t',['테린이부'])).size,0);
  assert.equal(c.reads.length,0);
});
test('never fills missing, ambiguous or stale experience with a guessed pair sum',async()=>{
  const c=setup();
  c.entries[1]={name:'나래',careerYear:3};
  let data=await c.loadBracketViewCareers('t',['테린이부']);
  assert.match(c.renderCombinedBracketSection('t','테린이부',data),/3년차 \(개월 미입력\).*합산 구력 산정 불가/);
  c.entries.push({name:'가람',careerMonths:24});
  data=await c.loadBracketViewCareers('t',['테린이부']);
  assert.match(c.renderCombinedBracketSection('t','테린이부',data),/가람<\/b> · 구력 확인 불가/);
  c.stamp='stale';
  data=await c.loadBracketViewCareers('t',['테린이부']);
  assert.doesNotMatch(c.renderCombinedBracketSection('t','테린이부',data),/11개월|3년차/);
});
