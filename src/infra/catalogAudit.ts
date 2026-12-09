import type {State} from '../domain/types.ts';
import type {Vault} from './vault.ts';
import {pdfjs} from './documents.ts';
import {planCatalogMaintenance} from '../domain/catalogMaintenance.ts';
export async function auditCatalog(state:State,vault:Vault,progress:(s:string)=>void){
 const ids=new Set(state.courses.filter(c=>c.status==='Concluído'&&c.category==='A classificar').flatMap(c=>[...c.docIds,...state.docs.filter(d=>d.courseId===c.id).map(d=>d.id)]));
 const docs=state.docs.filter(d=>ids.has(d.id)&&d.path&&d.mime==='application/pdf');
 const texts:Record<string,string>={};const failures:string[]=[];let readable=0;
 for(let i=0;i<docs.length;i++){
  const d=docs[i];progress('Conferindo certificado '+(i+1)+' de '+docs.length+'…');
  try{const bytes=await vault.document(d.path,d.id);const pdf=await pdfjs.getDocument({data:bytes.slice(),isEvalSupported:false}).promise;try{let t='';for(let p=1;p<=pdf.numPages;p++){const page=await pdf.getPage(p);const content=await page.getTextContent();t+=' '+content.items.map(x=>'str'in x?x.str:'').join(' ')}texts[d.id]=t.trim();if(t.trim())readable++;else failures.push(d.name+' — PDF digitalizado, sem camada textual; classificação baseada nos metadados auditados.')}finally{await pdf.destroy()}}catch{failures.push(d.name+' — não foi possível ler o original neste momento.')}
 }
 const plan=planCatalogMaintenance(state,texts);return {...plan,readable,inspected:docs.length,warnings:[...plan.warnings,...failures]};
}
