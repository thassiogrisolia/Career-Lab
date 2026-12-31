import {detectCredentialEvidence,type CredentialEvidence} from '../domain/credentialEvidence.ts';
import type {State} from '../domain/types.ts';
import type {Vault} from './vault.ts';
import {vaultReferences,missingProof,explicitCertificateFields} from '../domain/entryAudit.ts';
export type EntryReport={verified:Set<string>;checked:number;issues:string[];missing:string[];inventory:boolean;textChecked:number;credentialEvidence:Map<string,CredentialEvidence>};
export async function inspectVault(s:State,vault:Vault,active:()=>boolean,readText?:(bytes:Uint8Array)=>Promise<string>):Promise<EntryReport>{
 const refs=vaultReferences(s),unique=new Map(refs.map(d=>[d.path+'|'+d.id,d]));
 const issues:string[]=[],verified=new Set<string>(),credentialEvidence=new Map<string,CredentialEvidence>();let checked=0,inventory=false,textChecked=0;const orphanPaths:string[]=[];
 try{
  const paths=await vault.listDocumentPaths();
  const expected=new Set(refs.map(d=>d.path));const actual=new Set(paths);
  for(const d of unique.values())if(!actual.has(d.path))issues.push(d.name+' — não localizado no inventário GitHub.');
  const extra=paths.filter(p=>!expected.has(p));if(extra.length){issues.push(extra.length+' objeto(s) sem referência no manifesto atual; preservados.');orphanPaths.push(...extra);}
  inventory=true;
 }catch{issues.push('Não foi possível enumerar todos os objetos do GitHub; a leitura individual continua.')}
 const queue=[...unique.values()];let cursor=0;
 async function worker(){while(active()&&cursor<queue.length){const d=queue[cursor++];try{
  const bytes=await vault.document(d.path,d.id);
  if(bytes.length!==d.size&&d.size>0)issues.push(d.name+' — tamanho cadastrado divergente, SHA-256 conferido.');
  verified.add(d.id);
  if(readText&&d.mime==='application/pdf'&&s.docs.some(x=>x.id===d.id&&x.path===d.path)){
   try{const text=await readText(bytes);if(text.trim()){textChecked++;credentialEvidence.set(d.id,detectCredentialEvidence(text));const fields=explicitCertificateFields(text);
    const courses=s.courses.filter(c=>c.docIds.includes(d.id)||s.docs.some(x=>x.id===d.id&&x.courseId===c.id));
    if(courses.length===1){const c=courses[0];
     if(fields.minutes!==undefined&&c.hoursUnit!=='ha'&&c.minutes!==fields.minutes)issues.push(c.title+' — carga explícita no PDF: '+fields.minutes+' min; cadastro: '+c.minutes+' min. Conferir antes de corrigir.');
     if(fields.completedOn&&c.completedOn!==fields.completedOn)issues.push(c.title+' — conclusão explícita no PDF: '+fields.completedOn+'; cadastro: '+(c.completedOn||'não informado')+'. Conferir antes de corrigir.');
    }
   }}catch{/* A readable hash is not proof of an extractable text layer. */}
  }
 }catch{issues.push(d.name+' — original no GitHub não confirmado (acesso, ausência ou integridade).')}finally{checked++}}}
 await Promise.all([worker(),worker(),worker()]);
 for(const path of orphanPaths){if(!active())break;const id=path.split('/').pop()!.replace(/\.bin$/,'');try{await vault.document(path,id)}catch{issues.push('Objeto sem vínculo no GitHub com integridade não confirmada: '+id.slice(0,12)+'…')}finally{checked++}}
 return {verified,checked,issues,missing:missingProof(s),inventory,textChecked,credentialEvidence};
}
export function recordEntryAudit(report:EntryReport,local:string,changes:number){
 // Only technical counts in browser storage; no credentials, titles or document content.
 try{const key='career-lab.audit-history.v1';let old:unknown=JSON.parse(localStorage.getItem(key)||'[]');if(!Array.isArray(old))old=[];
 localStorage.setItem(key,JSON.stringify([...((old as unknown[]).slice(-29)),{at:new Date().toISOString(),checked:report.checked,verified:report.verified.size,issues:report.issues.length,missing:report.missing.length,inventory:report.inventory,textChecked:report.textChecked,local,changes}]))}catch{}
}
