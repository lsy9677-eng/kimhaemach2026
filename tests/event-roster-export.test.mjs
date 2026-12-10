import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const js=fs.readFileSync(new URL('../assets/js/app.js',import.meta.url),'utf8');
const clip=(a,b)=>js.slice(js.indexOf(a),js.indexOf(b,js.indexOf(a)+a.length));
class Node{
  constructor(tag){Object.assign(this,{tag,children:[],style:{},dataset:{},textContent:'',value:''});}
  appendChild(n){this.children.push(n);return n;}
  setAttribute(k,v){this[k]=v;}
  querySelector(q){return q==='h4:nth-child(2)'?this.children[1]:null;}
  removeChild(n){this.children=this.children.filter(x=>x!==n);}
  all(){return this.children.flatMap(n=>[n,...n.all()]);}
}
function setup({admin=false,selected='',fail=false}={}){
  const body=new Node('body'),downloads=[],captures=[],requested=[];
  const t={id:'x',name:'테스트대회',divisions:['테린이부','개나리부']},G={tournaments:[t]};
  Object.defineProperty(G,'teams',{get(){throw Error('Do not read drawn pairs for entry export');}});
  const players={'테린이부':[{name:'가상 신청자',club:'장유 능동테니스 클럽',careerMonths:11},{name:'미편성 참가자',club:'다른클럽',careerMonths:20}],'개나리부':[{name:'다른 부서',club:'테니스클럽'}]};
  const ctx={G,AD:admin,ge:id=>({value:id==='regTS'?'x':selected}),dl:s=>s,document:{body,createElement(tag){const n=new Node(tag);if(tag==='a')n.click=()=>downloads.push(n.download);return n;}},
    getDocFromServer:async d=>{requested.push(d);if(fail&&d==='개나리부')throw Error('network');return {data:()=>({entries:players[d]})};},
    eventPairRef:(_id,div)=>div,eventPairIs:t=>!!t,eventPairManager:()=>admin,chooseRosterExportAudience:async v=>{assert.equal(v,true);return admin;},
    formatCareerMonths:x=>x+'개월',toast:(msg,kind)=>{if(kind==='error')downloads.push(msg);},setTimeout:f=>f(),
    window:{html2canvas:true,jspdf:{jsPDF:class{
      internal={pageSize:{getWidth:()=>210,getHeight:()=>297}};
      addImage(){} save(n){downloads.push(n);}
    }}},html2canvas:async wrap=>{captures.push(wrap);return {width:540,height:500,toDataURL:()=>''};},
    ensureXLSX:async()=>{},XLSX:{utils:{aoa_to_sheet:rows=>({rows}),book_new:()=>({}),book_append_sheet:(b,s)=>{b.s=s;}},writeFile:(b,n)=>downloads.push([n,b.s.rows])}
  };
  vm.createContext(ctx);
  vm.runInContext(clip('function eventPairNode(','function eventPairButton(')+clip('function eventClubDisplay(','function planFinalizedEventPlayerReplacement(')+clip('async function loadEventRosterExport44(','async function saveRegistryFilteredImageHQ('),ctx);
  return {ctx,downloads,captures,requested};
}
test('team registration image saves current individuals including unpaired entrants, not drawn pairs',async()=>{
  const {ctx,downloads,captures,requested}=setup();
  await ctx.saveRegListImage44();
  assert.deepEqual(requested,['테린이부','개나리부']);
  assert.match(downloads[0],/^개인접수명단_.*\.png$/);
  const nodes=captures[0].all(), text=nodes.map(n=>n.textContent);
  for(const value of ['가상 신청자','미편성 참가자','다른 부서','소속','번호','능동'])assert(text.includes(value),value);
  assert(!text.includes('구력'));assert(!text.includes('11개월'));
  assert.match(nodes.find(n=>n.tag==='th').style.cssText,/background:#174d40;color:#fff/);
});
test('selected-division admin PDF and Excel use the same current roster and show career',async()=>{
  const {ctx,downloads,captures,requested}=setup({admin:true,selected:'테린이부'});
  await ctx.saveRegListPDF44();await ctx.saveRegListExcel44();
  assert.deepEqual(requested,['테린이부','테린이부']);
  assert.match(downloads[0],/^개인접수명단_.*\.pdf$/);
  const text=captures[0].all().map(n=>n.textContent);
  for(const value of ['구력','11개월','미편성 참가자'])assert(text.includes(value),value);
  assert(!text.includes('다른 부서'));
  assert.equal(downloads[1][1][0].join('/'),'부서/번호/이름/소속/구력');
  assert.equal(downloads[1][1][1].join('/'),'테린이부/1/가상 신청자/능동/11개월');
});
test('failed server reads never generate stale or incomplete exports',async()=>{
  const {ctx,downloads,captures}=setup({fail:true});await ctx.saveRegListImage44();
  assert.equal(captures.length,0);assert.match(downloads[0],/개나리부 최신 접수 명단/);
});

test('Neungdong display alias is exact, without changing other clubs',()=>{
  const {ctx}=setup();
  for(const label of ['장유능동테니스클럽','장유 능동 테니스 클럽','장유능동테니스','능동테니스','능동'])assert.equal(ctx.eventClubDisplay(label),'능동');
  assert.equal(ctx.eventClubDisplay('장유여성클럽'),'장유여성');
  assert.equal(ctx.eventClubDisplay('능동테니스친목회'),'능동테니스친목회');
});
