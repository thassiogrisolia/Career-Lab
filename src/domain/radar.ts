import type {RadarItem,State} from './types.ts';
const tic=[['VLAN','Intelbras',30,'https://cursos.intelbras.com.br/','Certificado'],['Camada física de redes','Intelbras',60,'https://cursos.intelbras.com.br/','Certificado'],['Fundamentos MongoDB','MongoDB University',60,'https://learn.mongodb.com/','Badge'],['Indexação MongoDB','MongoDB University',60,'https://learn.mongodb.com/','Badge'],['Switches via CLI','Intelbras',180,'https://cursos.intelbras.com.br/','Certificado'],['Gerenciamento de rede','Intelbras',180,'https://cursos.intelbras.com.br/','Certificado'],['Documentação técnica','Linux Foundation',null,'https://training.linuxfoundation.org/','Badge a confirmar'],['Redes camada 2','Intelbras',240,'https://cursos.intelbras.com.br/','Certificado'],['IP e roteamento','Intelbras',240,'https://cursos.intelbras.com.br/','Certificado'],['Introdução à cibersegurança','Cisco',360,'https://www.netacad.com/','Badge']];
const road=[['Portfólio de câmeras LPR','Intelbras',40,'https://cursos.intelbras.com.br/','Certificado'],['Configuração LPR','Intelbras',90,'https://cursos.intelbras.com.br/','Certificado'],['RFID','GS1 Brasil',null,'https://www.gs1br.org/cursos-gratuitos','A confirmar'],['Pedágio eletrônico e ITS','USDOT',null,'https://www.its.dot.gov/','A confirmar'],['Modbus TCP','Mitsubishi',240,'https://mitsubishielectric.eadplataforma.app/cursos','Certificado'],['Regulação econômica e tarifação','EV.G',1200,'https://www.escolavirtual.gov.br/','A confirmar'],['Concessões e PPP','EV.G',null,'https://www.escolavirtual.gov.br/','A confirmar'],['Faixa de domínio e acessos','DNIT / EV.G',null,'https://www.gov.br/dnit/','Pesquisar oferta gratuita'],['Segurança e sinalização viária','DNIT / EV.G',null,'https://www.escolavirtual.gov.br/','A confirmar'],['Licenciamento ambiental de transportes','EV.G',null,'https://www.escolavirtual.gov.br/','A confirmar']];
const extraTic=[['Segurança da Informação para Todos','EV.G / Enap',null,'https://www.escolavirtual.gov.br/curso/1256','Certificado a confirmar'],['Fundamentos de Segurança da Informação na Transformação Digital','EV.G / Enap',null,'https://www.escolavirtual.gov.br/curso/916','Certificado a confirmar'],['Programação de CLP Básico (GX Works3)','Mitsubishi Electric do Brasil',720,'https://mitsubishielectric.eadplataforma.app/curso/clp-basico','Certificado']];
const extraRoad=[['Fundamentos da Regulação Econômica da Infraestrutura','EV.G',null,'https://www.escolavirtual.gov.br/curso/1497','Certificado a confirmar'],['Regulação de infraestrutura','EV.G',null,'https://www.escolavirtual.gov.br/curso/1420','Certificado a confirmar']];
const random=[['Inteligência Emocional','EV.G / Enap',null,'https://www.escolavirtual.gov.br/curso/318','Certificado a confirmar'],['Comunicação não violenta','EV.G / Enap',null,'https://www.escolavirtual.gov.br/curso/463','Certificado a confirmar']];
const academic=[['MBA Gestão Estratégica de TI','USP / FUNDACE',25200,'https://www.fundace.org.br/','Especialização'],['IA Aplicada','UFPR',21600,'https://iaa.ufpr.br/','Especialização'],['Mestrados públicos com baixa presencialidade','CAPES',null,'https://sucupira.capes.gov.br/','Mestrado']];
function make(a:(string|number|null)[][],track:RadarItem['track']):RadarItem[]{return a.map((x,i)=>({id:track+'-'+i,title:String(x[0]),institution:String(x[1]),minutes:typeof x[2]==='number'?x[2]:null,url:String(x[3]),credential:String(x[4]),track,status:'Interesse',notes:track==='Acadêmico'?'Confirmar edital, custos, bolsas e calendário.':'Referência inicial: confirmar matrícula, duração, gratuidade e credencial no portal.'}))}
const verified:Record<string,Partial<RadarItem>>={
  "TIC-0": {
    "title": "Configurando VLAN em cenários de CFTV",
    "minutes": 30,
    "url": "https://cursos.intelbras.com.br/portal/layout/927/intelbras/pg_interna_sistema.asp?CursoID=6490&include=catalogo%2Fcursos_view.asp",
    "credential": "Certificado",
    "availability": "Gratuito confirmado"
  },
  "TIC-1": {
    "title": "Entenda a camada física",
    "minutes": 60,
    "url": "https://cursos.intelbras.com.br/portal/layout/927/intelbras/pg_interna_sistema.asp?CursoID=6515&include=catalogo%2Fcursos_view.asp",
    "credential": "Certificado",
    "availability": "Gratuito confirmado"
  },
  "TIC-2": {
    "title": "MongoDB and the Document Model",
    "minutes": 75,
    "url": "https://learn.mongodb.com/courses/overview-of-mongodb-and-the-document-model",
    "credential": "Credencial a confirmar",
    "availability": "Gratuito confirmado"
  },
  "TIC-3": {
    "title": "MongoDB Indexes",
    "minutes": 105,
    "url": "https://learn.mongodb.com/courses/mongodb-indexes",
    "credential": "Credencial a confirmar",
    "availability": "Gratuito confirmado"
  },
  "TIC-4": {
    "title": "Entenda o modo CLI e interface web do Intelbras OS",
    "minutes": 180,
    "url": "https://cursos.intelbras.com.br/portal/layout/927/intelbras/pg_interna_sistema.asp?CursoID=6616&include=catalogo%2Fcursos_view.asp",
    "credential": "Certificado",
    "availability": "Gratuito confirmado"
  },
  "TIC-7": {
    "minutes": 240,
    "url": "https://cursos.intelbras.com.br/portal/layout/927/intelbras/pg_interna_sistema.asp?CursoID=6548&include=catalogo%2Fcursos_view.asp",
    "credential": "Certificado",
    "availability": "Gratuito confirmado"
  },
  "TIC-8": {
    "minutes": 240,
    "url": "https://cursos.intelbras.com.br/portal/layout/927/intelbras/pg_interna_sistema.asp?CursoID=6612&include=catalogo%2Fcursos_view.asp",
    "credential": "Certificado",
    "availability": "Gratuito confirmado"
  },
  "TIC-9": {
    "minutes": 360,
    "url": "https://www.netacad.com/courses/introduction-to-cybersecurity",
    "credential": "Badge",
    "availability": "Gratuito confirmado"
  },
  "TIC-10": {
    "minutes": null,
    "url": "https://www.escolavirtual.gov.br/curso/1256",
    "credential": "Certificado a confirmar"
  },
  "TIC-11": {
    "minutes": null,
    "url": "https://www.escolavirtual.gov.br/curso/916",
    "credential": "Certificado a confirmar"
  },
  "TIC-12": {
    "catalogRevision": 3,
    "priority": "Alta",
    "minutes": 720,
    "url": "https://mitsubishielectric.eadplataforma.app/curso/clp-basico",
    "credential": "Certificado (validade de 2 anos; aproveitamento mínimo de 70%)",
    "availability": "Gratuito confirmado",
    "sourceCheckedOn": "2026-12-09"
  },
  "Rodovias-0": {
    "minutes": 40,
    "url": "https://cursos.intelbras.com.br/portal/layout/927/intelbras/pg_interna_sistema.asp?CursoID=5823&include=catalogo%2Fcursos_view.asp",
    "credential": "Certificado a confirmar",
    "availability": "Gratuito confirmado"
  },
  "Rodovias-1": {
    "minutes": 90,
    "url": "https://cursos.intelbras.com.br/portal/layout/927/intelbras/pg_interna_sistema.asp?CursoID=5798&include=catalogo%2Fcursos_view.asp",
    "credential": "Certificado",
    "availability": "Gratuito confirmado"
  },
  "Rodovias-8": {
    "title": "Sinalização Viária",
    "minutes": 1800,
    "url": "https://www.escolavirtual.gov.br/cursos/sinalizacao-viaria",
    "institution": "EV.G / Enap",
    "credential": "Certificado EV.G",
    "sourceCheckedOn": "2026-12-18",
    "catalogRevision": 5,
    "availability": "Gratuito confirmado"
  },
  "Rodovias-9": {
    "minutes": null,
    "url": "https://www.escolavirtual.gov.br/curso/919",
    "credential": "Certificado a confirmar"
  },
  "Rodovias-10": {
    "minutes": null,
    "url": "https://www.escolavirtual.gov.br/curso/1497",
    "credential": "Certificado a confirmar"
  },
  "Rodovias-11": {
    "minutes": null,
    "url": "https://www.escolavirtual.gov.br/curso/1420",
    "credential": "Certificado a confirmar"
  },
  "Aleatória-0": {
    "minutes": 3000,
    "url": "https://www.escolavirtual.gov.br/curso/318",
    "credential": "Certificado EV.G",
    "availability": "Gratuito confirmado"
  },
  "Aleatória-1": {
    "minutes": null,
    "url": "https://www.escolavirtual.gov.br/curso/463",
    "credential": "Certificado a confirmar"
  }
};
const digitalInterests:RadarItem[]=[
  {
    "id": "digital-20261221-1",
    "title": "Claude Code in Action",
    "institution": "Anthropic",
    "minutes": null,
    "url": "https://anthropic.skilljar.com/claude-code-in-action",
    "credential": "Certificado a confirmar",
    "track": "TIC",
    "priority": "Alta",
    "status": "Interesse",
    "directUrl": true,
    "durationVerified": false,
    "availability": "A confirmar",
    "catalogRevision": 1,
    "notes": "Idioma: EN. Prioridade recomendada: 1/11. Duração estimada: 60 min; emissão gratuita não confirmada."
  },
  {
    "id": "digital-20261221-2",
    "title": "Introdução à IA generativa e aos agentes",
    "institution": "Microsoft",
    "minutes": 37,
    "url": "https://learn.microsoft.com/pt-br/training/modules/fundamentals-generative-ai/",
    "credential": "Conquista digital",
    "track": "TIC",
    "priority": "Alta",
    "status": "Interesse",
    "directUrl": true,
    "durationVerified": true,
    "availability": "Gratuito confirmado",
    "catalogRevision": 1,
    "notes": "Idioma: PT. Prioridade recomendada: 2/11. Comprovante não revalidado."
  },
  {
    "id": "digital-20261221-3",
    "title": "AI Foundations",
    "institution": "OpenAI",
    "minutes": 70,
    "url": "https://academy.openai.com/",
    "credential": "Selo digital",
    "track": "TIC",
    "priority": "Alta",
    "status": "Interesse",
    "directUrl": false,
    "durationVerified": true,
    "availability": "Gratuito confirmado",
    "catalogRevision": 1,
    "notes": "Idioma: EN. Prioridade recomendada: 3/11. Link individual a confirmar."
  },
  {
    "id": "digital-20261221-4",
    "title": "Cyber Job Simulation",
    "institution": "Deloitte",
    "minutes": null,
    "url": "https://www.theforage.com/",
    "credential": "Certificado",
    "track": "TIC",
    "priority": "Alta",
    "status": "Interesse",
    "directUrl": false,
    "durationVerified": false,
    "availability": "Gratuito confirmado",
    "catalogRevision": 1,
    "notes": "Idioma: EN. Prioridade recomendada: 4/11. 30–60 min; localizar simulação Deloitte no portal."
  },
  {
    "id": "digital-20261221-5",
    "title": "Introduction to Large Language Models",
    "institution": "Google",
    "minutes": 30,
    "url": "https://www.skills.google/course_templates/539?locale=pt_BR",
    "credential": "Selo digital",
    "track": "TIC",
    "priority": "Alta",
    "status": "Interesse",
    "directUrl": true,
    "durationVerified": true,
    "availability": "Gratuito confirmado",
    "catalogRevision": 1,
    "notes": "Idioma: PT / EN. Prioridade recomendada: 5/11."
  },
  {
    "id": "digital-20261221-6",
    "title": "Introduction to Generative AI",
    "institution": "Google",
    "minutes": 45,
    "url": "https://www.skills.google/course_templates/536?locale=pt_BR",
    "credential": "Selo digital",
    "track": "TIC",
    "priority": "Alta",
    "status": "Interesse",
    "directUrl": true,
    "durationVerified": true,
    "availability": "Gratuito confirmado",
    "catalogRevision": 1,
    "notes": "Idioma: PT / EN. Prioridade recomendada: 6/11."
  },
  {
    "id": "digital-20261221-7",
    "title": "Generative AI Basics",
    "institution": "Salesforce",
    "minutes": 20,
    "url": "https://trailhead.salesforce.com/pt-BR/content/learn/modules/generative-ai-basics",
    "credential": "Selo digital",
    "track": "TIC",
    "priority": "Normal",
    "status": "Interesse",
    "directUrl": true,
    "durationVerified": true,
    "availability": "Gratuito confirmado",
    "catalogRevision": 1,
    "notes": "Idioma: PT / EN. Prioridade recomendada: 7/11. Comprovante não revalidado."
  },
  {
    "id": "digital-20261221-8",
    "title": "Introduction to Artificial Intelligence",
    "institution": "Simplilearn",
    "minutes": 120,
    "url": "https://www.simplilearn.com/skillup-free-online-courses",
    "credential": "Certificado a confirmar",
    "track": "TIC",
    "priority": "Normal",
    "status": "Interesse",
    "directUrl": false,
    "durationVerified": false,
    "availability": "A confirmar",
    "catalogRevision": 1,
    "notes": "Idioma: EN. Prioridade recomendada: 8/11. Curso exato e credencial a revalidar; duração estimada 120 min."
  },
  {
    "id": "digital-20261221-9",
    "title": "AEO Fundamentals",
    "institution": "HubSpot",
    "minutes": 140,
    "url": "https://academy.hubspot.com/",
    "credential": "Certificado",
    "track": "Aleatória",
    "priority": "Normal",
    "status": "Interesse",
    "directUrl": false,
    "durationVerified": false,
    "availability": "A confirmar",
    "catalogRevision": 1,
    "notes": "Idioma: EN. Prioridade recomendada: 9/11. Link individual e comprovante a revalidar; duração informada 140 min."
  },
  {
    "id": "digital-20261221-10",
    "title": "Meta Advantage+",
    "institution": "Meta",
    "minutes": 25,
    "url": "https://www.facebookblueprint.com/student/path/253135",
    "credential": "A confirmar",
    "track": "Aleatória",
    "priority": "Normal",
    "status": "Interesse",
    "directUrl": true,
    "durationVerified": false,
    "availability": "A confirmar",
    "catalogRevision": 1,
    "notes": "Idioma: EN. Prioridade recomendada: 10/11. Gratuidade e credencial pendentes; duração informada 25 min."
  },
  {
    "id": "digital-20261221-11",
    "title": "Investment Banking Job Simulation",
    "institution": "JPMorgan Chase",
    "minutes": null,
    "url": "https://www.theforage.com/",
    "credential": "Certificado",
    "track": "Aleatória",
    "priority": "Normal",
    "status": "Interesse",
    "directUrl": false,
    "durationVerified": false,
    "availability": "Gratuito confirmado",
    "catalogRevision": 1,
    "notes": "Idioma: EN. Prioridade recomendada: 11/11. 3–4 h; inscrição individual a confirmar."
  }
];
const revision=2, checkedOn='2026-12-08';
function seedCatalog():RadarItem[]{return [...make([...tic,...extraTic],'TIC'),...make([...road,...extraRoad],'Rodovias'),...make(random,'Aleatória'),...make(academic,'Acadêmico'),...digitalInterests]}
export function catalog():RadarItem[]{return seedCatalog().map(x=>{if(x.track==='Acadêmico'||x.id.startsWith('digital-20261221-'))return x;const v=verified[x.id];return {...x,...(v||{minutes:null,credential:'A confirmar'}),catalogRevision:v?.catalogRevision||revision,directUrl:!!v,durationVerified:!!v&&typeof v.minutes==='number',sourceCheckedOn:v?(v.sourceCheckedOn||checkedOn):undefined,availability:v?.availability||'A confirmar',notes:v?'Página oficial localizada; confirme matrícula e requisitos.':'Referência temática: página específica e carga horária ainda não confirmadas.'}})}
export function courseLinkLabel(x:RadarItem){return x.directUrl?'Abrir curso':'Consultar portal (curso a confirmar)'}
export function catalogDuration(x:RadarItem){return x.durationVerified===false?null:x.minutes}

