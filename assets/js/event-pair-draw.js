export const EVENT_PAIR_DRAW = 'event_pair_draw';
export const isEventPairDraw = (org, tournament) => org === 'jangyu' && tournament?.type === EVENT_PAIR_DRAW;
export function eventDivisionId(div) {
  if (typeof div!=='string' || !div || div.includes('/') || div==='.' || div==='..' || /^__.*__$/.test(div))
    throw new Error('이벤트 부서 이름에 슬래시나 예약된 문자를 사용할 수 없습니다.');
  return div;
}
const clean = text => String(text ?? '').normalize('NFC').trim().replace(/\s+/g,' ');
export const isBeginnerEventDivision = div => /테린이|terinee/i.test(clean(div));
const validCareerMonths = v => Number.isInteger(v)&&v>=0&&v<960;
export function careerMonthsForPairing(e){
  if(validCareerMonths(e?.careerMonths))return e.careerMonths;
  return Number.isInteger(e?.careerYear)&&e.careerYear>=1&&e.careerYear<=80?(e.careerYear-1)*12+6:null;
}
export function formatCareerMonths(n){const y=Math.floor(n/12),m=n%12;return y?y+'년'+(m?' '+m+'개월':''):m+'개월';}
export function buildEventEntry(name, club, { careerYear, careerMonths, careerRequired=false } = {}) {
  const n = clean(name), c = clean(club);
  if (!n || !c || n.length > 30 || c.length > 40 || !/^[\p{L}\p{N} .()_-]+$/u.test(n) || !/^[\p{L}\p{N} .()&_-]+$/u.test(c))
    throw new Error('이름과 소속을 입력해 주세요. 소속이 없으면 무소속으로 적어 주세요.');
  const key = [n,c].map(v=>v.toLowerCase().replace(/\s+/g,'')).join('|');
  const hasMonths=careerMonths!=null&&careerMonths!=='';
  if(hasMonths&&!validCareerMonths(careerMonths))throw new Error('구력을 년과 개월로 입력해 주세요.');
  const year = hasMonths ? Math.floor(careerMonths/12)+1 : Number(careerYear);
  if ((careerRequired || careerYear != null && careerYear !== '') && (!Number.isInteger(year) || year<1 || year>80))
    throw new Error('구력은 1년차 이상의 숫자로 입력해 주세요.');
  return { id:key, name:n, club:c, ...(year ? {careerYear:year} : {}), ...(hasMonths ? {careerMonths} : {}) };
}
export function eventPrelimSizes(count, preferred = 3) {
  if (!Number.isInteger(count) || count < 2 || ![2,3].includes(preferred)) throw new Error('예선은 복식 2팀 이상부터 만들 수 있습니다.');
  const result = [];
  for (let left=count; left;) {
    const size = left === 3 ? 3 : preferred === 3 && (left === 2 || left === 4) ? 2 : preferred;
    result.push(size); left -= size;
  }
  return result;
}
export function randomEventPairs(entries, rng = Math.random, { balanceCareer=false } = {}) {
  const pool = entries.slice();
  for (let i=pool.length-1; i>0; i--) {
    const j=Math.floor(rng()*(i+1)); [pool[i],pool[j]]=[pool[j],pool[i]];
  }
  if (balanceCareer) {
    if (pool.some(e=>careerMonthsForPairing(e)===null)) throw new Error('구력이 누락된 참가자가 있습니다.');
    // Preserve a random standby on odd headcounts and randomize equal-year players before pairing extremes.
    if (pool.length%2) pool.pop();
    pool.sort((a,b)=>careerMonthsForPairing(a)-careerMonthsForPairing(b));
    return Array.from({length:pool.length/2},(_,i)=>[pool[i].id,pool[pool.length-1-i].id]);
  }
  const pairs=[];
  for (let i=0; i+1<pool.length; i+=2) pairs.push(pool.slice(i,i+2).map(p=>p.id));
  return pairs;
}
export function planEventPrelim({entries, pairs, groupSlots, preferred = 3, advance = 1}) {
  const roster = new Map(entries.map(e=>[e.id,e]));
  if (roster.size !== entries.length || pairs.length !== Math.floor(entries.length/2))
    throw new Error('신청 인원에 맞게 최대한 페어를 구성해 주세요.');
  const used = new Set();
  const teams = pairs.map(pair=>{
    if (!Array.isArray(pair) || pair.length!==2) throw new Error('모든 페어는 2명이어야 합니다.');
    return pair.map(id=>{
      if (!roster.has(id) || used.has(id)) throw new Error('누락되거나 중복 선택된 참가자가 있습니다.');
      used.add(id); return roster.get(id);
    });
  });
  const sizes = eventPrelimSizes(pairs.length, preferred);
  if (![1,2,3].includes(advance)) throw new Error('조별 본선 진출 팀수를 선택해 주세요.');
  const slots = groupSlots ?? sizes.map((n,i)=>Array.from({length:n},(_,j)=>sizes.slice(0,i).reduce((s,v)=>s+v,0)+j));
  if (slots.length<1 || slots.some(g=>![2,3].includes(g.length))) throw new Error('모든 예선 조는 2팀 또는 3팀으로 구성해 주세요.');
  const flat=slots.flat();
  if (new Set(flat).size!==teams.length || flat.length!==teams.length || flat.some(n=>!Number.isInteger(n)||n<0||n>=teams.length))
    throw new Error('모든 페어를 예선에 한 번씩 배치해 주세요.');
  if (slots.reduce((sum,g)=>sum+Math.min(g.length,advance),0)<2)
    throw new Error('본선 대진을 만들려면 전체 진출 팀이 2팀 이상이어야 합니다.');
  const groups=slots.map(indices=>({teams:indices,courts:[],memo:''}));
  const matches=slots.flatMap((g,i)=>g.flatMap((t1,a)=>g.slice(a+1).map((t2,b)=>({
    id:'g_'+i+'_'+a+'_'+(a+b+1),phase:'group',group:i,t1,t2,winner:null,rubbers:[],court:''
  }))));
  return {teams,groups,matches,advance,waiting:entries.filter(e=>!used.has(e.id))};
}


