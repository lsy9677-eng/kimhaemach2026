import test from 'node:test';
import assert from 'node:assert/strict';
import {planEventMain} from '../assets/js/event-pair-draw.js';

const rngFor=seed=>()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
const entries=(groups,placeholders=false)=>Array.from({length:groups},(_,i)=>
  [1,2,3].map(r=>({ti:placeholders?null:i*3+r-1,nm:(i+1)+'조 '+r+'위',rk:r,gn:i+1,...(placeholders?{placeholder:true}:{})}))).flat();

test('nine-place event draw protects first places and avoids an immediate rematch for either play-in outcome',()=>{
  const directThirdGroups=new Set(), quarterfinalOrders=new Set();
  for(const placeholders of [false,true])for(let i=0;i<120;i++){
    const roster=entries(3,placeholders),rng=rngFor(i*72931+99);
    const plan=planEventMain(roster.slice().reverse(),rng,{allowPlaceholders:true});
    assert.equal(plan.n,16);assert.equal(plan.playInMatches.length,0);
    assert.equal(plan.matchSlots.filter(m=>m.bye).length,7);
    assert.deepEqual(plan.matchSlots.flatMap(m=>[m.t1,m.t2]).filter(Boolean).map(e=>e.nm).sort(),roster.map(e=>e.nm).sort());
    const p=plan.matchSlots[5];assert(!p.bye);assert.equal(p.t1.rk,3);assert.equal(p.t2.rk,3);assert.notEqual(p.t1.gn,p.t2.gn);
    const pairs=Array.from({length:4},(_,j)=>plan.matchSlots.slice(j*2,j*2+2));
    for(const [a,b] of pairs){
      for(const x of [a.t1,a.t2].filter(Boolean))for(const y of [b.t1,b.t2].filter(Boolean)){
        assert.notEqual(x.gn,y.gn);
        if(x.rk===3)assert.equal(y.rk,1);
        if(y.rk===3)assert.equal(x.rk,1);
      }
    }
    const d=plan.matchSlots.find(m=>m.bye&&m.t1.rk===3);
    directThirdGroups.add(d.t1.gn);quarterfinalOrders.add(plan.matchSlots.map(m=>m.t1.nm).join('/'));
  }
  assert.equal(directThirdGroups.size,3);assert(quarterfinalOrders.size>5);
});

test('six-place event draw keeps both first-place byes and crosses groups for the played opening games',()=>{
  for(let i=0;i<20;i++){
    const p=planEventMain(entries(2),rngFor(i));
    assert.equal(p.n,8);
    assert.deepEqual(p.matchSlots.filter(m=>m.bye).map(m=>m.t1.rk),[1,1]);
    for(const m of p.matchSlots.filter(m=>!m.bye)){
      assert.notEqual(m.t1.gn,m.t2.gn);
      assert.deepEqual([m.t1.rk,m.t2.rk],[2,3]);
    }
  }
});

test('general event matching finds a full cross-group layout where greedy pairing fails',()=>{
  const e=[{ti:0,gn:1,rk:1},{ti:1,gn:2,rk:1},{ti:2,gn:2,rk:2},{ti:3,gn:3,rk:2}];
  const p=planEventMain(e,()=>0.5);
  assert.equal(p.n,4);
  assert(p.matchSlots.every(m=>m.t1.gn!==m.t2.gn));
});
