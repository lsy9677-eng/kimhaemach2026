
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const app=fs.readFileSync(new URL('../assets/js/app.js',import.meta.url),'utf8');
const clip=(a,b)=>app.slice(app.indexOf(a),app.indexOf(b,app.indexOf(a)+1));
class Node{
  constructor(tag){Object.assign(this,{tag,children:[],dataset:{},style:{},value:'',handlers:{},isConnected:true});}
  appendChild(n){this.children.push(n);}
  replaceChildren(){for(const el of this.children)el.isConnected=false;this.children=[];}
  addEventListener(k,f){this.handlers[k]=f;}
  setAttribute(k,v){this[k]=v;}
  all(){return this.children.flatMap(n=>[n,...n.all()]);}
}
const settle=()=>new Promise(resolve=>setImmediate(resolve));
async function setup({AD=true,fail=false}={}){
  const ds=new Node('select'),box=new Node('div');
  const divisions=['테린이부','개나리부'],t={type:'event_pair_draw',status:'closed',id:'test',divisions};
  const data={
    테린이부:[{name:'가상 초급',club:'가상 팀',id:'a',careerMonths:11}],
    개나리부:[{name:'가상 개나리',club:'가상 팀',id:'b'}]
  };
  const ctx={AD,MATCH_ORGANIZATION:{id:'jangyu'},document:{createElement:tag=>new Node(tag)},ge:()=>ds,dl:x=>x,
    isEventPairDraw:(_o,t)=>t?.type==='event_pair_draw',eventDivisionId:x=>x,isBeginnerEventDivision:d=>d==='테린이부',
    formatCareerMonths:v=>v+'개월',db:{},doc:(_db,...parts)=>parts.join('/'),getDocFromServer:async ref=>{
      const d=ref.split('/').pop();if(fail&&d==='개나리부')throw Error('network');return {data:()=>({entries:data[d]})};
    },renderRL:()=>ctx.renderEventPairRegistration(box,t)
  };
  vm.createContext(ctx);
  vm.runInContext(clip('const eventPairIs =','async function confirmEventOrganizer')+clip('function eventPairNode(','function planFinalizedEventPlayerReplacement'),ctx);
  ctx.renderRL();await settle();
  return {ds,box,text:()=>box.all().map(x=>x.textContent),pick:()=>box.all().find(n=>n['aria-label']==='접수 현황 부서')};
}
test('admin starts at all divisions, can filter, and can return to all',async()=>{
  const x=await setup();assert.equal(x.pick().value,'');assert(x.text().includes('전체 접수 2명 · 2개 부서'));
  assert(x.text().includes('가상 초급'));assert(x.text().includes('가상 개나리'));
  x.pick().value='테린이부';x.pick().handlers.change();await settle();
  assert(x.text().includes('가상 초급'));assert(!x.text().includes('가상 개나리'));
  assert(x.box.all().some(n=>n['aria-label']==='가상 초급 수정'));
  x.pick().value='';x.pick().handlers.change();await settle();assert(x.text().includes('가상 개나리'));
});
test('signed-out viewers see names and clubs in all and filtered rosters, but not career or controls',async()=>{
  const x=await setup({AD:false});assert(x.text().includes('전체 접수 2명 · 2개 부서'));assert(x.text().includes('가상 초급'));assert(x.text().includes('가상 개나리'));assert(x.text().includes('가상 팀'));
  for(const label of ['구력','11개월','관리','수정','삭제','선수 교체'])assert(!x.text().includes(label));
  x.pick().value='테린이부';x.pick().handlers.change();await settle();
  assert(x.text().includes('가상 초급'));assert(!x.text().includes('가상 개나리'));assert(!x.text().includes('구력'));assert(x.text().includes('가상 팀'));
});
test('partial fetch failure is not shown as zero registrations',async()=>{
  const x=await setup({fail:true});assert(x.text().includes('개나리부 · 조회 실패'));assert(x.text().includes('조회된 부서 1명 · 1개 부서 조회 실패'));assert(x.text().includes('가상 초급'));
});
