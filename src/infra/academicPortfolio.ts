import JSZip from 'jszip';
import type {State} from '../domain/types.ts';
import type {Vault} from './vault.ts';
import {parseAcademicPortfolio,mergeAcademicPortfolio} from '../domain/academicPortfolio.ts';
import {hash} from './crypto.ts';
import {uploadSchool} from './school.ts';
export async function importAcademicPortfolio(file:File,state:State,vault:Vault,progress:(s:string)=>void){
 if(file.size>40*1024*1024)throw Error('Pacote maior que 40 MB.');
 const zip=await JSZip.loadAsync(await file.arrayBuffer());
 const meta=zip.file('academic-portfolio.json');if(!meta)throw Error('Pacote acadêmico inválido.');
 const p=parseAcademicPortfolio(await meta.async('string'));
 const prepared=await Promise.all(p.documents.map(async spec=>{
  const entry=zip.file(spec.file);if(!entry)throw Error('PDF ausente: '+spec.label);
  const bytes=await entry.async('uint8array');
  if(bytes.length>10*1024*1024||await hash(bytes)!==spec.sha256)throw Error('Integridade divergente: '+spec.label);
  return {spec,bytes};
 }));
 let next=mergeAcademicPortfolio(state,p);
 for(const {spec,bytes} of prepared){
  progress('Conferindo '+spec.label);
  const known=(next.schoolDocs||[]).find(d=>d.id===spec.sha256);
  if(known){await vault.document(known.path,known.id);continue;}
  next=await uploadSchool(new File([new Uint8Array(bytes).buffer],spec.file.split('/').pop()!,{type:'application/pdf'}),{level:'Graduação',institution:p.institution,completedOn:'',notes:spec.label+' · '+spec.status},next,vault);
 }
 return next;
}
