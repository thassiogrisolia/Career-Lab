import type {State,Course,Certificate,LocalPending} from './types.ts';
import {normalized} from './review.ts';
import {credentialLabel} from './credentials.ts';
export const DOCUMENTS_VIEW='Documentos arquivados';
export const linkedDocuments=(s:State,c:Course)=>s.docs.filter(d=>d.courseId===c.id||c.docIds.includes(d.id));
export function matchesSearch(query:string,...values:(string|undefined)[]){const terms=normalized(query).split(' ').filter(Boolean),haystack=normalized(values.filter(Boolean).join(' '));return terms.every(t=>haystack.includes(t))}
export function matchCourseSearch(s:State,c:Course,q:string){return matchesSearch(q,c.title,c.institution,c.category,c.completedOn,c.credential?credentialLabel(c.credential.kind):'',...linkedDocuments(s,c).map(d=>d.name))}
export function matchDocumentSearch(s:State,d:Certificate,q:string){const c=s.courses.find(c=>c.id===d.courseId||c.docIds.includes(d.id));return matchesSearch(q,d.name,d.notes,d.verification,d.year,c?.title,c?.institution,c?.category)}
export function matchQueueSearch(s:State,r:LocalPending,q:string){const d=s.docs.find(d=>d.id===r.id);return !normalized(q)||matchesSearch(q,r.source,r.destination)||!!d&&matchDocumentSearch(s,d,q)}
