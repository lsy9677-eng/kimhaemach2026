import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const src=fs.readFileSync(new URL('../assets/js/app.js',import.meta.url),'utf8');
test('event tie control needs all group scores and an unresolved ranking',()=>{
 const key='tour_div',matches=[{phase:'group',group:0,done:false},{phase:'group',group:0,done:true}];
 const G={draws:{[key]:{groups:[{teams:[1,2]}]}},matches:{[key]:matches},teams:{}};let pending=true;
 const ctx={G,getMatchResultState:(key,m)=>m,calcGS:()=>[{tiePending:pending}]};
 vm.runInNewContext(src.slice(src.indexOf('function eventGroupNeedsTieDecision'),src.indexOf('async function openTeamGroupTieDecision')),ctx);
 assert.equal(ctx.eventGroupNeedsTieDecision(key,0),false);
 matches[0].done=true;assert.equal(ctx.eventGroupNeedsTieDecision(key,0),true);
 pending=false;assert.equal(ctx.eventGroupNeedsTieDecision(key,0),false);
 assert.equal(ctx.eventGroupNeedsTieDecision(key,1),false);
});
