import {approvedProfileTranslations,type TranslationEntry} from './profileLanguage.ts';
import {researchPresentation,type ResearchPresentation} from './academicPortfolio.ts';
import type {State,Course,Employment} from './types.ts';
import {cvModel,courseLine} from './curriculum.ts';
import {durationCoverage} from './durationAudit.ts';
import {courseDate,courseDuration} from './courses.ts';
import {sortedEmployment} from './trajectory.ts';
import {technicalTopicsForCourse} from './technicalTraining.ts';import {presentedCredential,type PresentedCredential} from './credentials.ts';
export type PresentedCourse={trainingTopics?:string[];credential?:PresentedCredential;id:string;title:string;institution:string;duration:string;date:string;line:string};
export type ProfilePresentation={attachments?:import('./shareDocuments.ts').SharedAttachment[];research?:ResearchPresentation;englishTranslations?:TranslationEntry[];name:string;headline:string;company:string;location:string;contact:string;links:{label:string;url:string}[];sections:{title:string;lines:string[]}[];totals:{count:number;minutes:number;unknownDuration?:number;declaredOnlyDuration?:number};areas:number;employment:Employment[];featured:PresentedCourse[];groups:{name:string;courses:PresentedCourse[]}[];taught:PresentedCourse[]};
/** Explicit display projection; never serializes State, certificates, vault paths, or account credentials. */
export function profilePresentation(state:State,external=false):ProfilePresentation{
 const cv=cvModel(state,'complete'),coverage=durationCoverage(state);
 const course=(c:Course,i:number):PresentedCourse=>({id:String(i),title:c.title,institution:c.institution,duration:courseDuration(c),date:courseDate(c),line:courseLine(c),...(technicalTopicsForCourse(state,c).length?{trainingTopics:technicalTopicsForCourse(state,c)}:{}),...(c.credential?{credential:presentedCredential(c,external)}:{})});
 const employment=sortedEmployment(state).map((e,i):Employment=>({id:String(i),company:e.company,role:e.role,start:e.start,end:e.end,ongoing:e.ongoing,description:e.description,source:'',progression:(e.progression||[]).map(p=>({role:p.role,start:p.start,end:p.end,description:p.description}))}));
 const result:ProfilePresentation={name:cv.name,headline:cv.headline,company:cv.company,location:cv.location,contact:external?'':cv.contact,links:cv.links.map(l=>({label:l.label,url:l.url})),sections:cv.sections.filter(s=>!external||s.title!=='Recomendações profissionais').map(s=>({title:s.title,lines:[...s.lines]})),totals:{count:cv.totals.count,minutes:cv.totals.minutes,unknownDuration:coverage.unknown,declaredOnlyDuration:coverage.declaredOnly},areas:cv.totals.groups.filter(g=>g.count).length,employment,featured:cv.featured.map(course),groups:cv.groups.map(g=>({name:g.name,courses:g.courses.map(course)})),taught:cv.taught.map(course)};
 const research=researchPresentation(state);if(research)result.research=research;
 const translations=approvedProfileTranslations(result,state.profile.englishTranslations||[]);if(translations.length)result.englishTranslations=translations;return result;
}
export const SHARE_MAX_MINUTES=365*24*60;
export function durationMinutes(days:number,hours:number,minutes:number):number{
 if(![days,hours,minutes].every(n=>Number.isSafeInteger(n)&&n>=0))throw Error('Informe dias, horas e minutos inteiros, não negativos.');
 const total=days*1440+hours*60+minutes;
 if(!Number.isSafeInteger(total)||total<1||total>SHARE_MAX_MINUTES)throw Error('Escolha um prazo de 1 minuto a 365 dias.');
 return total;
}
export const validShareToken=(token:string)=>/^[a-f0-9]{64}$/.test(token);
export function newShareToken(){return Array.from(crypto.getRandomValues(new Uint8Array(32)),x=>x.toString(16).padStart(2,'0')).join('');}
