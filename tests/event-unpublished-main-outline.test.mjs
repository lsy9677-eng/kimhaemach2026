import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const src=fs.readFileSync(new URL('../assets/js/app.js',import.meta.url),'utf8');
const clip=(a,b)=>src.slice(src.indexOf(a),src.indexOf(b,src.indexOf(a)+a.length));
const run=({div='테린이부',advance=3,roundrobin=false,published=false,event=true,withTitle=true}={})=>{
  const t={id:'test'},gid='test_'+div,groups=Array.from({length:/개나리/.test(div)?2:3},()=>({teams:['HIDDEN_NAME_1','HIDDEN_NAME_2','HIDDEN_NAME_3']}));
  const G={tournaments:[t], draws:{[gid]:{groups,advance,eventPairDraw:true,mainPlan:{matchSlots:[{source1Label:'PRIVATE_SEED'}]}}}};
  Object.defineProperty(G,'matches',{get(){throw Error('Private match records must never be read');}});
  Object.defineProperty(G,'teams',{get(){throw Error('Player records must never be read');}});
  const c={G,eventPairIs:t=>!!t&&event,bracketPhasePublished:(_id,phase)=>phase==='main'&&published,gDS:()=>({format:roundrobin?'roundrobin':'group_knockout'}),grpLabel:x=>x+1+'조',dl:x=>x,outputEsc:String};
  vm.createContext(c);
  vm.runInContext(clip('function getPreviewAdvSlots(','const AUTO_MAIN_BUILDING')+clip('function renderEventUnpublishedMainOutline(','function renderCombinedMainBracket('),c);
  return c.renderEventUnpublishedMainOutline('test',div,withTitle);
};
test('private 9-pair bracket shows an eight-slot diagram and one play-in without match or player data',()=>{
  const h=run();assert.match(h,/data-public-main-outline/);assert.match(h,/8강 직행 7팀/);assert.match(h,/진출전 1경기/);assert.equal((h.match(/<rect /g)||[]).length,9);
  assert.doesNotMatch(h,/HIDDEN_NAME|PRIVATE_SEED|1조 1위|onclick/);
});
test('private six-pair bracket shows an eight-slot diagram with two byes and no play-in',()=>{
  const h=run({div:'개나리부',withTitle:false});assert.match(h,/6팀 진출 · 8강 · 부전승 2자리/);assert.equal((h.match(/<rect /g)||[]).length,8);assert.doesNotMatch(h,/진출전|PRIVATE_SEED|<h4/);
});
test('the anonymous outline does not replace published, ordinary or round-robin brackets',()=>{
  assert.equal(run({published:true}),'');assert.equal(run({event:false}),'');assert.equal(run({roundrobin:true}),'');
});
