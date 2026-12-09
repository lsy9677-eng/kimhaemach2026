
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {makeEventGroupSlots,planEventPrelim,buildEventEntry} from '../assets/js/event-pair-draw.js';
test('group auto draw assigns distinct teams in 2–3 slots, independent of pairs',()=>{
 const groups=makeEventGroupSlots(8,3,{auto:true,rng:()=>0.1});
 assert.deepEqual(groups.map(g=>g.length),[3,3,2]);
 assert.deepEqual(groups.flat().sort((a,b)=>a-b),[0,1,2,3,4,5,6,7]);
 assert.notDeepEqual(groups,[[0,1,2],[3,4,5],[6,7]]);
});
test('manual groups stay empty until the operator chooses every distinct pair',()=>{
 const entries=Array.from({length:10},(_,i)=>buildEventEntry('샘플 '+i,'테스트'));
 const pairs=Array.from({length:5},(_,i)=>[entries[i*2].id,entries[i*2+1].id]);
 const groupSlots=makeEventGroupSlots(pairs.length,2);
 assert.deepEqual(groupSlots,[[null,null],[null,null,null]]);
 assert.throws(()=>planEventPrelim({entries,pairs,groupSlots,preferred:2,advance:1}),/한 번씩/);
 const plan=planEventPrelim({entries,pairs,groupSlots:[[4,0],[1,3,2]],preferred:2,advance:1});
 assert.deepEqual(plan.groups.map(g=>g.teams),[[4,0],[1,3,2]]);
});