export function withCatalog(s:State):State{
 const latest=catalog(),byId=new Map(latest.map(x=>[x.id,x])),old=new Map(seedCatalog().map(x=>[x.id,x]));
 const radar=s.radar.map(x=>{const n=byId.get(x.id),o=old.get(x.id);if(!n||!o||!n.catalogRevision||(x.catalogRevision||0)>=n.catalogRevision||x.track!==n.track||x.institution!==o.institution&&x.institution!==n.institution||x.title!==o.title&&x.title!==n.title)return x;
 // Only refresh managed seed metadata; keep completion, notes and identifiers.
 return {...x,title:n.title,institution:n.institution,minutes:n.minutes,url:n.url,credential:n.credential,catalogRevision:n.catalogRevision,priority:x.priority??n.priority,directUrl:n.directUrl,durationVerified:n.durationVerified,sourceCheckedOn:n.sourceCheckedOn,availability:n.availability,notes:x.notes===o.notes||!x.notes?n.notes:x.notes};});
 const known=new Set(radar.map(x=>x.id)),titles=new Set(radar.map(x=>x.title.toLocaleLowerCase('pt-BR')));
 return {...s,radar:[...radar,...latest.filter(x=>!known.has(x.id)&&!titles.has(x.title.toLocaleLowerCase('pt-BR')))]}
}
export function emptyState():State{return{schema:1,profile:{name:'',title:'Computação | TI e Automação',company:'',education:'',about:'',projects:''},courses:[],docs:[],radar:catalog(),agenda:{},updatedAt:''}}
