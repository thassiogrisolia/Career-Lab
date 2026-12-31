import {detectCredentialEvidence,suggestedCredential} from '../domain/credentialEvidence.ts';
import {attendance,excludedHash} from '../domain/review.ts';
import {readWorkbook} from './xlsxReader.ts';import type {Course,State,Certificate} from '../domain/types.ts';import {blankCourse,acceptedPath,suggestedDate,suggestedMinutes,safeLink,statuses} from '../domain/courses.ts';import {hash} from './crypto.ts';import type {Vault} from './vault.ts';import {extract} from './documents.ts';
function val(x:unknown):string{return String(x??'').trim()}
function date(x:unknown,offset:number){if(typeof x==='number'){if(x<=0||x>100000)return '';return new Date((x+offset-25569)*86400000).toISOString().slice(0,10)}const s=val(x);if(/^\d{4}-\d{2}-\d{2}/.test(s))return s.slice(0,10);const m=s.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);return m?m[3]+'-'+m[2]+'-'+m[1]:''}
export async function importExcel(file:File,state:State){
 const w=await readWorkbook(file),sheet=await w.sheet('Cursos'),offset=w.date1904?1462:0;
 const header=sheet?.find(r=>r.number===1)?.cells;
 if(!sheet||val(header?.get(1))!=='ID'||val(header?.get(6))!=='Minutos')throw Error('Planilha incompatível: use a versão Auditoria com aba Cursos.');
 const courses=structuredClone(state.courses),docs=structuredClone(state.docs);
 for(const row of sheet){
  if(row.number===1)continue;const g=(n:number)=>row.cells.get(n),id=val(g(1));if(!id||!val(g(2)))continue;
  if(courses.some(c=>c.id===id)||state.excludedCourses?.some(c=>c.id===id))continue;
  const minutes=Number(g(6));if(!Number.isInteger(minutes)||minutes<0)throw Error('Carga horária inválida na linha '+row.number+' da aba Cursos.');
  const status=val(g(18));if(status&&!statuses.includes(status as Course['status']))throw Error('Status inválido na linha '+row.number+'.');
  courses.push({...blankCourse(id),title:val(g(2)),category:val(g(3)),institution:val(g(4)),completedOn:date(g(5),offset),minutes,expiresOn:date(g(7),offset),renewalId:val(g(8)),kind:/ministrado/i.test(val(g(9)))?'Ministrado':/trilha/i.test(val(g(9)))?'Trilha agregada':'Individual',status:(status||'Concluído') as Course['status'],notes:val(g(10)),verification:val(g(17))||'Conferido',investment:Number(g(19))||0,validationUrl:safeLink(val(g(20)))});
 }
 const audit=await w.sheet('Auditoria');
 if(audit){
  const ah=audit.find(r=>r.number===10)?.cells;
  if(val(ah?.get(11))!=='SHA-256 do arquivo')throw Error('Cabeçalho da auditoria incompatível.');
  for(const row of audit){
   if(row.number<11)continue;const g=(n:number)=>row.cells.get(n),id=val(g(11)).toLowerCase(),courseId=val(g(1));
   if(!id&&!courseId)continue;if(!/^[a-f0-9]{64}$/.test(id))throw Error('SHA-256 inválido na linha '+row.number+' da Auditoria.');
   if(docs.some(d=>d.id===id)||excludedHash(state,id)||state.excludedCourses?.some(c=>c.id===courseId))continue;
   const c=courses.find(x=>x.id===courseId);if(!c)throw Error('Curso não encontrado para certificado na linha '+row.number+' da Auditoria.');
   const name=val(g(9)),year=c.completedOn.slice(0,4)||'0000';
   const d:Certificate={id,name,year,mime:mimeFor(name),size:0,path:'',courseId,verification:val(g(3)),method:val(g(4)),checkedOn:date(g(5),offset),signature:val(g(6)),validationUrl:safeLink(val(g(8))),notes:val(g(10))};
   docs.push(d);c.docIds=[...new Set([...c.docIds,id])];if(!c.validationUrl)c.validationUrl=d.validationUrl;
  }
 }
 return {...state,courses,docs};
}
function mimeFor(name:string){return /\.pdf$/i.test(name)?'application/pdf':/\.png$/i.test(name)?'image/png':/\.webp$/i.test(name)?'image/webp':'image/jpeg'}
export async function scanFiles(files:File[],state:State,vault:Vault,progress:(s:string)=>void){let s:State=structuredClone(state);let imported=0,skipped=0;const failures:string[]=[];for(const f of files){const path=f.webkitRelativePath?f.webkitRelativePath.split('/').slice(1).join('/'):f.name;if(!acceptedPath(path)||attendance(f.name)){skipped++;continue}if(f.size>10*1024*1024){failures.push(f.name+': maior que 10 MB');continue}try{progress('Importando '+f.name);const bytes=new Uint8Array(await f.arrayBuffer()),id=await hash(bytes);if(excludedHash(s,id)||s.schoolDocs?.some(d=>d.id===id)){skipped++;continue}let d=s.docs.find(x=>x.id===id);if(d?.path){skipped++;continue}const mime=mimeFor(f.name);if(!d){const info=await extract(bytes,mime);const c=blankCourse();c.credential=suggestedCredential(detectCredentialEvidence(info.text));c.rhStatus='Pendente';c.title=f.name.replace(/\.[^.]+$/,'');c.completedOn=suggestedDate(f.name);c.minutes=suggestedMinutes(f.name);c.validationUrl=info.qr;c.notes='Importação automática: conferir título, emissor, carga horária, conclusão e categoria. '+info.text.slice(0,400);c.docIds=[id];c.verification=info.qr?'QR lido':'Pendente';const year=c.completedOn.slice(0,4)||(/^\d{4}\//.test(path)?path.slice(0,4):'0000');d={id,name:f.name,year,mime,size:f.size,path:'',courseId:c.id,verification:c.verification,validationUrl:info.qr,method:'SHA-256 e extração local',checkedOn:'',signature:'Não avaliada',notes:'Revisão necessária'};s.courses.push(c);s.docs.push(d)}const remote='vault/documents/'+d.year+'/'+id+'.bin';await vault.putDocument(remote,bytes,id);d.path=remote;d.size=f.size;d.mime=mime;imported++}catch(e){failures.push(f.name+': '+(e instanceof Error?e.message:'falha'))}}return{state:s,imported,skipped,failures}}
