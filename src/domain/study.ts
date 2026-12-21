import type {Course,State,RadarItem,Track} from './types.ts';
import {blankCourse,validateCourse,counted,today} from './courses.ts';
import {validDate} from './certificateIntake.ts';
import {normalized,mergeCourses} from './review.ts';
import {credentialFilenameMatches} from './credentials.ts';
export const tracks=['TIC','Rodovias','Aleatória'] as const;
export const trackLabel:Record<Track,string>={TIC:'Trilha TIC',Rodovias:'Trilha Concessões Rodoviárias',Aleatória:'Trilha Aleatória',Acadêmico:'Trilha Acadêmica'};
export const RH_FILTER='Pendente de envio ao RH', DOC_FILTER='Pendente de arquivamento';
export function hasDocument(s:State,c:Course){return s.docs.some(d=>!!d.path&&(d.courseId===c.id||c.docIds.includes(d.id)))}
export function rhPending(c:Course){return c.rhStatus==='Pendente'&&(c.status==='Concluído'||c.status==='Pendente de revisão')}
export function docPending(s:State,c:Course){return !!c.rhStatus&&(c.status==='Concluído'||c.status==='Pendente de revisão')&&!hasDocument(s,c)}
export function guardRh(s:State){if(s.courses.some(rhPending))throw Error('Há certificados aguardando envio ao RH. Registre o envio ou indique que não se aplica antes de solicitar a importação em lote.')}
export function completeStudy(s:State,input:Pick<Course,'title'|'institution'|'completedOn'|'minutes'|'track'>,radar?:RadarItem):State{
 const c:Course={...blankCourse(),...input,title:input.title.trim(),institution:input.institution.trim(),category:input.track==='TIC'?'TIC e dados':input.track==='Rodovias'?'Infraestrutura rodoviária':'A classificar',status:'Concluído',rhStatus:'Pendente',rhSentOn:'',studyTracked:true,radarId:radar?.id};
 if(!validDate(c.completedOn)||c.completedOn>today())throw Error('Informe uma data de conclusão válida.');
 validateCourse(c);
 if(s.courses.some(x=>counted(x)&&((radar&&x.radarId===radar.id)||(normalized(x.title)===normalized(c.title)&&x.completedOn===c.completedOn))))throw Error('Treinamento já cadastrado. Edite a ficha existente.');
 return {...s,courses:[...s.courses,c],radar:s.radar.map(x=>x.id===radar?.id?{...x,status:'Concluído'}:x)};
}
export function studyMinutes(s:State,day:string){const registered=s.courses.filter(c=>counted(c)&&c.studyTracked&&c.minutes<=1440&&c.completedOn===day).reduce((n,c)=>n+c.minutes,0);return Math.max(s.agenda[day]||0,registered)}
export function setRh(s:State,id:string,status:NonNullable<Course['rhStatus']>,date=today()):State{
 if(status==='Enviado'&&(!validDate(date)||date>today()))throw Error('Informe uma data de envio válida.');
 return {...s,courses:s.courses.map(c=>c.id===id?{...c,rhStatus:status,rhSentOn:status==='Enviado'?date:''}:c)}
}
export function cleanTitle(s:string){return normalized(s.replace(/\.[a-z]{2,5}$/i,'').replace(/\d{4}[-.]\d{2}[-.]\d{2}/g,'').replace(/\([^)]*\d+\s*(?:h|min)[^)]*\)/gi,'').replace(/^certificado\s*[-:]?\s*/i,''))}
export function matchingCourse(s:State,title:string,date:string,minutes:number){
 if(!validDate(date)||!minutes)return undefined;
 const a=s.courses.filter(c=>counted(c)&&c.studyTracked&&c.completedOn===date&&c.minutes===minutes&&(cleanTitle(c.title)===cleanTitle(title)||credentialFilenameMatches(s,c,title)));
 return a.length===1?a[0]:undefined;
}
export function reconcileStudy(s:State):State{
 let next=s;
 for(const c of s.courses.filter(x=>x.status==='Pendente de revisão'&&x.kind==='Individual')){
  const target=matchingCourse(next,c.title,c.completedOn,c.minutes);
  if(target&&target.rhStatus!=='Pendente'&&c.docIds.length&&c.docIds.every(id=>next.docs.some(d=>d.id===id&&d.path)))next=mergeCourses(next,c.id,target.id);
 }
 return next;
}
