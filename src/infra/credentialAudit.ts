import type {State} from '../domain/types.ts';
import type {Vault} from './vault.ts';
import {readCertificateText} from './documents.ts';
import {auditableCourse,detectCredentialEvidence,planCredentialAudit,type CredentialEvidence} from '../domain/credentialEvidence.ts';
export async function auditCredentials(state:State,vault:Vault,progress:(message:string)=>void,checkpoint:(state:State)=>Promise<void>,full=false){
 const courses=state.courses.filter(c=>auditableCourse(c)&&(full||(!c.credential&&state.credentialReviews?.[c.id]?.outcome!=='held')));
 const ids=new Set(courses.map(c=>c.id));
 const docs=state.docs.filter(d=>d.path&&courses.some(c=>d.courseId===c.id||c.docIds.includes(d.id)));
 const unique=[...new Map(docs.map(d=>[d.id,d])).values()],evidence=new Map<string,CredentialEvidence>();
 let done=0,verified=0,current=state,changes=0;
 const checked=new Set<string>();
 async function inspect(id:string){
   if(checked.has(id))return;checked.add(id);
   const d=unique.find(x=>x.id===id);if(!d)return;
   try{const original=await vault.document(d.path,d.id);verified++;
    if(d.mime==='application/pdf'){let timer:ReturnType<typeof setTimeout>|undefined;try{
     const text=await Promise.race([readCertificateText(original,true),new Promise<string>((_,reject)=>{timer=setTimeout(()=>reject(Error('Leitura de PDF excedeu o prazo.')),35000)})]);
     evidence.set(d.id,detectCredentialEvidence(text));
    }finally{if(timer)clearTimeout(timer)}}
   }catch{/* Original não classificado sem evidência; manter pendência. */}
   finally{done++;progress('Conferindo credenciais: '+done+' de '+unique.length+' originais… · '+changes+' classificação(ões) gravada(s).')}
 }
 // Process independent courses in groups: commit each validated record before starting the next group.
 for(let i=0;i<courses.length;i+=3){
  const batch=courses.slice(i,i+3);
  const sources=(c:typeof courses[number])=>unique.filter(d=>d.courseId===c.id||c.docIds.includes(d.id)).map(d=>d.id);
  await Promise.all(batch.map(async c=>{for(const id of sources(c))await inspect(id)}));
  for(const c of batch){
   const local=new Map(sources(c).flatMap(id=>evidence.has(id)?[[id,evidence.get(id)!] as const]:[]));
   const result=planCredentialAudit(current,local);
   if(result.changes){const next={...result.state,updatedAt:new Date().toISOString()};await checkpoint(next);current=next;changes+=result.changes;progress(changes+' classificação(ões) gravada(s) · '+done+' de '+unique.length+' originais conferidos.');}
  }
 }
 const result=planCredentialAudit(state,evidence,unique.length,verified);
 return {...result,state:current,changes,rows:result.rows.filter(r=>ids.has(r.id))};
}
