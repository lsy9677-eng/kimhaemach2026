import {app} from './firebase-runtime.js';
import {getAuth,GoogleAuthProvider,signInWithPopup,signOut,onIdTokenChanged} from 'https://www.gstatic.com/firebasejs/10.12.0/firebase-auth.js';

const uploadEmails=new Set(['lsy9677@gmail.com','canyone2@korea.com']);
export function usesGuideAuthentication(scope='guide'){return !window.MATCH_RUNTIME?.emulator&&(window.MATCH_ORGANIZATION?.id==='jangyu'||scope==='notice'||scope==='organizer');}
function isUploadAdministrator(user){return !!user?.emailVerified&&uploadEmails.has(String(user.email||'').toLowerCase());}
const ORGANIZER_EMAIL='lsy9677@gmail.com';
export function isGoogleOrganizer(user){
 return !!user?.emailVerified && String(user.email||'').toLowerCase()===ORGANIZER_EMAIL
   && Array.isArray(user.providerData)&&user.providerData.some(p=>p.providerId==='google.com');
}
export function hasGuideAuthentication(){return !window.MATCH_RUNTIME?.emulator && isUploadAdministrator(getAuth(app).currentUser);}
export function watchGoogleOrganizer(onChange){
 if(window.MATCH_RUNTIME?.emulator)return ()=>{};
 return onIdTokenChanged(getAuth(app),user=>onChange(isGoogleOrganizer(user)?user:null));
}
export async function signOutGoogleOrganizer(){
 if(window.MATCH_RUNTIME?.emulator)return;
 const auth=getAuth(app);await auth.authStateReady();
 if(isGoogleOrganizer(auth.currentUser))await signOut(auth);
}
export async function authenticateGuideUpload(scope='guide'){
 if(!usesGuideAuthentication(scope))return;
 const auth=getAuth(app),provider=new GoogleAuthProvider();
 const ok=scope==='organizer'?isGoogleOrganizer:isUploadAdministrator;
 provider.setCustomParameters(scope==='organizer'?{login_hint:ORGANIZER_EMAIL}:{prompt:'select_account'});
 try{
  if(ok(auth.currentUser))return auth.currentUser;
  const result=await signInWithPopup(auth,provider);
  if(!ok(result.user)){await signOut(auth);throw new Error(scope==='organizer'?'등록된 운영자 Google 계정으로 로그인해 주세요.':'등록된 업로드 관리자 계정으로 Google 로그인을 해주세요.');}
  return result.user;
 }catch(error){
  const messages={'auth/operation-not-allowed':'Firebase에서 Google 로그인을 활성화해야 합니다.','auth/unauthorized-domain':'Firebase 로그인 허용 도메인을 확인해야 합니다.','auth/popup-blocked':'팝업이 차단됐습니다. 이 사이트의 팝업을 허용한 뒤 다시 눌러주세요.','auth/popup-closed-by-user':'인증 창이 닫혔습니다. 다시 인증해주세요.'};
  throw new Error(messages[error.code]||error.message||'업로드 관리자 인증에 실패했습니다.');
 }
}
export async function requireGuideUploadAdministrator(scope='guide'){
 if(!usesGuideAuthentication(scope))return;
 const auth=getAuth(app);await auth.authStateReady();
 if(!isUploadAdministrator(auth.currentUser))throw new Error('사진 또는 첨부 파일 위의 ‘업로드 관리자 인증’을 먼저 눌러주세요. 선택한 파일은 유지됩니다.');
 await auth.currentUser.getIdToken();
}
