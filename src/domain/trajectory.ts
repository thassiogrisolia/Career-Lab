import type {State,Employment,LanguageRecord,HistoricalTraining} from './types.ts';
import {counted} from './courses.ts';
import {validDate} from './certificateIntake.ts';
export const historicalStatuses=['A recuperar','Não concluído','Vinculado','Sem comprovante'] as const;
export const languageEvidence=['Autodeclarado — sem certificado','Comprovado'] as const;
const norm=(s:string)=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
const period=(s:string)=>!s||(/^\d{4}$/.test(s)&&Number(s)>=1900&&Number(s)<=new Date().getFullYear())||(/^\d{4}-(0[1-9]|1[0-2])$/.test(s)&&Number(s.slice(0,4))>=1900&&Number(s.slice(0,4))<=new Date().getFullYear())||validDate(s);
export function periodLabel(s:string){if(!s)return 'A confirmar';const [y,m,d]=s.split('-');return d?d+'/'+m+'/'+y:m?m+'/'+y:y}
export function employmentLine(e:Employment){return [e.role+' — '+e.company,periodLabel(e.start)+' a '+(e.ongoing?'Atual':periodLabel(e.end)),e.description].filter(Boolean).join(' · ')}
export function languageLine(l:LanguageRecord){return [l.language+' — '+l.level,l.evidence,l.source].filter(Boolean).join(' · ')}
export function sortedEmployment(s:State){return [...(s.profile.employment||[])].sort((a,b)=>Number(b.ongoing)-Number(a.ongoing)||b.start.localeCompare(a.start)||b.end.localeCompare(a.end))}
export function trainingCandidates(s:State,t:HistoricalTraining){return s.courses.filter(c=>counted(c)&&norm(c.title)===norm(t.title)&&(!t.year||c.completedOn.slice(0,4)===t.year))}
export function hasTrainingEvidence(s:State,id:string){const c=s.courses.find(x=>x.id===id&&counted(x));return !!c&&s.docs.some(d=>!!d.path&&(d.courseId===id||c.docIds.includes(d.id)))}
export function historyStage(s:State,t:HistoricalTraining){return t.status==='Vinculado'&&!hasTrainingEvidence(s,t.courseId||'')?'A recuperar':t.status}
export function validateEmployment(e:Employment){if(!e.company.trim()||!e.role.trim()||!period(e.start)||!period(e.end)||(e.ongoing&&e.end)||(!e.ongoing&&e.start&&e.end&&e.end.slice(0,Math.min(e.start.length,e.end.length))<e.start.slice(0,Math.min(e.start.length,e.end.length))))throw Error('Confira empresa, cargo e período (AAAA, AAAA-MM ou AAAA-MM-DD).')}
export function validateLanguage(l:LanguageRecord){if(!l.language.trim()||!l.level.trim()||!languageEvidence.includes(l.evidence))throw Error('Confira idioma, nível e evidência.')}
export function validateHistorical(t:HistoricalTraining,s:State){if(!t.title.trim()||!period(t.year)||t.year.length>4||!historicalStatuses.includes(t.status)||(t.status==='Vinculado'&&!hasTrainingEvidence(s,t.courseId||'')))throw Error('Confira título, ano, status e certificado vinculado.')}
function record(v:unknown){if(!v||typeof v!=='object'||Array.isArray(v))throw Error('Registro inválido.');return v as Record<string,unknown>}
function str(r:Record<string,unknown>,k:string,max=4000){const v=r[k];if(v===undefined)return '';if(typeof v!=='string'||v.length>max)throw Error('Campo inválido: '+k);return v.trim()}
function arr(r:Record<string,unknown>,k:string){const v=r[k];if(v===undefined)return [];if(!Array.isArray(v)||v.length>300)throw Error('Lista inválida: '+k);return v}
export function importTrajectory(s:State,raw:string):{state:State;added:number}{
 if(raw.length>200000)throw Error('Importação muito grande.');
 const r=record(JSON.parse(raw));if(r.schema!==1)throw Error('Formato de trajetória desconhecido.');
 const e=[...(s.profile.employment||[])],l=[...(s.profile.languageRecords||[])],h=[...(s.profile.historicalTraining||[])],skills=[...(s.profile.historicalSkills||[])];let added=0;
 for(const v of arr(r,'employment')){const x=record(v);const item:Employment={id:crypto.randomUUID(),company:str(x,'company',200),role:str(x,'role',200),start:str(x,'start',10),end:str(x,'end',10),ongoing:x.ongoing===true,description:str(x,'description'),source:str(x,'source',300)};validateEmployment(item);if(!e.some(a=>norm(a.company)===norm(item.company)&&norm(a.role)===norm(item.role)&&a.start.slice(0,4)===item.start.slice(0,4))){e.push(item);added++}}
 for(const v of arr(r,'languages')){const x=record(v);const item:LanguageRecord={id:crypto.randomUUID(),language:str(x,'language',100),level:str(x,'level',200),evidence:'Autodeclarado — sem certificado',source:str(x,'source',300)};validateLanguage(item);if(!l.some(a=>norm(a.language)===norm(item.language))){l.push(item);added++}}
 for(const v of arr(r,'training')){const x=record(v);const item:HistoricalTraining={id:crypto.randomUUID(),title:str(x,'title',300),institution:str(x,'institution',200),year:str(x,'year',4),status:x.status==='Não concluído'?'Não concluído':x.status==='Sem comprovante'?'Sem comprovante':'A recuperar',notes:str(x,'notes')};validateHistorical(item,s);if(!h.some(a=>norm(a.title)===norm(item.title)&&a.year===item.year)){h.push(item);added++}}
 for(const v of arr(r,'skills')){if(typeof v!=='string'||v.length>300)throw Error('Competência inválida.');const t=v.trim();if(t&&!skills.some(a=>norm(a)===norm(t))){skills.push(t);added++}}
 return {state:{...s,profile:{...s.profile,employment:e,languageRecords:l,historicalTraining:h,historicalSkills:skills}},added};
}
