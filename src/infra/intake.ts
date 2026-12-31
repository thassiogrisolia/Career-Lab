import {matchingCourse} from '../domain/study.ts';
import {excludedHash} from '../domain/review.ts';
import type {State,Course,Certificate} from '../domain/types.ts';
import type {Vault} from './vault.ts';
import {hash} from './crypto.ts';
import {detectCredentialEvidence,suggestedCredential} from '../domain/credentialEvidence.ts';
import {validateCredential,type Credential} from '../domain/credentials.ts';
import {extract} from './documents.ts';
import {suggestCertificate,certificateYear,documentPath} from '../domain/certificateIntake.ts';
import {blankCourse,safeLink,validateCourse} from '../domain/courses.ts';
export type Intake={id:string;name:string;mime:string;bytes:Uint8Array;course:Course;excerpt:string;existingId:string;duplicate:boolean;qr:string;suggestedCredential?:Credential};
export async function inspectCertificate(file:File,state:State):Promise<Intake>{
 if(!/\.(pdf|png|jpe?g|webp)$/i.test(file.name)||file.size<=0||file.size>10*1024*1024)throw Error('Selecione um PDF, PNG, JPG ou WEBP de até 10 MB.');
 const bytes=new Uint8Array(await file.arrayBuffer()),id=await hash(bytes);
 const mime=/\.pdf$/i.test(file.name)?'application/pdf':/\.png$/i.test(file.name)?'image/png':/\.webp$/i.test(file.name)?'image/webp':'image/jpeg';
 const existing=state.docs.find(d=>d.id===id),linked=state.courses.find(c=>c.id===existing?.courseId);
 const info=existing?.path?{text:'',qr:existing.validationUrl}:await extract(bytes,mime);
 const s=suggestCertificate(file.name,info.text,info.qr);
 const credential=suggestedCredential(detectCredentialEvidence(info.text));
 const course=linked?structuredClone(linked):{...blankCourse(),credential,title:s.title,institution:s.institution,completedOn:s.completedOn,minutes:s.minutes,validationUrl:s.validationUrl,status:'Pendente de revisão' as const,verification:info.qr?'QR lido':'Pendente'};
 return {id,name:file.name,mime,bytes,course,excerpt:s.textExcerpt,existingId:linked?.id||matchingCourse(state,s.title,s.completedOn,s.minutes)?.id||'',duplicate:!!existing?.path,qr:info.qr,suggestedCredential:credential};
}
export async function commitCertificate(item:Intake,course:Course,existingId:string,state:State,vault:Vault){
 if(state.schoolDocs?.some(d=>d.id===item.id))throw Error('Este arquivo já está em Acadêmico → Comprovantes escolares.');
 if(excludedHash(state,item.id))throw Error('Documento arquivado. Restaure-o pela Auditoria antes de importar novamente.');const known=state.docs.find(d=>d.id===item.id);
 if(known?.path)return {state,duplicate:true};
 const s=structuredClone(state);
 const linked=existingId?s.courses.find(c=>c.id===existingId):undefined;
 if(existingId&&!linked)throw Error('Curso existente não encontrado.');
 const c=linked||structuredClone(course);
 if(known?.courseId&&known.courseId!==c.id)throw Error('O original já está vinculado a outro curso; revise o vínculo antes de enviar.');
 // Archiving an original does not confirm delivery to RH.
 validateCourse(c);validateCredential(c);
 const year=certificateYear(c.completedOn),path=documentPath(year,item.id);
 await vault.putDocument(path,item.bytes,item.id);
 await vault.document(path,item.id);
 const old=s.docs.find(d=>d.id===item.id);
 const d:Certificate={id:item.id,name:old?.name||item.name,year,mime:item.mime,size:item.bytes.length,path,courseId:c.id,verification:old?.verification||(item.qr?'QR lido':'Conferido'),validationUrl:safeLink(old?.validationUrl||c.validationUrl||item.qr),method:old?.method||'SHA-256 e conferência de cadastro',checkedOn:old?.checkedOn||'',signature:old?.signature||'Não avaliada',notes:old?.notes||'Autenticação externa não realizada'};
 if(old)s.docs=s.docs.map(x=>x.id===d.id?d:x);else s.docs.push(d);
 s.courses=s.courses.map(x=>({...x,docIds:x.docIds.filter(id=>id!==d.id)}));
 const target=s.courses.find(x=>x.id===c.id);
 if(target){target.docIds=[...new Set([...target.docIds,d.id])];if(!target.validationUrl)target.validationUrl=d.validationUrl;if(!target.credential&&item.suggestedCredential&&!state.docs.some(other=>other.path&&(other.courseId===target.id||target.docIds.includes(other.id))))target.credential=item.suggestedCredential;}
 else{s.courses.push({...c,rhStatus:c.kind==='Individual'?(c.rhStatus||'Pendente'):c.rhStatus,docIds:[d.id]});}
 return {state:s,duplicate:false};
}
