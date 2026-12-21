import {validateCourse,today} from './courses.ts';
import {validDate} from './certificateIntake.ts';
import {rhPending,docPending,cleanTitle} from './study.ts';
import type {State,LocalPending,Course} from './types.ts';
export const ORGANIZE_FILTER='Pendente organização';
export function activeQueue(s:State){return (s.localQueue||[]).filter(r=>s.docs.some(d=>d.id===r.id))}
export function queueCourse(s:State,r:LocalPending){return s.courses.find(c=>c.id===s.docs.find(d=>d.id===r.id)?.courseId)}
export function canApprove(s:State,r:LocalPending){const d=s.docs.find(d=>d.id===r.id),c=queueCourse(s,r);return !!(r.destination&&!r.conflict&&d&&c?.status==='Concluído')}
export function detectedCount(s:State){return activeQueue(s).filter(r=>!s.docs.find(d=>d.id===r.id)?.path).length}

export function confirmRhAndPrepare(s:State,edited:Course,date=today()){
 const original=s.courses.find(c=>c.id===edited.id);
 if(!original||!rhPending(original))throw Error('Curso não está pendente de RH.');
 if(!validDate(edited.completedOn)||edited.completedOn>today()||!validDate(date)||date>today()||date<edited.completedOn)throw Error('Confira as datas de conclusão e de entrega ao RH.');
 const course:Course={...original,title:edited.title.trim(),institution:edited.institution.trim(),category:edited.category,track:edited.track,completedOn:edited.completedOn,minutes:edited.minutes,status:'Concluído',rhStatus:'Enviado',rhSentOn:date};
 validateCourse(course);
 if(s.courses.some(c=>c.id!==course.id&&c.kind===course.kind&&c.status==='Concluído'&&c.completedOn===course.completedOn&&cleanTitle(c.title)===cleanTitle(course.title)))throw Error('Já existe uma conclusão equivalente. Revise o vínculo antes de confirmar.');
 const radar=s.radar.filter(r=>r.track!=='Acadêmico'&&cleanTitle(r.title)===cleanTitle(course.title));
 if(!course.radarId&&radar.length===1)course.radarId=radar[0].id;
 if(!course.track&&radar.length===1)course.track=radar[0].track;
 const next:State={...s,courses:s.courses.map(c=>c.id===course.id?course:c),radar:s.radar.map(r=>r.id===course.radarId?{...r,status:'Concluído'}:r)};
 const rows=activeQueue(next).filter(r=>queueCourse(next,r)?.id===course.id);
 const ids=rows.filter(r=>canApprove(next,r)&&r.destination.split('/')[0]===(course.kind==='Ministrado'?'Ministrados Thassio':course.completedOn.slice(0,4))).map(r=>r.id);
 return {state:next,ids,remaining:rows.length-ids.length};
}

// Independent status flags; a course may have more than one pending control.
export const ARCHIVE_ACTION_FILTER='Arquivamento pendente';
export const REVIEW_ACTION_FILTER='Revisão pendente (sem RH)';
export function documentStage(s:State,c:Course):'rh'|'review'|'archive'|'none'{
 if(c.status==='Pendente de revisão')return 'review';
 if(rhPending(c))return 'rh';
 if(docPending(s,c)||activeQueue(s).some(r=>queueCourse(s,r)?.id===c.id))return 'archive';
 return 'none';
}
export function archiveActionRows(s:State){return activeQueue(s).filter(r=>{const c=queueCourse(s,r);return !c||c.status==='Concluído'})}
export function documentActions(s:State){
 const counts={rh:0,review:0,archive:0};
 for(const c of s.courses){if(c.status==='Pendente de revisão')counts.review++;if(rhPending(c))counts.rh++;if(docPending(s,c)||activeQueue(s).some(r=>queueCourse(s,r)?.id===c.id))counts.archive++;}
 counts.archive+=activeQueue(s).filter(r=>!queueCourse(s,r)).length;
 return counts;
}

/** The RH delivery action is independent: no course data or file movement changes. */
export function confirmRhDelivery(s:State,id:string,date=today()){
 const course=s.courses.find(c=>c.id===id);if(!course||course.status!=='Concluído'||!rhPending(course))throw Error('Confirme a conclusão primeiro.');
 if(!validDate(date)||date>today()||!validDate(course.completedOn)||date<course.completedOn)throw Error('Confira a data de entrega ao RH.');
 return {...s,courses:s.courses.map(c=>c.id===id?{...c,rhStatus:'Enviado' as const,rhSentOn:date}:c)};
}
