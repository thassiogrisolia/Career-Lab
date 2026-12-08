import type {Course,State} from './types.ts';
export function normalized(value:string){return value.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim()}
export function attendance(name:string){return /\blista (?:de )?(?:presenca|frequencia)\b/.test(normalized(name))}
export function excludedHash(s:State,id:string){return !!s.excludedDocs?.some(d=>d.id===id)}
function tokens(v:string){return new Set(normalized(v).split(' ').filter(t=>t.length>1&&!/^\d+$/.test(t)&&!['certificado','curso','ch','min','horas','webp','pdf','jpg','png','de','do','da','no','na','e'].includes(t)))}
function similar(a:string,b:string){const x=tokens(a),y=tokens(b);const common=[...x].filter(t=>y.has(t)).length;return x.size&&y.size?common/Math.min(x.size,y.size):0}
export function candidates(s:State,source:Course){
 return s.courses.filter(c=>c.id!==source.id&&c.kind===source.kind&&c.status==='Concluído').map(c=>{
  const title=similar(source.title,c.title);
  const mismatch=!!source.completedOn&&!!c.completedOn&&source.completedOn!==c.completedOn;
  const institution=source.institution&&c.institution?similar(source.institution,c.institution):0;
  const score=title*70+(source.completedOn&&source.completedOn===c.completedOn?20:0)+institution*10;
  return {course:c,score,mismatch}
 }).filter(x=>x.score>=55&&!x.mismatch).sort((a,b)=>b.score-a.score).slice(0,5);
}
export function mergeCourses(s:State,sourceId:string,targetId:string):State{
 const source=s.courses.find(c=>c.id===sourceId),target=s.courses.find(c=>c.id===targetId);
 if(!source||!target||source.id===target.id||source.kind!==target.kind||source.status!=='Pendente de revisão'||target.status!=='Concluído')throw Error('Selecione uma pendência e um registro concluído do mesmo tipo.');
 const docIds=[...new Set([...target.docIds,...source.docIds,...s.docs.filter(d=>d.courseId===sourceId||d.courseId===targetId).map(d=>d.id)])];
 const docs=s.docs.map(d=>d.courseId===sourceId?{...d,courseId:targetId}:d);
 return {...s,docs,courses:s.courses.filter(c=>c.id!==sourceId).map(c=>({...c,...(c.id===targetId?{docIds,validationUrl:c.validationUrl||source.validationUrl}:{}),renewalId:c.renewalId===sourceId?(c.id===targetId?'':targetId):c.renewalId})),reviewLog:[...(s.reviewLog||[]),{at:new Date().toISOString(),action:'Mesclado',source:structuredClone(source),targetId}]};
}
export function archiveDocument(s:State,id:string):State{
 const doc=s.docs.find(d=>d.id===id);if(!doc)throw Error('Documento não encontrado.');
 return {...s,docs:s.docs.filter(d=>d.id!==id),courses:s.courses.map(c=>({...c,docIds:c.docIds.filter(x=>x!==id)})),excludedDocs:[...(s.excludedDocs||[]),structuredClone(doc)]};
}
export function archiveCourse(s:State,id:string):State{
 const c=s.courses.find(x=>x.id===id);if(!c)throw Error('Registro não encontrado.');
 const next=s.docs.filter(d=>d.courseId===id||c.docIds.includes(d.id)).reduce((a,d)=>archiveDocument(a,d.id),s);
 return {...next,courses:next.courses.filter(x=>x.id!==id).map(x=>({...x,renewalId:x.renewalId===id?'':x.renewalId})),excludedCourses:[...(s.excludedCourses||[]),structuredClone(c)]};
}
export function restoreDocument(s:State,id:string):State{
 const d=s.excludedDocs?.find(x=>x.id===id);if(!d)throw Error('Documento arquivado não encontrado.');
 const c=s.courses.find(x=>x.id===d.courseId);
 return {...s,excludedDocs:s.excludedDocs?.filter(x=>x.id!==id),docs:[...s.docs,{...d,courseId:c?.id||''}],courses:s.courses.map(x=>x.id===c?.id?{...x,docIds:[...new Set([...x.docIds,id])]}:x)};
}
export function restoreCourse(s:State,id:string):State{
 const c=s.excludedCourses?.find(x=>x.id===id);if(!c||s.courses.some(x=>x.id===id))throw Error('Registro não pode ser restaurado.');
 const next:State={...s,excludedCourses:s.excludedCourses?.filter(x=>x.id!==id),courses:[...s.courses,{...c,docIds:[]}]};
 return (s.excludedDocs||[]).filter(d=>d.courseId===id).reduce<State>((a,d)=>restoreDocument(a,d.id),next);
}
