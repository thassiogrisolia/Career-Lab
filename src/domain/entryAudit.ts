import type {State} from './types.ts';
import {validDate} from './certificateIntake.ts';
import {today} from './courses.ts';
import {classifyEvidence} from './catalogMaintenance.ts';
// Start of the explicit new-certificate RH policy; older historical records remain untouched.
export const RH_POLICY_START='2026-12-17';
export function prepareEntryAudit(state:State,verified:ReadonlySet<string>,day=today()){
 const next=structuredClone(state);let changes=0;
 for(const c of next.courses){
  const docs=next.docs.filter(d=>d.courseId===c.id||c.docIds.includes(d.id));
  if(c.kind==='Individual'&&c.status==='Concluído'&&!c.rhStatus&&validDate(c.completedOn)&&c.completedOn>=RH_POLICY_START&&c.completedOn<=day&&docs.some(d=>verified.has(d.id))){
   c.rhStatus='Pendente';c.rhSentOn='';changes++;
  }
  if(c.category==='A classificar'&&c.status==='Concluído'&&docs.some(d=>verified.has(d.id))){
   const proposed=classifyEvidence(c,docs.filter(d=>verified.has(d.id)).map(d=>d.name));
   if(proposed){c.category=proposed.category;changes++}
  }
 }
 return {state:next,changes};
}
export function vaultReferences(s:State){
 return [...s.docs,...(s.schoolDocs||[]),...(s.recognitions||[]),...(s.excludedDocs||[]),...(s.archivedSchoolDocs||[])].filter(d=>!!d.path);
}
export function missingProof(s:State){
 return s.courses.filter(c=>c.kind==='Individual'&&(c.status==='Concluído'||c.status==='Pendente de revisão')&&!s.docs.some(d=>d.path&&(d.courseId===c.id||c.docIds.includes(d.id)))).map(c=>c.title);
}
