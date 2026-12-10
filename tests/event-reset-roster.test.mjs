import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const src=fs.readFileSync(new URL('../assets/js/app.js',import.meta.url),'utf8');
const from=src.indexOf('function eventPairHasResetDraw('),end=src.indexOf('function eventPairRosterEditable(',from);
function setup({repair=true,remaining=false,wrongPair=false,fail=false}={}){
 const tid='event',div='A',key=tid+'_'+div,t={id:tid,type:'event_pair_draw',status:'closed',divisions:[div]};
 const draw=repair?{drawResetAt:'2026-12-10T01:00:00Z',mainSeedRaw:'keep'}:{eventPairDraw:true,eventPairConfirmedAt:'2026-12-09T01:00:00Z',groups:[{teams:[0,1]}],mainSeedRaw:'keep'};
 const entries=[{id:'a',name:'A'},{id:'b',name:'B'}],state={entries,finalizedAt:'2026-12-09T01:00:00Z',waiting:[]};
 const values={['draws/'+key]:draw,['tournaments/'+tid]:t,[key]:state,'registrations/one':{tournamentId:tid,division:div,tournamentType:wrongPair?'team':'event_pair_draw'},'registrations/other':{tournamentId:tid,division:'other',tournamentType:'event_pair_draw'},...(!repair||remaining?{'matches/one':{tournamentId:tid,division:div}}:{})};
 const snap=k=>({ref:k,id:k.split('/').at(-1),data:()=>values[k],exists:()=>!!values[k]});
 const deleted=Symbol('delete'), applied=[];
 const G={tournaments:[t],matches:{[key]:['old']},teams:{[key]:['old']},draws:{[key]:draw}};
 const ctx={G,db:{},eventPairManager:x=>x?.type==='event_pair_draw',usesGuideAuthentication:()=>true,authenticateGuideUpload:async()=>true,EVENT_PAIR_DRAW:'event_pair_draw',collection:(_,c)=>c,where:()=>null,query:c=>c,eventPairRef:()=>key,doc:(_,c,k)=>c+'/'+k,_k2td:()=>({tid,div}),getDocFromServer:async(k)=>snap(k),
   getDocsFromServer:async c=>({docs:Object.keys(values).filter(x=>x.startsWith(c+'/')).map(snap)}),
   runTransaction:async(_,handler)=>{const staged=[];await handler({get:async k=>snap(k),set:(...x)=>staged.push(['set',...x]),update:(...x)=>staged.push(['update',...x]),delete:(...x)=>staged.push(['delete',...x])});if(fail)throw Error('commit failed');applied.push(...staged);},
   stageMatchRecoveryPoints:async()=>{},eventRosterSignature:x=>JSON.stringify(x),deleteField:()=>deleted,pastArchiveMutation:()=>{},pastArchiveLocalInvalidation:()=>{},cacheTournamentBundleFromMemory:()=>{},eventPairDrafts:new Map()};
 vm.runInNewContext(src.slice(from,end),ctx);
 return {key,ctx,applied,G,entries,t,deleted};
}
test('a previously reset event unlocks roster and removes only generated pairs from its division',async()=>{
 const x=setup();await x.ctx.resetEventPairDivision(x.key,{repairOnly:true});
 assert.deepEqual(x.applied.filter(y=>y[0]==='delete').map(y=>y[1]),['registrations/one']);
 const u=x.applied.find(y=>y[0]==='update')[2];assert.equal(u.finalizedAt,x.deleted);assert.equal(u.waiting,x.deleted);assert(!('entries' in u));assert.equal(x.t.status,'closed');
 assert.equal(x.applied.find(y=>y[0]==='set')[2].mainSeedRaw,'keep');assert.equal(x.G.teams[x.key].length,0);
});
test('repair refuses to remove matches or non-generated teams',async()=>{
 for(const arg of [{remaining:true},{wrongPair:true},{repair:false}]){const x=setup(arg);await assert.rejects(x.ctx.resetEventPairDivision(x.key,{repairOnly:true}));assert.equal(x.applied.length,0);}
});
test('explicit full reset clears event matches only on successful commit',async()=>{
 const bad=setup({repair:false,fail:true});await assert.rejects(bad.ctx.resetEventPairDivision(bad.key));assert.equal(bad.G.teams[bad.key].length,1);
 const x=setup({repair:false});await x.ctx.resetEventPairDivision(x.key);assert(x.applied.some(y=>y[0]==='delete'&&y[1]==='matches/one'));
});
