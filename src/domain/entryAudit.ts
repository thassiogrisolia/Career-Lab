import type {State} from './types.ts';
import {validDate} from './certificateIntake.ts';
import {today} from './courses.ts';
import {classifyEvidence} from './catalogMaintenance.ts';
import {enrichTechnicalTraining} from './technicalTraining.ts';
// Start of the explicit new-certificate RH policy; older historical records remain untouched.
export const RH_POLICY_START='2026-12-17';
// RH is a separate workflow: a recent completion awaiting delivery does not depend on file integrity.
export function prepareRecentRh(state:State,day=today()){
 const next=structuredClone(state);let changes=0;
 for(const c of next.courses){
  if(c.kind==='Individual'&&c.status==='Concluído'&&!c.rhStatus&&validDate(c.completedOn)&&c.completedOn>=RH_POLICY_START&&c.completedOn<=day){
   c.rhStatus='Pendente';c.rhSentOn='';changes++;
  }
 }
 return {state:next,changes};
}
export function prepareEntryAudit(state:State,verified:ReadonlySet<string>,day=today()){
 const rh=prepareRecentRh(state,day);const next=rh.state;let changes=rh.changes;
 for(const c of next.courses){
  const docs=next.docs.filter(d=>d.courseId===c.id||c.docIds.includes(d.id));
  if(c.category==='A classificar'&&c.status==='Concluído'&&docs.some(d=>verified.has(d.id))){
   const proposed=classifyEvidence(c,docs.filter(d=>verified.has(d.id)).map(d=>d.name));
   if(proposed){c.category=proposed.category;changes++}
  }
 }
 const technical=enrichTechnicalTraining(next,verified);return {state:technical.state,changes:changes+technical.changes};
}
export function vaultReferences(s:State){
 return [...s.docs,...(s.schoolDocs||[]),...(s.recognitions||[]),...(s.excludedDocs||[]),...(s.archivedSchoolDocs||[])].filter(d=>!!d.path);
}
export function missingProof(s:State){
 return s.courses.filter(c=>c.kind==='Individual'&&(c.status==='Concluído'||c.status==='Pendente de revisão')&&!s.docs.some(d=>d.path&&(d.courseId===c.id||c.docIds.includes(d.id)))).map(c=>c.title);
}

/** Only explicit clock durations and completion statements; no filename/issue-date inference. */
export function explicitCertificateFields(text:string){
 const raw=text.replace(/\s+/g,' ').trim();
 const durations=new Set<number>(),dates=new Set<string>();
 for(const m of raw.matchAll(/carga\s+hor[áa]ria(?:\s+total)?\s*(?:de|:)?\s*(\d+)\s*(horas?|h\b|minutos?|min\b)(?![a-z])(?!(?:\s*[- ]?\s*aula\b))\s*(?:e\s+(\d+)\s*(?:minutos?|min\b))?/gi)){
  const v=Number(m[1])*(/^h/i.test(m[2])?60:1)+Number(m[3]||0);
  if(Number.isSafeInteger(v)&&v>0)durations.add(v);
 }
 for(const m of raw.matchAll(/(?:conclus[ãa]o|conclu[íi]do|concluiu|com carga hor[áa]ria(?:\s+total)?\s*(?:de|:)?\s*\d+\s*(?:horas?|h\b|minutos?|min\b))\s*(?:em|:)?\s*(\d{2})\/(\d{2})\/(\d{4})/gi)){
  const date=m[3]+'-'+m[2]+'-'+m[1];if(validDate(date))dates.add(date);
 }
 return {minutes:durations.size===1?[...durations][0]:undefined,completedOn:dates.size===1?[...dates][0]:undefined};
}
