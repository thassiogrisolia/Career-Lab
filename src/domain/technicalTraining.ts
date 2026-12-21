import type {Course,State,RadarItem} from './types.ts';
import {normalized} from './review.ts';
import {counted} from './courses.ts';
const rules=[
 {title:'Introdução à IA generativa e aos agentes',issuer:'microsoft',minutes:37,skills:['Inteligência artificial generativa — fundamentos','Grandes modelos de linguagem (LLMs) — fundamentos','Engenharia de prompts — fundamentos','Agentes de IA — fundamentos'],aliases:[]},
 {title:'Portfólio: Câmeras de leitura de placas veiculares (LPR)',issuer:'intelbras',minutes:40,skills:['Reconhecimento de placas veiculares (LPR)','Câmeras LPR'],aliases:['Portfólio de câmeras LPR']},
 {title:'Dominando LPR Intelbras',issuer:'intelbras',minutes:30,skills:['Reconhecimento de placas veiculares (LPR)'],aliases:[]},
 {title:'Programação de CLP Básico (GX Works3)',issuer:'mitsubishi',minutes:720,skills:['Programação de CLP','GX Works3 (CLP)'],aliases:[]},
 {title:'IHM para Iniciantes',issuer:'mitsubishi',minutes:120,skills:['Interface homem-máquina (IHM)'],aliases:[]},
 {title:'CLP para Iniciantes',issuer:'mitsubishi',minutes:120,skills:['CLP'],aliases:[]},
 {title:'Configurando VLAN em cenários de CFTV',issuer:'intelbras',minutes:30,skills:['VLAN em CFTV'],aliases:[]},
 {title:'Introdução à Rede de Computadores',issuer:'',minutes:120,skills:['Fundamentos de redes de computadores'],aliases:[]}
];
function rule(c:Course){return rules.find(r=>normalized(r.title)===normalized(c.title)&&c.minutes===r.minutes&&(!r.issuer||normalized(c.institution).includes(r.issuer)))}
function archived(s:State,c:Course){return s.docs.some(d=>d.path&&(d.courseId===c.id||c.docIds.includes(d.id)))}
export function technicalTopicsForCourse(s:State,c:Course){return counted(c)&&archived(s,c)&&!!c.institution.trim()?rule(c)?.skills||[]:[]}
export function evidencedTechnicalTopics(s:State){return [...new Set(s.courses.flatMap(c=>technicalTopicsForCourse(s,c)))]}
export function enrichTechnicalTraining(s:State,verified:ReadonlySet<string>){
 let changes=0;
 const courses=s.courses.map(c=>{
  const r=rule(c);if(!r||!counted(c)||!c.institution.trim()||!s.docs.some(d=>d.path&&verified.has(d.id)&&(d.courseId===c.id||c.docIds.includes(d.id))))return c;
  const matches=s.radar.filter(x=>[r.title,...r.aliases].some(t=>normalized(t)===normalized(x.title))&&x.minutes===r.minutes&&(!r.issuer||normalized(x.institution).includes(r.issuer)));
  const radarId=c.radarId||(matches.length===1?matches[0].id:undefined);
  const patch={...c,category:c.category==='A classificar'?'TIC e dados':c.category,track:c.track||'TIC' as const,radarId};
  if(patch.category!==c.category||patch.track!==c.track||patch.radarId!==c.radarId)changes++;
  return patch;
 });
 const radar=(s.radar||[]).map(x=>{if(x.status==='Concluído'||!courses.some(c=>c.radarId===x.id&&counted(c)&&rule(c)&&s.docs.some(d=>d.path&&verified.has(d.id)&&(d.courseId===c.id||c.docIds.includes(d.id)))))return x;changes++;return {...x,status:'Concluído' as const}});
 return {state:{...s,courses,radar},changes};
}
// Recommendation tie-breaker only; manual urgency, deadlines and explicit priorities remain superior.
export function technicalNextScore(s:State,x:RadarItem){
 if(x.status==='Concluído'||x.track==='Acadêmico')return 0;
 const completed=s.courses.filter(c=>counted(c)&&archived(s,c)).map(c=>normalized(c.title)).join(' ');
 const t=normalized(x.title);
 if(s.courses.some(c=>counted(c)&&normalized(c.title)===t))return -10;
 let n=0;
 if(/\b(clp|plc|gx works3|modbus|ladder|ihm)\b/.test(completed)&&/\b(modbus|ladder|redes industriais|diagnostico|texto estruturado)\b/.test(t))n+=4;
 if(/\b(lpr|cftv|vlan|rede de computadores)\b/.test(completed)&&/\b(vlan|switch|cli|roteamento|gerenciamento de rede|camada fisica|camada 2|ciberseguranca|lpr|snmp)\b/.test(t))n+=3;
 return n;
}
