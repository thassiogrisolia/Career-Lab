import type {State,LocalPending} from './types.ts';
export const ORGANIZE_FILTER='Pendente organização';
export function activeQueue(s:State){return (s.localQueue||[]).filter(r=>s.docs.some(d=>d.id===r.id))}
export function queueCourse(s:State,r:LocalPending){return s.courses.find(c=>c.id===s.docs.find(d=>d.id===r.id)?.courseId)}
export function canApprove(s:State,r:LocalPending){const d=s.docs.find(d=>d.id===r.id),c=queueCourse(s,r);return !!(r.destination&&!r.conflict&&d&&c?.status==='Concluído'&&(c.rhStatus==='Enviado'||c.rhStatus==='Não se aplica'||(d.path&&!c.rhStatus)))}
export function detectedCount(s:State){return activeQueue(s).filter(r=>!s.docs.find(d=>d.id===r.id)?.path).length}
