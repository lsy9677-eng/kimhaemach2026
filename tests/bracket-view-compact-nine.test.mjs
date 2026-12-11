
import {planEventMain} from '../assets/js/event-pair-draw.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const s=fs.readFileSync(new URL('../assets/js/app.js',import.meta.url),'utf8');
const pick=(a,b)=>s.slice(s.indexOf('function '+a+'('),s.indexOf(b,s.indexOf('function '+a+'(')+1));
function setup(){
  const entries=Array.from({length:9},(_,i)=>({ti:i,gn:i+1,rk:1,nm:'팀'+i}));
  const c={G:{tournaments:[{id:'t',type:'event_pair_draw'}],matches:{},draws:{}},planEventMain,eventPairIs:t=>t.type==='event_pair_draw',
    getPreviewAdvSlots:()=>entries.map(e=>({...e,ti:null,placeholder:true})),gDS:()=>({}),isMainPyramidMatch:m=>m.phase==='main',
    AD:true,OP:false,canEditMatchByClubMember:()=>false,outputEsc:String,outputTeamName:(key,i)=>'팀'+i,
    getMainEntryBracketLabel:e=>e?.nm,getMatchResultState:(key,m)=>({done:m.winner!=null,winner:m.winner,disp1:m.disp1,disp2:m.disp2}),
    bracketViewCareerName:String,eventClubDisplay:v=>v.replace(/클럽/g,''),getThirdPlaceModeByKey:()=>null,outputHeader:()=>'<h1>장유여성대회</h1>',outputResolveDivision:(t,d)=>d,bracketPhasePublished:()=>true,isEventPairMatch:()=>true,
    outputPreDrawMainSize:()=>8,computeMainBracketSpec:()=>({}),setTimeout:()=>{}};
  vm.createContext(c);
  vm.runInContext(pick('renderCombinedMainBracket','function renderCombinedBracketSection(')+pick('buildMainMatches','// ─── 수동 수정')+pick('compactNineEditableSources','function openCompactNinePyramidEdit(')+pick('outputEventMainPrint','function outputMainTableHtml(')+pick('outputBottomUpTreeHtml','function outputMainTreeHtml(')+pick('renderActualMainPyramidForDiv',"if(document.readyState==='loading')"),c);
  return {c,entries,t:c.G.tournaments[0],draw:{groups:[{teams:[0,1,2]}]}};
}
test('nine event teams: one play-in feeds the actual quarterfinal side, seven other slots are direct',()=>{
  const {c,entries,t,draw}=setup();
  const key='t_테린이부', p=planEventMain(entries,()=>0.5);
  const ms=c.buildMainMatches(p.matchSlots,p.n);
  const preliminary=ms.find(m=>m.round===0&&!m.bye);
  c.G.matches[key]=ms;c.G.draws[key]=draw;
  const old=JSON.stringify(ms);
  const view=c.compactNineTeamView(key,ms,false);
  assert.equal(view.play.index,preliminary.slot);
  assert.equal(view.entrants[preliminary.slot].name,'진출전 승자');
  assert.equal(view.entrants.filter(e=>e.sourceLabel.startsWith('8강 직행')).length,7);
  const html=c.renderCombinedMainBracket('t','테린이부',t,draw,{});
  assert.match(html,/>8강</);assert.doesNotMatch(html,/>16강<|부전승/);assert.match(html,/>진출전<\/strong>/);
  const operational=c.renderActualMainPyramidForDiv('t','테린이부');
  assert.match(operational,/>8강</);assert.doesNotMatch(operational,/>16강</);
  assert.match(operational,/openPyramidMatchAction\('t_테린이부','main_r0_/);
  assert.doesNotMatch(html,/openPyramidMatchAction/);
  const roster=new Map(entries.map(e=>[e.nm,{club:'가상소속'+e.ti+'클럽'}]));
  const withClub=c.renderActualMainPyramidForDiv('t','테린이부',false,roster);
  for(const e of entries)assert.match(withClub,new RegExp('가상소속'+e.ti));
  assert.doesNotMatch(withClub,/클럽/);
  assert.doesNotMatch(operational,/가상소속/);
  assert.equal(JSON.stringify(ms),old);
  preliminary.winner=preliminary.t2;preliminary.disp1=5;preliminary.disp2=6;
  assert.equal(c.compactNineTeamView(key,ms,false).entrants[preliminary.slot].team,preliminary.t2);
  assert.match(c.renderCombinedMainBracket('t','테린이부',t,draw,{}),/진출전 · 5 : 6/);
});
test('before the draw only neutral names show; Gaenari shows actual fixed bye slots without a play-in layout',()=>{
  const {c,t,draw}=setup();
  c.G.draws['t_개나리부']=draw;c.G.draws['t_테린이부']=draw;
  const html=c.renderCombinedMainBracket('t','테린이부',t,draw,{});
  assert.match(html,/추첨 전/);assert.match(html,/>진출전<\/strong>/);assert.doesNotMatch(html,/팀[0-8]/);
  assert.equal(c.renderActualMainPyramidForDiv('t','테린이부'),html);
  const gaenari=c.renderCombinedMainBracket('t','개나리부',t,draw,{});
  assert.match(gaenari,/>16강</);assert.equal((gaenari.match(/부<br>전<br>승/g)||[]).length,7);assert.doesNotMatch(gaenari,/진출전/);
  assert.equal(c.renderEventMainPyramid('t','테린이부',{type:'team'},draw,{}),'');
});

test('output center shares the compact event tree, blanks unknown names, and hides handwritten scores',()=>{
 const {c,entries,draw}=setup(),key='t_테린이부';
 c.G.draws[key]=draw;
 const preview=c.outputEventMainPrint('t','테린이부',c.G.tournaments[0],true);
 assert.match(preview,/>8강</);assert.match(preview,/>진출전<\/strong>/);assert.doesNotMatch(preview,/미정|16강/);
 const plan=planEventMain(entries,()=>0.5);
 c.G.matches[key]=c.buildMainMatches(plan.matchSlots,plan.n);
 const play=c.G.matches[key].find(m=>m.round===0&&!m.bye);
 play.winner=play.t1;play.disp1=6;play.disp2=2;
 assert.match(c.outputEventMainPrint('t','테린이부',c.G.tournaments[0],false),/진출전 · 6 : 2/);
 assert.doesNotMatch(c.outputEventMainPrint('t','테린이부',c.G.tournaments[0],true),/진출전 · 6 : 2|미정/);
});
test('Gaenari output marks exactly two byes, leaves unfilled slots empty, and has no play-in',()=>{
 const {c,entries,draw}=setup(),key='t_개나리부';
 c.G.draws[key]=draw;c.getPreviewAdvSlots=()=>entries.slice(0,6).map(e=>({...e,ti:null,placeholder:true}));
 const t=c.G.tournaments[0],preview=c.outputEventMainPrint('t','개나리부',t,true);
 assert.match(preview,/>8강</);assert.equal((preview.match(/>부전승</g)||[]).length,2);
 assert.doesNotMatch(preview,/미정|>진출전</);
 const plan=planEventMain(entries.slice(0,6),()=>0.5);c.G.matches[key]=c.buildMainMatches(plan.matchSlots,plan.n);
 const actual=c.outputEventMainPrint('t','개나리부',t,true);
 assert.equal((actual.match(/>부전승</g)||[]).length,2);assert.doesNotMatch(actual,/미정|>진출전</);
});

test('print qualifying seeds remain above empty or resolved team names without inventing a pre-draw seed',()=>{
 const {c,entries,draw}=setup(),key='t_테린이부',t=c.G.tournaments[0];
 c.G.draws[key]=draw;
 assert.doesNotMatch(c.outputEventMainPrint('t','테린이부',t,true),/oc-playin-seed/);
 const input=entries.map((e,i)=>({...e,gn:Math.floor(i/3)+1,rk:i%3+1}));
 const plan=planEventMain(input,()=>0.5);
 c.G.matches[key]=c.buildMainMatches(plan.matchSlots,plan.n);
 const m=c.G.matches[key].find(m=>m.round===0&&!m.bye),original=m.t1;
 m.source1Label='2조 3위'; m.source2Label='1조 3위';m.t1=null;
 for(const blank of [true,false]) {
  const card=c.outputEventMainPrint('t','테린이부',t,blank).split('class="bv-playin-card"')[1];
  assert.match(card,/oc-playin-seed[^>]*>2조 3위<\/div><div class="oc-playin-team"[^>]*><\/div>/);
  assert.match(card,/oc-playin-seed[^>]*>1조 3위<\/div><div class="oc-playin-team"[^>]*>팀\d+<\/div>/);
  assert.doesNotMatch(card,/미정/);
 }
 m.t1=original;
 assert.match(c.outputEventMainPrint('t','테린이부',t,true),/2조 3위<\/div><div class="oc-playin-team"[^>]*>팀\d+/);
});

test('Gaenari offers draw setup only to the admin on an unsaved preview',()=>{
 const {c,entries,draw}=setup(), key='t_개나리부',t=c.G.tournaments[0];
 c.G.draws[key]={...draw,eventPairDraw:true};
 c.getPreviewAdvSlots=()=>entries.slice(0,6).map(e=>({...e,ti:null,placeholder:true}));
 const html=c.renderCombinedMainBracket('t','개나리부',t,c.G.draws[key],{});
 assert.match(html,/본선 편성 시작/);assert.doesNotMatch(html,/openPyramidSlotQuickEdit/);
 assert.doesNotMatch(c.renderCombinedMainBracket('t','개나리부',t,c.G.draws[key],{},null,true),/본선 편성 시작/);
 c.AD=false;
 assert.doesNotMatch(c.renderCombinedMainBracket('t','개나리부',t,c.G.draws[key],{}),/본선 편성 시작/);
});
test('Gaenari saved first-round boxes are keyboard-clickable in both live bracket views, never in exports',()=>{
 const {c,entries,draw}=setup(),key='t_개나리부',t=c.G.tournaments[0];
 c.G.draws[key]={...draw,eventPairDraw:true};
 const plan=planEventMain(entries.slice(0,6).map(e=>({...e,placeholder:true,ti:null})),()=>0.5,{allowPlaceholders:true});
 c.G.matches[key]=c.buildMainMatches(plan.matchSlots,plan.n);
 for(const html of [c.renderActualMainPyramidForDiv('t','개나리부'),c.renderCombinedMainBracket('t','개나리부',t,c.G.draws[key],{})]){
   assert.equal((html.match(/<button data-pyramid-team-key=/g)||[]).length,8);
   assert.ok(html.includes("openPyramidSlotQuickEdit('t_개나리부','main_r0_0',1)"));
 }
 assert.doesNotMatch(c.renderCombinedMainBracket('t','개나리부',t,c.G.draws[key],{},null,true),/openPyramidSlotQuickEdit/);
 c.AD=false;
 assert.doesNotMatch(c.renderCombinedMainBracket('t','개나리부',t,c.G.draws[key],{}),/openPyramidSlotQuickEdit/);
});

test('beginner compact bracket exposes seven direct and two qualifying edits, but not the automatic winner slot',()=>{
 const {c,entries,draw}=setup(),key='t_테린이부',t=c.G.tournaments[0];
 c.G.draws[key]=draw;
 const qualifiers=entries.map((e,i)=>({...e,gn:Math.floor(i/3)+1,rk:i%3+1,nm:(Math.floor(i/3)+1)+'조 '+(i%3+1)+'위'}));
 const plan=planEventMain(qualifiers,()=>0.5);
 const matches=c.G.matches[key]=c.buildMainMatches(plan.matchSlots,plan.n);
 const slots=c.compactNineEditableSources(key,matches);
 assert.equal(slots.length,9);
 for(const html of [c.renderActualMainPyramidForDiv('t','테린이부'),c.renderCombinedMainBracket('t','테린이부',t,draw,{})]){
   assert.equal((html.match(/<button data-pyramid-team-key=/g)||[]).length,7);
   assert.equal((html.match(/data-compact-play-edit=/g)||[]).length,2);
 }
 assert.doesNotMatch(c.outputEventMainPrint('t','테린이부',t,false),/openPyramidSlotQuickEdit/);
 c.AD=false;
 assert.doesNotMatch(c.renderCombinedMainBracket('t','테린이부',t,draw,{}),/openPyramidSlotQuickEdit/);
});
test('swapping direct and qualifying third-place seeds preserves uniqueness, round topology and scored matches',()=>{
 const {c,entries}=setup(),key='t_테린이부';
 const qualifiers=entries.map((e,i)=>({...e,gn:Math.floor(i/3)+1,rk:i%3+1,nm:(Math.floor(i/3)+1)+'조 '+(i%3+1)+'위'}));
 const plan=planEventMain(qualifiers,()=>0.5);
 const matches=c.buildMainMatches(plan.matchSlots,plan.n);
 const slots=c.compactNineEditableSources(key,matches),a=slots.find(e=>e.qualifying),b=slots.find(e=>!e.qualifying&&e.sourceLabel.endsWith('3위'));
 const other=slots.find(e=>e.sourceLabel.endsWith('1위'));
 const change=c.compactNineSwapChanges(key,matches,a.ref,b.ref);
 assert.ok(change);assert.equal(change.updates.get(a.matchId)['t'+a.side],b.team);
 assert.equal(change.updates.get(b.matchId).winner,a.team);
 assert.equal(change.updates.size,3);
 const updated=matches.map(m=>({...m,...change.updates.get(m.id)}));
 assert.equal(c.compactNineEditableSources(key,updated).length,9);
 assert.equal(updated.filter(m=>m.bye).length,7);
 assert.equal(c.compactNineSwapChanges(key,matches,a.ref,other.ref),null);
 const play=matches.find(m=>m.id===a.matchId);play.winner=a.team;
 assert.equal(c.compactNineSwapChanges(key,matches,a.ref,b.ref),null);
});
