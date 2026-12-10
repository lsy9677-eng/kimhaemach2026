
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
    renderActualMainPyramidForDiv:()=>'<div>기존 대진표</div>',outputEsc:String,outputTeamName:(key,i)=>'팀'+i,
    getMainEntryBracketLabel:e=>e?.nm,getMatchResultState:(key,m)=>({done:m.winner!=null,winner:m.winner,disp1:m.disp1,disp2:m.disp2}),
    getThirdPlaceModeByKey:()=>null,outputResolveDivision:(t,d)=>d,bracketPhasePublished:()=>true,isEventPairMatch:()=>true,
    outputPreDrawMainSize:()=>8,computeMainBracketSpec:()=>({}),setTimeout:()=>{}};
  vm.createContext(c);
  vm.runInContext(pick('renderCombinedMainBracket','function renderCombinedBracketSection(')+pick('buildMainMatches','// ─── 수동 수정')+pick('outputBottomUpTreeHtml','function outputMainTreeHtml('),c);
  return {c,entries,t:c.G.tournaments[0],draw:{groups:[{teams:[0,1,2]}]}};
}
test('nine event teams: one play-in feeds the actual quarterfinal side, seven other slots are direct',()=>{
  const {c,entries,t,draw}=setup();
  const key='t_테린이부', p=planEventMain(entries,()=>0.5);
  const ms=c.buildMainMatches(p.matchSlots,p.n);
  const preliminary=ms.find(m=>m.round===0&&!m.bye);
  c.G.matches[key]=ms;
  const old=JSON.stringify(ms);
  const view=c.compactNineTeamView(key,ms,false);
  assert.equal(view.play.index,preliminary.slot);
  assert.equal(view.entrants[preliminary.slot].name,'예비경기 승자');
  assert.equal(view.entrants.filter(e=>e.sourceLabel.startsWith('8강 직행')).length,7);
  const html=c.renderCombinedMainBracket('t','테린이부',t,draw,{});
  assert.match(html,/>8강</);assert.doesNotMatch(html,/>16강<|부전승/);assert.match(html,/>예비경기<\/strong>/);
  assert.equal(JSON.stringify(ms),old);
  preliminary.winner=preliminary.t2;preliminary.disp1=5;preliminary.disp2=6;
  assert.equal(c.compactNineTeamView(key,ms,false).entrants[preliminary.slot].team,preliminary.t2);
  assert.match(c.renderCombinedMainBracket('t','테린이부',t,draw,{}),/예비경기 · 5 : 6/);
});
test('before the draw only neutral names show; Gaenari shows actual fixed bye slots without a play-in layout',()=>{
  const {c,t,draw}=setup();
  c.G.draws['t_개나리부']=draw;
  const html=c.renderCombinedMainBracket('t','테린이부',t,draw,{});
  assert.match(html,/추첨 전/);assert.match(html,/>예비경기<\/strong>/);assert.doesNotMatch(html,/팀[0-8]/);
  const gaenari=c.renderCombinedMainBracket('t','개나리부',t,draw,{});
  assert.match(gaenari,/>16강</);assert.equal((gaenari.match(/부<br>전<br>승/g)||[]).length,7);assert.doesNotMatch(gaenari,/예비경기/);
  assert.equal(c.renderCombinedMainBracket('t','테린이부',{type:'team'},draw,{}),'<div>기존 대진표</div>');
});
