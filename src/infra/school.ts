import type {State,SchoolDocument} from '../domain/types.ts';
import type {Vault} from './vault.ts';
import {hash} from './crypto.ts';
import {registerSchool,schoolPath,type SchoolInput} from '../domain/school.ts';
import {pdfjs} from './documents.ts';
export async function uploadSchool(file:File,input:SchoolInput,state:State,vault:Vault){
 if(!/\.pdf$/i.test(file.name)||!file.size||file.size>10*1024*1024)throw Error('Selecione o PDF frente e verso de até 10 MB.');
 const bytes=new Uint8Array(await file.arrayBuffer());
 if(new TextDecoder().decode(bytes.slice(0,5))!=='%PDF-')throw Error('O conteúdo não é um PDF válido.');
 const id=await hash(bytes),path=schoolPath(id);
 const doc:SchoolDocument={...input,id,path,name:file.name,size:bytes.length,mime:'application/pdf',addedAt:new Date().toISOString(),institution:input.institution.trim(),notes:input.notes.trim()};
 const next=registerSchool(state,doc);
 const task=pdfjs.getDocument({data:bytes.slice(),isEvalSupported:false});
 try{const pdf=await task.promise;if(!pdf.numPages)throw Error('PDF sem páginas.');}finally{await task.destroy();}
 await vault.ensureInitialized(state);
 await vault.putDocument(path,bytes,id);
 const verified=await vault.document(path,id);
 if(verified.length!==bytes.length)throw Error('Tamanho do comprovante divergente.');
 return next;
}
