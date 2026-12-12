import type {State} from './types.ts';
import {normalized} from './review.ts';
export type AcademicSkill={label:string;english:string;evidence:string[];evidenceEn?:string[];source:'academic'|'research'};
export type AcademicDocumentSpec={kind:string;file:string;sha256:string;label:string;status:string;shareable:boolean};
export type AcademicComponent={area:string;period:string;code:string;name:string;hours:number;grade:string;status:string;notes:string};
export type AcademicPortfolio={schema:1;revision?:string;components?:AcademicComponent[];degree:string;degreeEn:string;institution:string;status:string;statusEn:string;title:string;titleEn:string;date:string;grade:number;summary:string;summaryEn:string;demo:string;repository:string;skills:AcademicSkill[];documents:AcademicDocumentSpec[];checklist:{label:string;done:boolean}[]};
export type ResearchPresentation=Omit<AcademicPortfolio,'schema'|'documents'|'checklist'|'revision'|'components'>;
export function skillKey(value:string){return normalized(value.replace(/C\+\+/gi,'C plus plus').replace(/C#/gi,'C sharp'))}
const safe=(v:unknown)=>typeof v==='string'&&v.length>0&&v.length<=2000;
const https=(v:unknown)=>{try{return typeof v==='string'&&new URL(v).protocol==='https:'}catch{return false}};
export function parseAcademicPortfolio(raw:string):AcademicPortfolio{
 const p=JSON.parse(raw) as AcademicPortfolio;
 if(!p||p.schema!==1||![p.degree,p.degreeEn,p.institution,p.status,p.statusEn,p.title,p.titleEn,p.summary,p.summaryEn].every(safe)||!/^\d{4}-\d{2}-\d{2}$/.test(p.date)||!Number.isFinite(p.grade)||p.grade<0||p.grade>10||!https(p.demo)||!https(p.repository))throw Error('Metadados acadêmicos inválidos.');
 if(!Array.isArray(p.skills)||p.skills.length>200||p.skills.some(x=>!safe(x.label)||!safe(x.english)||!['academic','research'].includes(x.source)||!Array.isArray(x.evidence)||!x.evidence.length||x.evidence.length>20||!x.evidence.every(safe)||(x.evidenceEn!==undefined&&(!Array.isArray(x.evidenceEn)||x.evidenceEn.length!==x.evidence.length||!x.evidenceEn.every(safe)))))throw Error('Matriz acadêmica inválida.');
 if(!Array.isArray(p.documents)||p.documents.length>30||p.documents.some(x=>!safe(x.kind)||!safe(x.label)||!safe(x.status)||typeof x.shareable!=='boolean'||!/^([A-Za-z0-9_-]+\/)*[A-Za-z0-9_.-]+\.pdf$/i.test(x.file)||!/^[a-f0-9]{64}$/.test(x.sha256)))throw Error('Inventário inválido.');
 if(new Set(p.documents.map(d=>d.sha256)).size!==p.documents.length||new Set(p.documents.map(d=>d.kind)).size!==p.documents.length)throw Error('Documentos duplicados.');
 if(!Array.isArray(p.checklist)||p.checklist.length>100||p.checklist.some(x=>!safe(x.label)||typeof x.done!=='boolean'))throw Error('Checklist inválido.');
 if(p.revision!==undefined&&!/^\d{4}-\d{2}-\d{2}$/.test(p.revision))throw Error('Revisão inválida.');
 if(p.components!==undefined&&(!Array.isArray(p.components)||p.components.length>500||p.components.some(c=>!safe(c.area)||!safe(c.name)||!safe(c.code)||!safe(c.period)||!Number.isFinite(c.hours)||c.hours<0||typeof c.grade!=='string'||typeof c.status!=='string'||typeof c.notes!=='string')))throw Error('Componentes inválidos.');
 return p;
}
export function academicSkills(s:State){return s.academicPortfolio?.skills.map(x=>x.label)||[]}
export function distinctSkills(values:string[]){return [...new Map(values.filter(x=>x.trim()).map(x=>[skillKey(x),x])).values()]}
export function researchPresentation(s:State):ResearchPresentation|undefined{
 const p=s.academicPortfolio;if(!p)return;
 const {degree,degreeEn,institution,status,statusEn,title,titleEn,date,grade,summary,summaryEn,demo,repository}=p;
 return {degree,degreeEn,institution,status,statusEn,title,titleEn,date,grade,summary,summaryEn,demo,repository,skills:p.skills.map(x=>({label:x.label,english:x.english,source:x.source,evidence:[...x.evidence]}))};
}
export function mergeAcademicPortfolio(s:State,p:AcademicPortfolio):State{
 const translations=new Map((s.profile.englishTranslations||[]).map(x=>[x.source,x.english]));
 if(s.academicPortfolio?.revision&&(!p.revision||p.revision<s.academicPortfolio.revision))throw Error('Pacote anterior à revisão já arquivada.');
 for(const x of p.skills){if(!translations.has(x.label))translations.set(x.label,x.english);x.evidenceEn?.forEach((v,i)=>{if(!translations.has(x.evidence[i]))translations.set(x.evidence[i],v)});}
 translations.set(p.degree+' — '+p.institution+' — '+p.status,p.degreeEn+' — '+p.institution+' — '+p.statusEn);
 return {...s,academicPortfolio:p,profile:{...s.profile,englishTranslations:[...translations].map(([source,english])=>({source,english}))}};
}
