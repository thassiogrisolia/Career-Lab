import type {State} from './types.ts';
import {counted} from './courses.ts';
export const CHUNK_SIZE=120000,MAX_ATTACHMENTS=5,MAX_ATTACHMENT_BYTES=10*1024*1024,MAX_TOTAL_BYTES=20*1024*1024;
export type SharedAttachment={id:string;label:string;kind:string;size:number;sha256:string;chunks:number;mime:string};
export type ShareCandidate={id:string;path:string;label:string;kind:string;size:number;mime:string;defaultSelected:boolean};
export function shareCandidates(s:State):ShareCandidate[]{
 const a=(s.academicPortfolio?.documents||[]).filter(d=>d.shareable&&['defense','thesis','filtered','project'].includes(d.kind)).flatMap(d=>{
  const doc=s.schoolDocs?.find(x=>x.id===d.sha256&&x.level==='Graduação');
  return doc?[{id:doc.id,path:doc.path,label:d.label,kind:d.kind,size:doc.size,mime:doc.mime,defaultSelected:d.kind==='defense'}]:[];
 });
 const c=s.docs.flatMap(d=>{const course=s.courses.find(c=>c.id===d.courseId&&counted(c));return course&&d.path&&['application/pdf','image/png','image/jpeg','image/webp'].includes(d.mime)?[{id:d.id,path:d.path,label:course.title+' — '+d.name,kind:'certificate',size:d.size,mime:d.mime,defaultSelected:false}]:[]});
 return [...a,...c].filter(d=>d.size>0&&d.size<=MAX_ATTACHMENT_BYTES&&/^[a-f0-9]{64}$/.test(d.id));
}
export function describeAttachments(docs:ShareCandidate[]):SharedAttachment[]{
 if(docs.length>MAX_ATTACHMENTS||docs.reduce((n,d)=>n+d.size,0)>MAX_TOTAL_BYTES)throw Error('Selecione até cinco documentos, total máximo de 20 MB.');
 return docs.map((d,i)=>({id:'doc'+i,label:d.label,kind:d.kind,size:d.size,sha256:d.id,chunks:Math.ceil(d.size/CHUNK_SIZE),mime:d.mime}));
}
export function validateAttachment(d:SharedAttachment){
 if(!d||!/^doc[0-4]$/.test(d.id)||!d.label||d.label.length>2000||!Number.isSafeInteger(d.size)||d.size<1||d.size>MAX_ATTACHMENT_BYTES||d.chunks!==Math.ceil(d.size/CHUNK_SIZE)||!/^[a-f0-9]{64}$/.test(d.sha256)||!['application/pdf','image/png','image/jpeg','image/webp'].includes(d.mime))throw Error('Documento compartilhado inválido.');
}
