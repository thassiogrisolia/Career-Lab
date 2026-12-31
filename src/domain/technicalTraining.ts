import type {Course,State,RadarItem} from './types.ts';
import {normalized} from './review.ts';
import {counted} from './courses.ts';
const rules=[
 {"title":"Introdução ao Power BI","issuer":"gupy","minutes":120,"skills":["Power BI — fundamentos","Power Query — fundamentos"],"aliases":[]},
 {"title":"Power BI - Intermediário","issuer":"gupy","minutes":120,"skills":["Power BI — modelagem de dados","DAX — fundamentos"],"aliases":[]},
 {"title":"Power BI - Avançado","issuer":"gupy","minutes":120,"skills":["Power BI — relatórios avançados (capacitação)","Power Query — linguagem M (capacitação)","DAX — recursos avançados (capacitação)"],"aliases":[]},
 {title:'Introdução à IA generativa',issuer:'google cloud',minutes:45,skills:['Inteligência artificial generativa — fundamentos'],aliases:['Introdução à IA generativa com Google Cloud']},
 {title:'Introdução a LLM (Grandes modelos de linguagem)',issuer:'google cloud',minutes:null,skills:['Grandes modelos de linguagem (LLMs) — fundamentos'],aliases:['Google Cloud - Introdução a LLM (Grandes modelos de linguagem)','Introdução aos grandes modelos de linguagem','Introdução aos modelos de linguagem grandes','Introdução a grandes modelos de linguagem','Introduction to Large Language Models']},
 {title:'Introdução à IA generativa e aos agentes',issuer:'microsoft',minutes:37,skills:['Inteligência artificial generativa — fundamentos','Grandes modelos de linguagem (LLMs) — fundamentos','Engenharia de prompts — fundamentos','Agentes de IA — fundamentos'],aliases:[]},
 {title:'Portfólio: Câmeras de leitura de placas veiculares (LPR)',issuer:'intelbras',minutes:40,skills:['Reconhecimento de placas veiculares (LPR)','Câmeras LPR'],aliases:['Portfólio de câmeras LPR']},
 {title:'Dominando LPR Intelbras',issuer:'intelbras',minutes:30,skills:['Reconhecimento de placas veiculares (LPR)'],aliases:[]},
 {title:'Programação de CLP Básico (GX Works3)',issuer:'mitsubishi',minutes:720,skills:['Programação de CLP','GX Works3 (CLP)'],aliases:[]},
 {title:'IHM para Iniciantes',issuer:'mitsubishi',minutes:120,skills:['Interface homem-máquina (IHM)'],aliases:[]},
 {title:'CLP para Iniciantes',issuer:'mitsubishi',minutes:120,skills:['CLP'],aliases:[]},
 {title:'Configurando VLAN em cenários de CFTV',issuer:'intelbras',minutes:30,skills:['VLAN em CFTV'],aliases:[]},
 {title:'Introdução à Rede de Computadores',issuer:'',minutes:120,skills:['Fundamentos de redes de computadores'],aliases:['Introdução às redes de computadores']}
];
function rule(c:Course){return rules.find(r=>[r.title,...r.aliases].some(t=>normalized(t)===normalized(c.title))&&(r.minutes===null?c.minutes>0:c.minutes===r.minutes)&&(!r.issuer||normalized(c.institution).includes(r.issuer)))}
const complementaryRules:{title:string;topic:string;category:string;issuer?:string;minutes?:number}[]=[
 {"title":"Básico em primeiros socorros","topic":"Primeiros socorros — fundamentos","category":"Segurança e operação","issuer":"gupy","minutes":1200},
 {"title":"Primeiros Socorros - Intermediário","topic":"Primeiros socorros — suporte básico de vida","category":"Segurança e operação","issuer":"gupy","minutes":600},
 {"title":"Primeiros Socorros - Avançado","topic":"Primeiros socorros — urgências e queimaduras","category":"Segurança e operação","issuer":"gupy","minutes":600},
 {"title":"Direção Básica - Categoria B - Módulo I","topic":"Direção básica — categoria B (capacitação)","category":"Segurança e operação","issuer":"gupy","minutes":60},
 {"title":"Direção Básica - Categoria B - Módulo II","topic":"Direção básica — categoria B (capacitação)","category":"Segurança e operação","issuer":"gupy","minutes":120},
 {"title":"Licitação Básica","topic":"Licitações — fundamentos do regime anterior","category":"Processos corporativos","issuer":"gupy","minutes":1200},
 {"title":"Licitação II","topic":"Licitações — fundamentos do regime anterior","category":"Processos corporativos","issuer":"gupy","minutes":600},
 {"title":"Saúde Mental no Ambiente de Trabalho","topic":"Saúde mental no trabalho","category":"Segurança e operação","issuer":"gupy","minutes":120},
 {"title":"Trabalho em equipe: interações pessoais e profissionais","topic":"Trabalho em equipe e relações interpessoais","category":"Desenvolvimento humano","issuer":"gupy","minutes":300},
 {"title":"Clima Organizacional","topic":"Clima organizacional","category":"Gestão e liderança","issuer":"gupy","minutes":300},
 {title:'Linguagem corporal',topic:'Linguagem corporal',category:'Desenvolvimento humano'},
 {title:'Feedback',topic:'Feedback',category:'Gestão e liderança'},
 {title:'Informática Básica Windows',topic:'Windows — fundamentos',category:'TIC e dados'},
 {title:'Análise SWOT pessoal',topic:'Análise SWOT pessoal',category:'Desenvolvimento humano'},
 {title:'Técnicas para falar em público',topic:'Técnicas para falar em público',category:'Desenvolvimento humano'},
 {title:'ISO 14001',topic:'ISO 14001 — fundamentos',category:'Meio ambiente'},
 {title:'Sustentabilidade no ambiente corporativo',topic:'Sustentabilidade corporativa',category:'Meio ambiente'},
 {title:'Excel Intermediário',topic:'Excel — nível intermediário (capacitação)',category:'TIC e dados'},
 {title:'Excel Básico',topic:'Excel — fundamentos',category:'TIC e dados'},
 {title:'Introdução à CIPA (Comissão Interna de Prevenção de Acidentes)',topic:'CIPA — fundamentos',category:'Segurança e operação'},
 {title:'DISC Dominância (D), Influência (I), Estabilidade (S) e Conformidade (C)',topic:'DISC — fundamentos',category:'Desenvolvimento humano'},
 {title:'Síndrome de Burnout - conheça e previna-se',topic:'Prevenção de burnout',category:'Segurança e operação'},
 {title:'Saúde do Trabalhador',topic:'Saúde do trabalhador',category:'Segurança e operação'},
 {title:'Mantendo um ambiente de trabalho organizado',topic:'Organização do ambiente de trabalho',category:'Desenvolvimento humano'},
 {title:'Organização pessoal',topic:'Organização pessoal',category:'Desenvolvimento humano'},
 {title:'Hábitos de leitura',topic:'Hábitos de leitura',category:'Desenvolvimento humano'},
 {title:'Foco, concentração e atenção',topic:'Foco e concentração',category:'Desenvolvimento humano'},
 {title:'Crenças limitantes',topic:'Crenças limitantes',category:'Desenvolvimento humano'}
];
function titleKey(c:Course){return normalized(c.title.replace(/\s+-\s+\d{4}-\d{2}-\d{2}(?:\s*\([^)]*\))?$/,''))}
function complementaryRule(c:Course){return complementaryRules.find(r=>(normalized(r.title)===titleKey(c)||(titleKey(c)==='disc'&&normalized(r.title).startsWith('disc ')))&&(!r.issuer||normalized(c.institution).includes(r.issuer))&&(r.minutes===undefined||r.minutes===c.minutes))}
export function suggestTrainingReview(c:Course):Course{
 const r=complementaryRule(c);
 if(!r||c.status!=='Pendente de revisão'||c.kind!=='Individual')return c;
 return {...c,title:r.title,category:c.category==='A classificar'?r.category:c.category};
}
function archived(s:State,c:Course){return s.docs.some(d=>d.path&&(d.courseId===c.id||c.docIds.includes(d.id)))}
export function technicalTopicsForCourse(s:State,c:Course){return counted(c)&&archived(s,c)&&!!c.institution.trim()?rule(c)?.skills||(complementaryRule(c)?[complementaryRule(c)!.topic]:[]):[]}
export function evidencedTechnicalTopics(s:State){return [...new Set(s.courses.flatMap(c=>technicalTopicsForCourse(s,c)))]}
export function enrichTechnicalTraining(s:State,verified:ReadonlySet<string>){
 let changes=0;
 const courses=s.courses.map(c=>{
  const r=rule(c);if(!r||!counted(c)||!c.institution.trim()||!s.docs.some(d=>d.path&&verified.has(d.id)&&(d.courseId===c.id||c.docIds.includes(d.id))))return c;
  const matches=s.radar.filter(x=>[r.title,...r.aliases].some(t=>normalized(t)===normalized(x.title))&&(r.minutes===null?x.minutes===c.minutes:x.minutes===r.minutes)&&(!r.issuer||normalized(x.institution).includes(r.issuer)));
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
