import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const src=fs.readFileSync(new URL('../assets/js/app.js',import.meta.url),'utf8');
function context(){
 const c={G:{tournaments:[{id:'t',divSettings:{은:{prelimDrawSettings:{teamCount:3,groupSizes:[3]}}}}],teams:{t_은:[{club:'모던'},{club:'능동'},{club:'테사모'}]},matches:{},draws:{}},gDS:()=>({format:'group_knockout',grpSize:3}),outputHistoricalRegs:()=>[],outputHeader:()=>'<h1>대회</h1>',outputEsc:x=>String(x),outputResolveDivision:(tid,div)=>div,bracketPhasePublished:()=>true,outputHistoricalRegistrationFallback:()=>{throw new Error('must not invent a group from registrations');}};
 vm.createContext(c);vm.runInContext(src.slice(src.indexOf('function outputGeneratedPrelimSheet('),src.indexOf('function outputGeneratedMainTable(')),c);
 vm.runInContext(src.slice(src.indexOf('function outputPrintPairLines('),src.indexOf('function outputEventMainPrint(')),c);return c;
}
test('undrawn blank sheets show unknown slots without assigning any registered team',()=>{
 const c=context(),html=c.outputPrelimHtml('t','은',true);assert.match(html,/추첨 전/);assert.match(html,/빈칸에 직접/);assert.equal((html.match(/class="oc-team-write"><\/td>/g)||[]).length,4);assert.match(html,/1경기 승자[\s\S]*1경기 패자/);assert.doesNotMatch(html,/번 팀 미정/);assert.doesNotMatch(html,/모던|능동|테사모/);
});
test('undrawn current-state sheets report no group assignment instead of invented fixtures',()=>{
 const c=context(),html=c.outputPrelimHtml('t','은',false);assert.match(html,/아직 없습니다/);assert.doesNotMatch(html,/모던|능동|테사모/);
});

test('field sheet matches first two listed teams, then winner and loser each face the third',()=>{
 const c=context(),key='t_은';
 Object.assign(c,{isRoundRobinKey:()=>false,eventPairIs:()=>true,sortGroupMatchesForDisplay:(k,g,ms)=>ms,outputTeamName:(k,i)=>['가팀','나팀','다팀'][i],outputScoreText:()=>{throw Error('must not print existing scores on handwritten sheet');}});
 c.G.draws[key]={groups:[{teams:[0,1,2],courts:['능동1']}]};
 c.G.matches[key]=[{phase:'group',group:0,slot:0,t1:0,t2:2},{phase:'group',group:0,slot:1,t1:0,t2:1,winner:1},{phase:'group',group:0,slot:2,t1:1,t2:2}];
 const html=c.outputPrelimHtml('t','은',true);
 assert.match(html,/<tr><td>1<\/td><td class="oc-team-write">가팀<\/td>[^]*?나팀<\/td>/);
 assert.match(html,/<tr><td>2<\/td>[^]*?1경기 승자[^]*?다팀<\/td>/);
 assert.match(html,/<tr><td>3<\/td>[^]*?1경기 패자[^]*?다팀<\/td>/);
 assert.match(html,/코트 능동1/);
 assert.equal(html.split('<td class="oc-score">:</td>').length-1,3);
 assert.match(src,/\.oc-sheet td\.oc-score\{text-align:center;vertical-align:middle;/);
});

test('event doubles print with one complete name per line, with ordinary club names left unchanged',()=>{
 const c=context(),key='t_은';
 Object.assign(c,{isRoundRobinKey:()=>false,eventPairIs:()=>true,sortGroupMatchesForDisplay:(k,g,ms)=>ms,outputTeamName:(k,i)=>['윤운미 / 박보미','김정희 / 민성진','박인자 / 김다혜'][i]});
 c.G.draws[key]={groups:[{teams:[0,1,2]}]};
 const html=c.outputPrelimHtml('t','은',true);
 assert.ok(html.includes('<span class="oc-pair-player">윤운미</span><span class="oc-pair-player">박보미</span>'));
 assert.ok(html.includes('<span class="oc-pair-player">박인자</span><span class="oc-pair-player">김다혜</span>'));
 assert.match(html,/1경기 승자/);
 assert.equal(c.outputPrintPairLines('클럽A / 클럽B',false),'클럽A / 클럽B');
 assert.match(src,/\.oc-sheet \.oc-pair-player\{display:block;white-space:nowrap/);
});
