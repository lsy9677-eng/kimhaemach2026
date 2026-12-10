import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const src=fs.readFileSync(new URL('../assets/js/app.js',import.meta.url),'utf8');
const clip=(a,b)=>src.slice(src.indexOf(a),src.indexOf(b,src.indexOf(a)+1));
class Node{
 constructor(tag,text=''){Object.assign(this,{tag,textContent:text,children:[],dataset:{},style:{},value:'',handlers:{},isConnected:true});}
 appendChild(n){n.parent=this;this.children.push(n);}
 replaceChildren(){this.children=[];}
 addEventListener(k,fn){this.handlers[k]=fn;}
 setAttribute(k,v){this[k]=v;}
 scrollIntoView(){} focus(){}
 querySelector(sel){return this.all().find(n=>'.'+n.className===sel);}
 remove(){this.parent.children=this.parent.children.filter(n=>n!==this);}
 all(){return this.children.flatMap(n=>[n,...n.all()]);}
}
async function setup({ad=true,status='closed',deadline,stateExtra={}}={}){
 const div='개나리부', t={id:'event',type:'event_pair_draw',divisions:[div],status,regDeadlineDt:deadline};
 const ds=new Node('select');ds.value=div;
 const first={id:'one',name:'첫 선수',club:'클럽 A'}, second={id:'two',name:'둘째 선수',club:'클럽 B'};
 let state={entries:[first,second],division:div,...stateExtra};
 const box=new Node('div');let updates=0,authorized=true;
 const env={AD:ad, MATCH_ORGANIZATION:{id:'jangyu'},document:{createElement:tag=>new Node(tag)},ge:()=>ds,dl:x=>x,isEventPairDraw:(org,t)=>org==='jangyu'&&t?.type==='event_pair_draw',eventDivisionId:x=>x,isBeginnerEventDivision:()=>false,eventPairDrafts:new Map(),
 eventRosterSignature:a=>JSON.stringify(a),db:{},doc:(...a)=>a.join('/'),getDocFromServer:async()=>({data:()=>state}),usesGuideAuthentication:()=>true,authenticateGuideUpload:async()=>authorized?{}:null,
 runTransaction:async(db,fn)=>fn({get:async(ref)=>({data:()=>ref.endsWith(div)?state:t}),update:(ref,data)=>{state={...state,...data};updates++;}}),
 buildEventEntry:(name,club)=>({name,club,id:name+'-'+club}),renderRL:()=>{}};
 vm.createContext(env); vm.runInContext(clip('const eventPairIs =','async function confirmEventOrganizer')+clip('function eventPairNode(','async function openEventPrelimDraw'),env);
 env.renderEventPairRegistration(box,t); await Promise.resolve();await Promise.resolve();
 return {box,t,state:()=>state,updates:()=>updates,authorize:v=>{authorized=v;}};
}
const click=(box,label)=>box.all().find(n=>n['aria-label']===label)?.handlers.click();
const texts=box=>box.all().map(n=>n.textContent);
const submit=box=>box.querySelector('.event-entry-edit').handlers.submit({preventDefault(){}});
test('admin can edit and delete in a closed event without reopening public registration',async()=>{
 const x=await setup();
 assert(texts(x.box).includes('참가자 관리 · 관리자 전용'));
 assert(!texts(x.box).includes('개인 참가 신청'));
 click(x.box,'첫 선수 수정');
 x.box.querySelector('.event-entry-edit').all().find(n=>n.tag==='input').value='수정 이름';
 await submit(x.box);
 assert.equal(x.state().entries[0].name,'수정 이름');
 click(x.box,'둘째 선수 삭제');await submit(x.box);
 assert.deepEqual(Array.from(x.state().entries,e=>e.name),['수정 이름']);assert.equal(x.t.status,'closed');assert.equal(x.updates(),2);
});
test('deadline expiry works; public, finalized or finished states cannot make roster edits',async()=>{
 const expired=await setup({status:'open',deadline:'2000-01-01T00:00:00Z'});
 assert(expired.box.all().some(n=>n['aria-label']==='첫 선수 수정'));
 assert(!texts(expired.box).includes('개인 참가 신청'));
 for(const arg of [{ad:false},{stateExtra:{finalizedAt:'now'}},{status:'finished'}]){
   const x=await setup(arg);assert(!x.box.all().some(n=>n['aria-label']==='첫 선수 수정'||n['aria-label']==='첫 선수 삭제'));
 }
 const x=await setup();x.authorize(false);click(x.box,'둘째 선수 삭제');await submit(x.box);assert.equal(x.updates(),0);
});
