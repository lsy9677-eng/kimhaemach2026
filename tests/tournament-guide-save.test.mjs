
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {guideDocumentSignature,persistTournamentGuideEdit} from '../assets/js/tournament-guide-save.js';
const snap=(data,exists=true)=>({exists:()=>exists,data:()=>data});
const current=snap({status:'open'});
const a={name:'local-fake.png',dataUrl:'https://example.invalid/one',type:'image/png',metadata:{size:10,etag:'test'}};
const reordered={type:a.type,metadata:{etag:'test',size:10},dataUrl:a.dataUrl,name:a.name};
const makeGuide=(assets)=>snap({assets});
function fixture(guide,tournament=current){
 const log=[];
 const tx={async get(ref){log.push(['get',ref]);if(ref==='t')return tournament;if(ref==='g')return guide;throw Error('unexpected read');},
 update(...args){log.push(['update',...args]);},set(...args){log.push(['set',...args]);}};
 const input={tx,tRef:'t',gRef:'g',fields:{status:'finished'},serverTimestamp:()=>123};
 return {log,input};
}
test('closing a tournament never reads, rewrites, or clears the existing guide',async()=>{
 const f=fixture(makeGuide([{...a,name:'newer-copy.png'}]));
 await persistTournamentGuideEdit({...f.input,baseline:'old'});
 assert.deepEqual(f.log,[['get','t'],['update','t',{status:'finished'}]]);
});
test('Firestore returning equal attachment properties in a different order is not a conflict',async()=>{
 const f=fixture(makeGuide([reordered]));
 await persistTournamentGuideEdit({...f.input,assets:[],baseline:guideDocumentSignature(makeGuide([a]))});
 assert.deepEqual(f.log.at(-1),['set','g',{assets:[],updatedAt:123},{merge:true}]);
});
test('actual attachment replacement or a changed attachment order prevents writes',async()=>{
 const f=fixture(makeGuide([{...a,name:'different.png'}]));
 await assert.rejects(()=>persistTournamentGuideEdit({...f.input,assets:[a],baseline:guideDocumentSignature(makeGuide([a]))}),/다른 화면/);
 assert.equal(f.log.every(([action])=>action==='get'),true);
 assert.notEqual(guideDocumentSignature(makeGuide([a,reordered])),guideDocumentSignature(makeGuide([a,{...a,name:'different.png'}])));
});
test('closing a deleted tournament fails before any write',async()=>{
 const f=fixture(makeGuide([a]),snap({},false));
 await assert.rejects(()=>persistTournamentGuideEdit(f.input),/삭제된 대회/);
 assert.deepEqual(f.log,[['get','t']]);
});
test('production save button closes the selected tournament even if the attachment lookup failed',async()=>{
 const source=fs.readFileSync(new URL('../assets/js/app.js',import.meta.url),'utf8');
 const start=source.indexOf('async function saveET(){');
 const actual=source.slice(start,source.indexOf('\nfunction openTD(',start));
 const t={id:'fake',status:'open',type:'team',divSettings:{테린이:{}}};
 const f=fixture(makeGuide([a]));
 const labels={etN:'가상 추계대회',etSt:'finished',etDt:'2026-11-08'};
 const env={GUIDE_SAVE_BUSY:false,GUIDE_EDIT_CONTEXT:{tid:'fake',assetsTouched:false,error:new Error('mock Storage failure'),baseline:'stale',loading:Promise.resolve()}, CE_tid:'fake',AD:true,
 G:{tournaments:[t]},window:{_etDivList:[{name:'테린이',rub:3,maxTeams:0,courts:[]}]},eventPairIs:()=>false,
 ge:id=>({value:labels[id]||''}),sl(){},setGuideFormBusy:()=>()=>{},getDraftCourtGroups:()=>[],
 setGuideSaveStatus(){},db:null,doc:(_,name)=>name==='tournaments'?'t':'g',runTransaction:(_,fn)=>fn(f.input.tx),
 persistTournamentGuideEdit,increment:n=>n,serverTimestamp:()=>123,
 flushGuideUploads(){throw Error('must not upload');},fbLog:async()=>{},pastArchiveLocalInvalidation(){},cm(){},renderTL(){},toast(){},console};
 await vm.runInNewContext(actual+'\nsaveET()',env);
 assert.equal(t.status,'finished');
 assert.deepEqual(f.log.map(x=>x.slice(0,2)),[['get','t'],['update','t']]);
 assert.equal(f.log[1][2].hasGuideAssets,undefined);
});
