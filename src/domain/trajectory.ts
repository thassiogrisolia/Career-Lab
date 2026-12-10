import type {State,Employment,LanguageRecord,HistoricalTraining,CareerStage} from './types.ts';
import {counted} from './courses.ts';
import {validDate} from './certificateIntake.ts';
export const historicalStatuses=['A recuperar','Não concluído','Vinculado','Sem comprovante','Sem certificação emitida'] as const;
export const languageEvidence=['Autodeclarado — sem certificado','Comprovado'] as const;
const norm=(s:string)=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
const period=(s:string)=>!s||(/^\d{4}$/.test(s)&&Number(s)>=1900&&Number(s)<=new Date().getFullYear())||(/^\d{4}-(0[1-9]|1[0-2])$/.test(s)&&Number(s.slice(0,4))>=1900&&Number(s.slice(0,4))<=new Date().getFullYear())||validDate(s);
export function periodLabel(s:string){if(!s)return 'A confirmar';const [y,m,d]=s.split('-');return d?d+'/'+m+'/'+y:m?m+'/'+y:y}
const seniority=(role:string)=>{const t=norm(role).split(' ');return t.includes('junior')?1:t.includes('pleno')?2:t.includes('senior')?3:0};
export function careerPromotions(e:Employment):{from:string;to:string;date:string}[]{
 const stages=[...(e.progression||[])].filter(x=>x.start&&x.role).sort((a,b)=>a.start.localeCompare(b.start));
 const result:{from:string;to:string;date:string}[]=[];
 for(let i=1;i<stages.length;i++){const a=stages[i-1],b=stages[i];if(a.start<b.start&&seniority(a.role)>0&&seniority(b.role)>seniority(a.role))result.push({from:a.role,to:b.role,date:b.start});}
 // Older consolidated entries may contain an explicitly stated transition but no structured stages.
 // No inference from job tenure, employer change, or a single seniority level.
 if(!result.length&&!stages.length){
  const match=e.role.match(/\b(j[uú]nior|pleno)\s*(?:a|para|→|->)\s*(pleno|s[eê]nior)\b/i);
  if(match&&seniority(match[1])<seniority(match[2])){
   const year=e.description.match(/(?:progress[aã]o de cargo|promo[cç][aã]o)\s+em\s+((?:19|20)\d{2})\b/i)?.[1]||'';
   result.push({from:match[1],to:match[2],date:year});
  }
 }
 return result;
}
export function promotionLine(p:ReturnType<typeof careerPromotions>[number]){return 'Promoção profissional'+(p.date?' · '+periodLabel(p.date):'')+': '+p.from+' → '+p.to}
export function stageLine(e:CareerStage){return [e.role,periodLabel(e.start)+' a '+periodLabel(e.end),e.description].filter(Boolean).join(' · ')}
export function employmentLine(e:Employment){return [e.role+' — '+e.company,periodLabel(e.start)+' a '+(e.ongoing?'Atual':periodLabel(e.end)),e.description,...(e.progression||[]).map(stageLine)].filter(Boolean).join(' · ')}
export function topicExcluded(s:State,title:string){const t=' '+norm(title)+' ';return (s.profile.excludedTopics||[]).some(x=>!!norm(x)&&t.includes(' '+norm(x)+' '))}

