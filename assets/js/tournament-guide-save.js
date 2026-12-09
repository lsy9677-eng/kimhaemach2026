function stableValue(value){
  if(Array.isArray(value))return value.map(stableValue);
  if(!value || typeof value!=='object')return value;
  if(typeof value.toJSON==='function')return stableValue(value.toJSON());
  return Object.fromEntries(Object.keys(value).sort().map(k=>[k,stableValue(value[k])]));
}
export function guideDocumentSignature(snapshot){
  if(!snapshot.exists())return 'missing';
  const {assets}=snapshot.data();
  return JSON.stringify(Array.isArray(assets)?stableValue(assets):null);
}
export async function persistTournamentGuideEdit({tx,tRef,gRef,fields,assets,baseline,serverTimestamp}){
  if(!(await tx.get(tRef)).exists())throw new Error('삭제된 대회입니다. 새로고침해 주세요.');
  // A metadata-only edit does not read or write the guide attachment document.
  if(assets!==undefined && guideDocumentSignature(await tx.get(gRef))!==baseline)
    throw new Error('다른 화면에서 요강이 변경됐습니다. 편집 창을 다시 열어 확인해 주세요.');
  tx.update(tRef,fields);
  if(assets!==undefined)tx.set(gRef,{assets,updatedAt:serverTimestamp()},{merge:true});
}
