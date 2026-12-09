
import test from 'node:test';
import assert from 'node:assert/strict';
import {buildEventEntry,careerMonthsForPairing,formatCareerMonths,randomEventPairs} from '../assets/js/event-pair-draw.js';
test('months are stored exactly in addition to the compatible year',()=>{
 for(const [m,y,label] of [[0,1,'0개월'],[11,1,'11개월'],[24,3,'2년'],[30,3,'2년 6개월'],[39,4,'3년 3개월']]){
  const e=buildEventEntry('테스트','클럽',{careerRequired:true,careerMonths:m});
  assert.equal(e.careerYear,y);assert.equal(e.careerMonths,m);assert.equal(formatCareerMonths(e.careerMonths),label);
 }
 assert.throws(()=>buildEventEntry('테스트','클럽',{careerRequired:true,careerMonths:-1}));
 assert.throws(()=>buildEventEntry('테스트','클럽',{careerRequired:true,careerMonths:12.5}));
});
test('within the same year, automatic pairing balances exact experience totals',()=>{
 const people=[25,28,31,34].map((n,i)=>buildEventEntry('테스트 '+i,'클럽',{careerMonths:n,careerRequired:true}));
 const pairs=randomEventPairs(people,()=>.6,{balanceCareer:true});
 assert.deepEqual(pairs.map(p=>p.reduce((sum,id)=>sum+careerMonthsForPairing(people.find(x=>x.id===id)),0)),[59,59]);
 assert.equal(careerMonthsForPairing({careerYear:3}),30);
});