// Explicit institution is preferred. For legacy imports, recognize institutional
// names followed by campus/location, never arbitrary notes or source metadata.
export function languageInstitution(l:LanguageRecord){
 if(l.institution!==undefined)return l.institution.trim();
 const first=(l.source||'').split(';')[0].trim();
 if(/\b(?:curr[ií]culo|declara[cç][aã]o|autodeclarad[oa]|certificado|profici[eê]ncia|a confirmar)\b/i.test(first))return '';
 return /^(?:[A-ZÁÉÍÓÚÇ]{2,12}(?:\s*[—–-]\s*|,\s*)|(?:Universidade|Instituto|Escola|Faculdade|Centro Universitário)\s+)/.test(first)?first:'';
}
export function languageLine(l:LanguageRecord){return [l.language+' — '+l.level,languageInstitution(l)].filter(Boolean).join(' · ')}
export function sortedEmployment(s:State){return [...(s.profile.employment||[])].sort((a,b)=>Number(b.ongoing)-Number(a.ongoing)||b.start.localeCompare(a.start)||b.end.localeCompare(a.end))}
const trainingName=(s:string)=>norm(s).replace(/^(?:curso|treinamento|minicurso|workshop) (?:de )?/,'');
export function trainingCandidates(s:State,t:HistoricalTraining){
 const names=[t.title,...(t.aliases||[])].map(trainingName).filter(Boolean);
 return s.courses.filter(c=>counted(c)&&names.includes(trainingName(c.title))&&(!t.year||c.completedOn.slice(0,4)===t.year));
}
export function confirmedTrainingCandidate(s:State,t:HistoricalTraining){
 if(!t.year||!t.institution)return undefined;
 const matches=trainingCandidates(s,t).filter(c=>trainingName(c.title)===trainingName(t.title)&&norm(c.institution)===norm(t.institution));
 return matches.length===1&&hasTrainingEvidence(s,matches[0].id)?matches[0]:undefined;
}
export function hasTrainingEvidence(s:State,id:string){const c=s.courses.find(x=>x.id===id&&counted(x));return !!c&&s.docs.some(d=>!!d.path&&(d.courseId===id||c.docIds.includes(d.id)))}
export function historyStage(s:State,t:HistoricalTraining){return t.status==='Vinculado'&&!hasTrainingEvidence(s,t.courseId||'')?'A recuperar':t.status}
export function validateEmployment(e:Employment){if(!e.company.trim()||!e.role.trim()||!period(e.start)||!period(e.end)||(e.ongoing&&e.end)||(!e.ongoing&&e.start&&e.end&&e.end.slice(0,Math.min(e.start.length,e.end.length))<e.start.slice(0,Math.min(e.start.length,e.end.length))))throw Error('Confira empresa, cargo e período (AAAA, AAAA-MM ou AAAA-MM-DD).');for(const stage of e.progression||[]){if(!stage.role.trim()||!period(stage.start)||!period(stage.end)||(stage.start&&stage.end&&stage.end.slice(0,Math.min(stage.start.length,stage.end.length))<stage.start.slice(0,Math.min(stage.start.length,stage.end.length))))throw Error('Confira o cargo e as datas da progressão.');}}
export function validateLanguage(l:LanguageRecord){if(!l.language.trim()||!l.level.trim()||!languageEvidence.includes(l.evidence))throw Error('Confira idioma, nível e evidência.')}
export function uncertifiedTrainings(s:State){return (s.profile.historicalTraining||[]).filter(t=>t.status==='Sem certificação emitida')}
export function uncertifiedTrainingLine(t:HistoricalTraining){const c=t.corporateTraining;return [t.title,t.institution,periodLabel(c?.period||t.year),c?.modality,c?.contractor?'Contratante: '+c.contractor:'','Concluído — sem certificação emitida (autodeclarado)','Carga horária não informada'].filter(Boolean).join(' · ')}
export function trainingSkills(s:State){return uncertifiedTrainings(s).flatMap(t=>t.corporateTraining?.skills||[]).map(x=>x.trim()).filter(Boolean)}
export function validateHistorical(t:HistoricalTraining,s:State){if(!t.title.trim()||!period(t.year)||t.year.length>4||!historicalStatuses.includes(t.status)||(t.status==='Vinculado'&&!hasTrainingEvidence(s,t.courseId||'')))throw Error('Confira título, ano, status e certificado vinculado.');if(t.status==='Sem certificação emitida'&&t.courseId)throw Error('Treinamento sem certificado não pode ter vínculo documental.');if(t.corporateTraining&&(!period(t.corporateTraining.period)||t.corporateTraining.period&&t.year&&t.corporateTraining.period.slice(0,4)!==t.year))throw Error('Confira o período do treinamento.');}
function record(v:unknown){if(!v||typeof v!=='object'||Array.isArray(v))throw Error('Registro inválido.');return v as Record<string,unknown>}
function str(r:Record<string,unknown>,k:string,max=4000){const v=r[k];if(v===undefined)return '';if(typeof v!=='string'||v.length>max)throw Error('Campo inválido: '+k);return v.trim()}
function arr(r:Record<string,unknown>,k:string){const v=r[k];if(v===undefined)return [];if(!Array.isArray(v)||v.length>300)throw Error('Lista inválida: '+k);return v}
export function importTrajectory(s:State,raw:string):{state:State;added:number;updated:number}{
 if(raw.length>200000)throw Error('Importação muito grande.');
 const r=record(JSON.parse(raw));if(r.schema!==1)throw Error('Formato de trajetória desconhecido.');
 let e=[...(s.profile.employment||[])];const l=[...(s.profile.languageRecords||[])],h=[...(s.profile.historicalTraining||[])],skills=[...(s.profile.historicalSkills||[])],excludedTopics=[...(s.profile.excludedTopics||[])],professionalAreas=[...(s.profile.professionalAreas||[])];let added=0,updated=0;
 const reconcile=r.reconcile===true;
 for(const v of arr(r,'areas')){if(typeof v!=='string'||!norm(v)||v.length>200)throw Error('Área profissional inválida.');if(!professionalAreas.some(a=>norm(a)===norm(v))){professionalAreas.push(v.trim());added++}}
 // Supplement an existing employment without replacing dates, official role, progression or user edits.
 for(const v of arr(r,'employmentUpdates')){const x=record(v),company=str(x,'company',200),role=str(x,'role',200),start=str(x,'start',10),description=str(x,'description'),source=str(x,'source',600);const matches=e.filter(a=>norm(a.company)===norm(company)&&norm(a.role)===norm(role)&&a.start===start);if(matches.length!==1)throw Error('Vínculo não identificado de forma única: '+company+'. Confira o cadastro antes de importar.');if(!description)throw Error('Descrição de atualização vazia.');const old=matches[0],placeholder=str(x,'replaceDescription');const nextDescription=old.description.includes(description)?old.description:!old.description||old.description===placeholder?description:old.description+'\n'+description;const nextSource=!source||old.source.includes(source)?old.source:[old.source,source].filter(Boolean).join('; ');if(nextDescription!==old.description||nextSource!==old.source){e=e.map(a=>a.id===old.id?{...a,description:nextDescription,source:nextSource}:a);updated++}}

 for(const v of arr(r,'excludedTopics')){if(typeof v!=='string'||!norm(v)||v.length>100)throw Error('Tema inválido.');if(!excludedTopics.some(a=>norm(a)===norm(v))){excludedTopics.push(v.trim());added++}}

 for(const v of arr(r,'employment')){
  const x=record(v),progression=arr(x,'progression').map(v=>{const a=record(v);return {role:str(a,'role',200),start:str(a,'start',10),end:str(a,'end',10),description:str(a,'description')}});
  const item:Employment={id:crypto.randomUUID(),company:str(x,'company',200),role:str(x,'role',200),start:str(x,'start',10),end:str(x,'end',10),ongoing:x.ongoing===true,description:str(x,'description'),source:str(x,'source',600),officialRole:str(x,'officialRole',400),progression};validateEmployment(item);
  const exact=(a:Employment)=>norm(a.company)===norm(item.company)&&norm(a.role)===norm(item.role)&&a.start.slice(0,4)===item.start.slice(0,4);
  if(!reconcile){if(!e.some(exact)){e.push(item);added++}continue;}
  const aliases=arr(x,'replaces').map(v=>{const a=record(v);return {company:str(a,'company',200),role:str(a,'role',200),start:str(a,'start',10)}});
  const matches=e.filter(a=>exact(a)||aliases.some(b=>norm(a.company)===norm(b.company)&&norm(a.role)===norm(b.role)&&a.start===b.start));
  if(matches.length){item.id=matches[0].id;const before=matches[0];if(matches.length!==1||JSON.stringify(before)!==JSON.stringify(item)){e=e.filter(a=>!matches.includes(a));e.push(item);updated++;}}
  else{e.push(item);added++}
 }
 for(const v of arr(r,'languages')){const x=record(v);const item:LanguageRecord={id:crypto.randomUUID(),language:str(x,'language',100),level:str(x,'level',200),evidence:'Autodeclarado — sem certificado',source:str(x,'source',300),...(x.institution!==undefined?{institution:str(x,'institution',300)}:{})};validateLanguage(item);const i=l.findIndex(a=>norm(a.language)===norm(item.language));if(i<0){l.push(item);added++}else if(reconcile){item.id=l[i].id;if(item.institution===undefined&&l[i].institution!==undefined)item.institution=l[i].institution;if(JSON.stringify(l[i])!==JSON.stringify(item)){l[i]=item;updated++}}}
 for(const v of arr(r,'training')){
 const x=record(v),aliases=arr(x,'aliases').map(a=>{if(typeof a!=='string'||a.length>300)throw Error('Nome alternativo inválido.');return a.trim()}).filter(Boolean);
 const item:HistoricalTraining={id:crypto.randomUUID(),title:str(x,'title',300),institution:str(x,'institution',200),year:str(x,'year',4),status:x.status==='Não concluído'?'Não concluído':x.status==='Sem certificação emitida'?'Sem certificação emitida':x.status==='Sem comprovante'?'Sem comprovante':'A recuperar',notes:str(x,'notes'),...(aliases.length?{aliases}:{})};
 if(item.status==='Sem certificação emitida'&&x.corporateTraining!==undefined){const c=record(x.corporateTraining);item.corporateTraining={period:str(c,'period',10),modality:str(c,'modality',200),contractor:str(c,'contractor',200),instructor:str(c,'instructor',200),skills:arr(c,'skills').map(v=>{if(typeof v!=='string'||v.length>300)throw Error('Competência inválida.');return v.trim()}).filter(Boolean)}}
 const i=h.findIndex(a=>norm(a.title)===norm(item.title)&&a.year===item.year);
 if(i>=0&&(!reconcile||h[i].status!=='A recuperar'))continue;
 if(i>=0){item.id=h[i].id;if(!item.aliases&&h[i].aliases)item.aliases=h[i].aliases;}
 if(item.status==='A recuperar'&&x.matchArchived===true){const c=confirmedTrainingCandidate(s,item);if(c){item.status='Vinculado';item.courseId=c.id}}
 validateHistorical(item,s);
 if(i<0){h.push(item);added++}else if(JSON.stringify(h[i])!==JSON.stringify(item)){h[i]=item;updated++}
 }
 for(const v of arr(r,'skills')){if(typeof v!=='string'||v.length>300)throw Error('Competência inválida.');const t=v.trim();if(t&&!skills.some(a=>norm(a)===norm(t))){skills.push(t);added++}}
 return {state:{...s,profile:{...s.profile,employment:e,languageRecords:l,historicalTraining:h,historicalSkills:skills,excludedTopics,professionalAreas}},added,updated};
}
