import type {State,Course} from './types.ts';
import {normalized,archiveCourse} from './review.ts';
import {courseDuration} from './courses.ts';
export const NR_GROUP='Normas Regulamentadoras (NRs)';
const names:Record<string,string>={'10':'Segurança em Instalações e Serviços em Eletricidade','20':'Segurança e Saúde no Trabalho com Inflamáveis e Combustíveis','35':'Trabalho em Altura'};
export function nrNumber(title:string){const m=title.match(/^\s*NR\s*[-–—]?\s*(\d{1,2})\b/i);return m?String(Number(m[1])):''}
export function nrTitle(c:Course){
 const n=nrNumber(c.title);if(!n)return c.title;
 if(!names[n])return c.title.replace(/^\s*NR\s*[-–—]?\s*\d{1,2}/i,'NR-'+n);
 const text=normalized(c.title+' '+c.notes);
 const level=/\b(basico|basica)\b/.test(text)?'Básico':/\bintermediario\b/.test(text)?'Intermediário':/\bavancado\b/.test(text)?'Avançado':'';
 const phase=/\b(reciclagem|periodico|periodica)\b/.test(text)?'Reciclagem':/\b(iniciacao|inicial)\b/.test(text)?'Inicial':'';
 return ['NR-'+n+' — '+names[n],level,phase].filter(Boolean).join(' — ');
}
export function nrFileName(c:Course,name:string){
 const extension=name.match(/\.[a-z0-9]+$/i)?.[0]||'.pdf';
 return nrTitle(c)+' - '+c.completedOn+' ('+courseDuration(c).replace('h 00min','h').replace('/','-')+')'+extension;
}
export function classifyEvidence(c:Course,documents:string[]){
 const t=normalized(c.title),e=normalized([c.title,c.institution,c.notes,...documents].join(' '));
 if(/\b(barista|cafeteria)\b/.test(t))return {category:'Atendimento e serviços',reason:'Formação operacional em cafeteria e atendimento; não é capacitação de TI.'};
 if(/\b(semana do calouro|forum de ensino superior)\b/.test(t)&&/\b(unemat|universidade do estado de mato grosso)\b/.test(e))return {category:'Formação acadêmica e científica',reason:'Evento universitário de integração ou ensino superior, identificado pelo título e instituição.'};
 if(/\b(congresso|workshop|seminario|simposio)\b/.test(t)&&/\b(computacao|informatica|tecnologia da informacao)\b/.test(e))return {category:'TIC e dados',reason:'Evento com temática explícita de computação ou TI.'};
 if(/\b(cftv|pabx|redes de computadores|excel|storage|seguranca da informacao|certificacao digital|computadores)\b/.test(t))return {category:'TIC e dados',reason:'Tema técnico explícito no título.'};
 if(/\b(ti socialmente responsavel|ti na educacao|ti aplicada as pmes|infraestrutura de ti|gerenciamento de ti|fundamentos da gestao de ti|gestao de ti|seguranca da informacao|pabx)\b/.test(t))return {category:'TIC e dados',reason:'Aplicação ou gestão de tecnologia da informação identificada no título.'};
 if(/\b(semana do calouro|forum de ensino superior)\b/.test(t)&&/\b(universidade|faculdade|ensino superior)\b/.test(e))return {category:'Formação acadêmica e científica',reason:'Evento de integração universitária ou ensino superior.'};
 if(/\b(gestao de contratos|controle de estoque|faturamento)\b/.test(t))return {category:'Processos corporativos',reason:'Tema de operação administrativa.'};
 if(/\b(educacao ambiental)\b/.test(t))return {category:'Meio ambiente',reason:'Tema ambiental explícito.'};
 return undefined;
}
const events=[{source:/\bconect 2004 frente e verso\b/,target:/^conect 2004\b/,year:'2004'},{source:/\bv semana do calouro 2009 frente e verso\b/,target:/^v semana do calouro\b/,year:'2009'},{source:/\bvi selcomp 2009 frente e verso\b/,target:/^vi selcomp\b/,year:'2009'}];
export type MaintenanceChange={kind:string;before:string;after:string;reason:string};
export function planCatalogMaintenance(state:State,documentTexts:Record<string,string>={}){
 let next=structuredClone(state);const changes:MaintenanceChange[]=[];const warnings:string[]=[];
 for(const c of next.courses){
  if(nrNumber(c.title)){
   const title=nrTitle(c);
   if(c.title!==title||c.category!==NR_GROUP){changes.push({kind:'NR',before:c.title,after:title,reason:'Nomenclatura normativa e grupo exclusivo'});c.title=title;c.category=NR_GROUP}
   for(const d of next.docs.filter(d=>d.courseId===c.id||c.docIds.includes(d.id))){
    if(!c.completedOn||!d.path)continue;
    const name=nrFileName(c,d.name);
    if(d.name!==name){changes.push({kind:'Nome de arquivo',before:d.name,after:name,reason:'Preserva SHA-256 e conteúdo original'});d.name=name}
   }
  }else if(c.category==='A classificar'&&c.status==='Concluído'){
   const evidence=next.docs.filter(d=>d.courseId===c.id||c.docIds.includes(d.id));
   const proposed=classifyEvidence(c,evidence.map(d=>d.name+' '+d.notes+' '+(documentTexts[d.id]||'')));
   if(proposed&&evidence.some(d=>d.path)){changes.push({kind:'Categoria',before:c.title,after:proposed.category,reason:proposed.reason});c.category=proposed.category}
   else warnings.push('Classificação não automática: '+c.title+' — conferir conteúdo do certificado.');
  }
 }
 for(const c of [...next.courses]){
  if(c.rhStatus!=='Pendente'||c.status!=='Pendente de revisão')continue;
  const rule=events.find(e=>e.source.test(normalized(c.title)));if(!rule)continue;
  const linked=next.docs.filter(d=>d.courseId===c.id||c.docIds.includes(d.id));
  const targets=next.courses.filter(t=>t.id!==c.id&&t.status==='Concluído'&&t.completedOn.startsWith(rule.year)&&rule.target.test(normalized(t.title))&&next.docs.some(d=>d.path&&(d.courseId===t.id||t.docIds.includes(d.id))));
  if(targets.length!==1||linked.some(d=>d.path)||next.courses.some(t=>t.renewalId===c.id)||next.profile.historicalTraining?.some(t=>t.courseId===c.id)||next.profile.featuredCourseIds?.includes(c.id)){warnings.push('Duplicidade exige conferência: '+c.title);continue}
  const target=targets[0];changes.push({kind:'RH / duplicidade',before:c.title,after:target.title,reason:'Registro provisório sem original arquivado; evento concluído já possui comprovante. Arquivamento reversível, sem inventar data de envio ao RH.'});
  next=archiveCourse(next,c.id);next.localQueue=next.localQueue?.filter(r=>!linked.some(d=>d.id===r.id));
 }
 return {state:next,changes,warnings};
}
