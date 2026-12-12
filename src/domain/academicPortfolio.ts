import type {State} from './types.ts';
import {normalized} from './review.ts';
export type AcademicSkill={label:string;english:string;evidence:string[];source:'academic'|'research'};
export type AcademicDocumentSpec={kind:string;file:string;sha256:string;label:string;status:string;shareable:boolean};
export type AcademicPortfolio={schema:1;degree:string;degreeEn:string;institution:string;status:string;statusEn:string;title:string;titleEn:string;date:string;grade:number;summary:string;summaryEn:string;demo:string;repository:string;skills:AcademicSkill[];documents:AcademicDocumentSpec[];checklist:{label:string;done:boolean}[]};
export type ResearchPresentation=Omit<AcademicPortfolio,'schema'|'documents'|'checklist'>;
export function skillKey(value:string){return normalized(value.replace(/C\+\+/gi,'C plus plus').replace(/C#/gi,'C sharp'))}
const safe=(v:unknown)=>typeof v==='string'&&v.length>0&&v.length<=2000;
const https=(v:unknown)=>{try{return typeof v==='string'&&new URL(v).protocol==='https:'}catch{return false}};
export function parseAcademicPortfolio(raw:string):AcademicPortfolio{
 const p=JSON.parse(raw) as AcademicPortfolio;
 if(!p||p.schema!==1||![p.degree,p.degreeEn,p.institution,p.status,p.statusEn,p.title,p.titleEn,p.summary,p.summaryEn].every(safe)||!/^\d{4}-\d{2}-\d{2}$/.test(p.date)||!Number.isFinite(p.grade)||p.grade<0||p.grade>10||!https(p.demo)||!https(p.repository))throw Error('Metadados acadêmicos inválidos.');
 if(!Array.isArray(p.skills)||p.skills.length>200||p.skills.some(x=>!safe(x.label)||!safe(x.english)||!['academic','research'].includes(x.source)||!Array.isArray(x.evidence)||!x.evidence.length||x.evidence.length>20||!x.evidence.every(safe)))throw Error('Matriz acadêmica inválida.');
 if(!Array.isArray(p.documents)||p.documents.length>30||p.documents.some(x=>!safe(x.kind)||!safe(x.label)||!safe(x.status)||typeof x.shareable!=='boolean'||!/^([A-Za-z0-9_-]+\/)*[A-Za-z0-9_.-]+\.pdf$/i.test(x.file)||!/^[a-f0-9]{64}$/.test(x.sha256)))throw Error('Inventário inválido.');
 if(new Set(p.documents.map(d=>d.sha256)).size!==p.documents.length||new Set(p.documents.map(d=>d.kind)).size!==p.documents.length)throw Error('Documentos duplicados.');
 if(!Array.isArray(p.checklist)||p.checklist.length>100||p.checklist.some(x=>!safe(x.label)||typeof x.done!=='boolean'))throw Error('Checklist inválido.');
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
 for(const x of p.skills)if(!translations.has(x.label))translations.set(x.label,x.english);
 translations.set(p.degree+' — '+p.institution+' — '+p.status,p.degreeEn+' — '+p.institution+' — '+p.statusEn);
 return {...s,academicPortfolio:p,profile:{...s.profile,englishTranslations:[...translations].map(([source,english])=>({source,english}))}};
}