function shuffleEventDraw(items,rng){
  const out=items.slice();
  for(let i=out.length-1;i>0;i--){
    const j=Math.floor(rng()*(i+1));
    [out[i],out[j]]=[out[j],out[i]];
  }
  return out;
}

function planThreeGroupNine(entries,rng){
  const groupIds=[...new Set(entries.map(e=>e.gn))];
  if(entries.length!==9||groupIds.length!==3||groupIds.some(g=>[1,2,3].some(r=>!entries.some(e=>e.gn===g&&e.rk===r))))return null;
  const find=(g,r)=>entries.find(e=>e.gn===g&&e.rk===r);
  const [a,b,direct]=shuffleEventDraw(groupIds,rng);
  // A and B play in. Only the winner of group C can face either without a rematch.
  const directOpponent=shuffleEventDraw([a,b],rng)[0];
  const otherWinner=directOpponent===a?b:a;
  const runnerOpponent=shuffleEventDraw([a,b,direct].filter(g=>g!==otherWinner),rng)[0];
  const remainingRunners=groupIds.filter(g=>g!==runnerOpponent);
  const quarterfinals=shuffleEventDraw([
    [find(directOpponent,1),find(direct,3)],
    [find(otherWinner,1),find(runnerOpponent,2)],
    remainingRunners.map(g=>find(g,2))
  ],rng);
  // Keep the same compact public outline: the play-in feeds the sixth 8강 slot.
  quarterfinals.splice(2,0,[find(direct,1),[find(a,3),find(b,3)]]);
  const matchSlots=quarterfinals.flat().map((value,id)=>{
    // Existing downstream winner propagation expects all direct teams on the first side.
    return Array.isArray(value)?{id,t1:value[0],t2:value[1],bye:false}:{id,t1:value,t2:null,bye:true};
  });
  return {n:16,matchSlots,playInMatches:[]};
}

function matchDifferentEventGroups(seeded, challengers){
  // Find the maximum number of cross-group games for the chosen seed and bye structure.
  const owner=Array(challengers.length).fill(-1);
  const assigned=Array(seeded.length).fill(-1);
  function place(i,seen){
    for(let j=0;j<challengers.length;j++){
      if(seen.has(j)||seeded[i].gn===challengers[j].gn)continue;
      seen.add(j);
      if(owner[j]===-1||place(owner[j],seen)){
        owner[j]=i;assigned[i]=j;return true;
      }
    }
    return false;
  }
  seeded.forEach((_,i)=>place(i,new Set()));
  const remaining=challengers.filter((_,j)=>owner[j]===-1);
  return assigned.map(j=>j===-1?remaining.shift():challengers[j]);
}

export function planEventMain(entries, rng = Math.random, {allowPlaceholders=false} = {}) {
  const actual=entries.filter(e=>!e.placeholder);
  const pending=entries.filter(e=>e.placeholder);
  const seedKeys=entries.map(e=>e.gn+':'+e.rk);
  if (entries.length < 2 || actual.some(e=>!Number.isInteger(e.ti)) ||
      new Set(actual.map(e=>e.ti)).size!==actual.length || new Set(seedKeys).size!==seedKeys.length ||
      (pending.length>0 && (!allowPlaceholders || pending.some(e=>!e.nm || !Number.isInteger(e.gn)||e.gn<1||!Number.isInteger(e.rk)||e.rk<1)))) throw new Error('본선 진출 자리가 중복되었거나 2자리 미만입니다.');
  const seededNine=planThreeGroupNine(entries,rng);
  if(seededNine)return seededNine;
  const n=2**Math.ceil(Math.log2(entries.length)), half=n/2;
  const deck=entries.map(e=>({...e,drawOrder:rng()})).sort((a,b)=>a.rk-b.rk||a.drawOrder-b.drawOrder);
  const slots=deck.slice(0,half).map(({drawOrder,...t1},i)=>({id:i,t1,t2:null,bye:true}));
  const nonBye=entries.length-half;
  // Spread the highest seeds' byes across the bracket before matching the remaining seeds.
  let seedPositions=[0];
  for(let size=1;size<half;size*=2)seedPositions=seedPositions.flatMap(i=>[i,2*size-1-i]);
  const playing=slots.slice(half-nonBye);
  const opponents=matchDifferentEventGroups(playing.map(m=>m.t1),deck.slice(half).reverse());
  playing.forEach((m,i)=>{
    const {drawOrder,...t2}=opponents[i];
    Object.assign(m,{t2,bye:false});
  });
  const matchSlots=Array.from({length:half});
  slots.forEach((slot,i)=>{const index=seedPositions[i];matchSlots[index]={...slot,id:index};});
  return {n,matchSlots,playInMatches:[]};
}

export function makeEventGroupSlots(count, preferred, {auto=false, rng=Math.random}={}){
  const sizes=eventPrelimSizes(count,preferred);
  if(!auto)return sizes.map(n=>Array(n).fill(null));
  const teams=Array.from({length:count},(_,i)=>i);
  for(let i=teams.length-1;i>0;i--){const j=Math.floor(rng()*(i+1));[teams[i],teams[j]]=[teams[j],teams[i]];}
  let offset=0;
  return sizes.map(n=>{const next=teams.slice(offset,offset+n);offset+=n;return next;});
}
