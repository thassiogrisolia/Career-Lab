import type {State,SchoolDocument,SchoolLevel} from './types.ts';
import {validDate} from './certificateIntake.ts';
import {today,dateBr} from './courses.ts';
export const schoolLevels=['Ensino Fundamental','Ensino Médio'] as const;
export type SchoolInput=Pick<SchoolDocument,'level'|'institution'|'completedOn'|'notes'>;
export function schoolPath(id:string){if(!/^[a-f0-9]{64}$/.test(id))throw Error('Hash inválido.');return 'vault/school-documents/'+id+'.bin'}
export function validateSchoolInput(input:SchoolInput){
 if(input.level!=='Graduação'&&!schoolLevels.some(l=>l===input.level))throw Error('Selecione a etapa escolar.');
 if(input.completedOn&&(!validDate(input.completedOn)||input.completedOn>today()))throw Error('Data de conclusão inválida.');
}
export function schoolDuplicate(s:State,id:string){return (s.schoolDocs||[]).some(d=>d.id===id)}
export function registerSchool(s:State,doc:SchoolDocument):State{
 validateSchoolInput(doc);
 if(doc.path!==schoolPath(doc.id)||doc.mime!=='application/pdf'||!Number.isInteger(doc.size)||doc.size<=0||doc.size>10*1024*1024)throw Error('Documento escolar inválido.');
 if(schoolDuplicate(s,doc.id))throw Error('Este comprovante já está cadastrado.');
 if(s.docs.some(d=>d.id===doc.id)||s.excludedDocs?.some(d=>d.id===doc.id))throw Error('Este arquivo já consta na biblioteca de cursos. Confira o registro existente antes de importar.');
 return {...s,schoolDocs:[...(s.schoolDocs||[]),doc]};
}
export function schoolEducationLines(s:State){return schoolLevels.flatMap(level=>{
 const docs=(s.schoolDocs||[]).filter(d=>d.level===level);
 if(!docs.length)return [];
 const metadata=[...new Set(docs.map(d=>[d.institution,d.completedOn?dateBr(d.completedOn):''].filter(Boolean).join(' · ')).filter(Boolean))];
 return [level+' — comprovante escolar arquivado'+(metadata.length?' · '+metadata.join('; '):'')];
})}
