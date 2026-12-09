
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const src=fs.readFileSync(new URL('../assets/js/guide-auth.js',import.meta.url),'utf8').replace(/^import .*;\r?\n/gm,'').replace(/export /g,'');
const app=fs.readFileSync(new URL('../assets/js/app.js',import.meta.url),'utf8');
const primary={email:'lsy9677@gmail.com',emailVerified:true,providerData:[{providerId:'google.com'}],getIdToken:async()=>{}};
function fixture(org,initial=null,picked=primary){
 const auth={currentUser:initial,authStateReady:async()=>{}};let observer,count=0;
 class Provider{setCustomParameters(){}}
 const ctx=vm.createContext({window:{MATCH_RUNTIME:{emulator:false},MATCH_ORGANIZATION:{id:org}},app:{},getAuth:()=>auth,GoogleAuthProvider:Provider,
 signInWithPopup:async()=>{count++;auth.currentUser=picked;observer?.(picked);return {user:picked};},
 signOut:async()=>{auth.currentUser=null;observer?.(null);},onIdTokenChanged:(_,f)=>{observer=f;f(auth.currentUser);return ()=>{observer=null;};}});
 vm.runInContext(src,ctx);return {ctx,auth,count:()=>count};
}
for(const org of ['jangyu','kimhae']){
 test(org+' organizer login is one popup; subsequent organizer and upload operations reuse it',async()=>{
  const f=fixture(org),observed=[];
  f.ctx.watchGoogleOrganizer(u=>observed.push(u?.email??null));
  await f.ctx.authenticateGuideUpload('organizer');await f.ctx.authenticateGuideUpload('organizer');
  await f.ctx.requireGuideUploadAdministrator(org==='kimhae'?'notice':'guide');
  assert.equal(f.count(),1);assert.equal(f.ctx.hasGuideAuthentication(),true);
  assert.deepEqual(observed,[null,primary.email]);
  await f.ctx.signOutGoogleOrganizer();assert.equal(observed.at(-1),null);
 });
}
test('only the named Google-verified organizer is granted the app role',async()=>{
 for(const picked of [{...primary,emailVerified:false},{...primary,email:'other@example.invalid'},{...primary,providerData:[{providerId:'password'}]},{...primary,email:'canyone2@korea.com'}]){
   const f=fixture('jangyu',null,picked);await assert.rejects(()=>f.ctx.authenticateGuideUpload('organizer'),/등록된 운영자/);
   assert.equal(f.auth.currentUser,null);
 }
});
test('Google auth restores UI without setting a legacy flag and revokes that UI on sign-out',()=>{
 const start=app.indexOf('function syncGoogleOrganizer(user){'),end=app.indexOf('async function doGoogleOrganizerLogin()',start);
 const removed=[],active=[];
 const ctx=vm.createContext({googleOrganizerActive:false,googleOrganizerSigningOut:false,AD:false,organizationLocalStorage:{removeItem:k=>removed.push(k)},
 applyAdminUI(){ctx.AD=true;active.push(true);},clearAdminUI(silent){ctx.AD=false;active.push(silent?false:'unexpected');},
 document:{querySelector:()=>null}});
 vm.runInContext(app.slice(start,end),ctx);
 ctx.syncGoogleOrganizer(primary);ctx.syncGoogleOrganizer(primary);ctx.syncGoogleOrganizer(null);
 assert.deepEqual(active,[true,false]);assert.ok(removed.every(k=>k==='adm'));
});
