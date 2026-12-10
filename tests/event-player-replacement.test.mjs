
import test from 'node:test';import assert from 'node:assert/strict';import vm from 'node:vm';import fs from 'node:fs';
const s=fs.readFileSync(new URL('../assets/js/app.js',import.meta.url),'utf8');
const c=vm.createContext({eventRosterSignature:JSON.stringify,EVENT_PAIR_DRAW:'event_pair_draw',getMatchResultState:(_k,m)=>({started:!!m.record})});
vm.runInContext(s.slice(s.indexOf('function planFinalizedEventPlayerReplacement('),s.indexOf('async function replaceFinalizedEventPlayer(')),c);
const sample=()=>{
  const original={name:'가람',club:'A',id:'old'},next={name:'나래',club:'B',id:'new',careerMonths:17};
  return {key:'a_b',original,next,draw:{groups:[{teams:[0,1]}]},roster:[original,{name:'마루',id:'partner'}],otherEntries:[],
    registrations:[{_id:'r0',players:['가람','마루'],tournamentType:'event_pair_draw',registeredAt:'keep'},{_id:'r1',players:['하나','다래'],tournamentType:'event_pair_draw'}],
    matches:[{t1:0,t2:1,winner:null},{t1:0,t2:null,bye:true,winner:0}]};
};
test('replacement changes only the selected roster row and one existing player slot',()=>{
 const a=sample(),old=JSON.stringify(a),p=c.planFinalizedEventPlayerReplacement(a);
 assert.equal(JSON.stringify(a),old);assert.equal(p.pair._id,'r0');assert.equal(p.pair.registeredAt,'keep');
 assert.equal(p.players.join('/'),'나래/마루');assert.equal(p.entries[0].careerMonths,17);assert.equal(p.entries.length,2);
});
test('rejects scored or started affected games, not automatic byes or unrelated scores',()=>{
 const plan=c.planFinalizedEventPlayerReplacement,a=sample();a.matches.push({t1:1,t2:2,winner:1});assert.doesNotThrow(()=>plan(a));
 for(const extra of [{winner:0},{record:true},{simpleResult:{winnerOnly:true}},{startedAt:'now'}]){
  const b=sample();Object.assign(b.matches[0],extra);assert.throws(()=>plan(b),/경기 기록/);
 }
});
test('rejects duplicates in another division and ambiguous original names',()=>{
 const a=sample();a.otherEntries=[{name:'나래',id:'other'}];assert.throws(()=>c.planFinalizedEventPlayerReplacement(a),/이미 접수/);
 const b=sample();b.roster.push({name:'가람',id:'other'});assert.throws(()=>c.planFinalizedEventPlayerReplacement(b),/동명이인/);
});
