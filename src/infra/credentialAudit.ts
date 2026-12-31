import type {State} from '../domain/types.ts';
import type {Vault} from './vault.ts';
import {readCertificateText} from './documents.ts';
import {auditableCourse,detectCredentialEvidence,planCredentialAudit,type CredentialEvidence} from '../domain/credentialEvidence.ts';
export async function auditCredentials(state:State,vault:Vault,progress:(message:string)=>void){
 const courses=state.courses.filter(auditableCourse),docs=state.docs.filter(d=>d.path&&courses.some(c=>d.courseId===c.id||c.docIds.includes(d.id)));
 const unique=[...new Map(docs.map(d=>[d.id,d])).values()],evidence=new Map<string,CredentialEvidence>();
 let cursor=0,done=0,verified=0;
 async function worker(){while(cursor<unique.length){const d=unique[cursor++];try{const original=await vault.document(d.path,d.id);verified++;if(d.mime==='application/pdf'){const text=await readCertificateText(original,true);evidence.set(d.id,detectCredentialEvidence(text));}}catch{/* Unreadable/invalid original stays pending, never inferred from filename. */}finally{done++;progress('Conferindo credenciais: '+done+' de '+unique.length+' originais…')}}}
 await Promise.all([worker(),worker(),worker()]);
 return planCredentialAudit(state,evidence,unique.length,verified);
}
