import type {State} from '../domain/types.ts';
import type {Vault} from './vault.ts';
import {vaultReferences,missingProof} from '../domain/entryAudit.ts';
export type EntryReport={verified:Set<string>;checked:number;issues:string[];missing:string[];inventory:boolean};
export async function inspectVault(s:State,vault:Vault,active:()=>boolean):Promise<EntryReport>{
 const refs=vaultReferences(s),unique=new Map(refs.map(d=>[d.path+'|'+d.id,d]));
 const issues:string[]=[],verified=new Set<string>();let checked=0,inventory=false;
 try{
  const paths=await vault.listDocumentPaths();
  const expected=new Set(refs.map(d=>d.path));const actual=new Set(paths);
  for(const d of unique.values())if(!actual.has(d.path))issues.push(d.name+' — não localizado no inventário GitHub.');
  const extra=paths.filter(p=>!expected.has(p));if(extra.length)issues.push(extra.length+' objeto(s) sem referência no manifesto atual; preservados.');
  inventory=true;
 }catch{issues.push('Não foi possível enumerar todos os objetos do GitHub; a leitura individual continua.')}
 const queue=[...unique.values()];let cursor=0;
 async function worker(){while(active()&&cursor<queue.length){const d=queue[cursor++];try{
  const bytes=await vault.document(d.path,d.id);
  if(bytes.length!==d.size&&d.size>0)issues.push(d.name+' — tamanho cadastrado divergente, SHA-256 conferido.');
  verified.add(d.id);
 }catch{issues.push(d.name+' — original no GitHub não confirmado (acesso, ausência ou integridade).')}finally{checked++}}}
 await Promise.all([worker(),worker(),worker()]);
 return {verified,checked,issues,missing:missingProof(s),inventory};
}
export function recordEntryAudit(report:EntryReport,local:string,changes:number){
 // Only technical counts in browser storage; no credentials, titles or document content.
 try{const key='career-lab.audit-history.v1';let old:unknown=JSON.parse(localStorage.getItem(key)||'[]');if(!Array.isArray(old))old=[];
 localStorage.setItem(key,JSON.stringify([...((old as unknown[]).slice(-29)),{at:new Date().toISOString(),checked:report.checked,verified:report.verified.size,issues:report.issues.length,missing:report.missing.length,inventory:report.inventory,local,changes}]))}catch{}
}
