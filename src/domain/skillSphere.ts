import {groupSkills} from './skillsMap.ts';
import {skillKey} from './academicPortfolio.ts';
export type SphereNode={id:string;label:string;group:string;groupTitle:string;x:number;y:number;z:number};
export type SphereEdge={a:string;b:string;reason:string;type:'application'|'affinity'};
const relations:[RegExp,RegExp,string][]=[
 [/power bi fundamentos/,/power bi modelagem de dados/,"Progressão na capacitação em Power BI"],
 [/power bi modelagem de dados/,/power bi relatorios avancados/,"Progressão na capacitação em Power BI"],
 [/power query fundamentos/,/power query linguagem m/,"Preparação e transformação de dados"],
 [/power query fundamentos|power query linguagem m/,/power bi fundamentos|power bi modelagem de dados/,"Preparação e transformação de dados"],
 [/dax fundamentos/,/dax recursos avancados/,"Medidas e cálculos em Business Intelligence"],
 [/dax fundamentos|dax recursos avancados/,/power bi modelagem de dados|power bi relatorios avancados/,"Medidas e cálculos em Business Intelligence"],
 [/power bi relatorios avancados/,/visualizacao de dados/,"Visualização e comunicação de indicadores"],
 [/primeiros socorros fundamentos/,/primeiros socorros suporte basico de vida|primeiros socorros urgencias e queimaduras/,"Progressão temática em primeiros socorros"],
 [/primeiros socorros suporte basico de vida/,/primeiros socorros urgencias e queimaduras/,"Progressão temática em primeiros socorros"],
 [/primeiros socorros fundamentos/,/\bcipa\b|brigada de incendio|direcao basica/,"Prevenção e resposta inicial a emergências"],
 [/direcao basica/,/direcao defensiva|prevencao de acidentes/,"Segurança no trânsito e prevenção"],
 [/saude mental no trabalho/,/prevencao de burnout|saude do trabalhador|clima organizacional/,"Saúde mental e ambiente de trabalho"],
 [/trabalho em equipe e relacoes interpessoais/,/feedback|\bdisc\b|clima organizacional|comunicacao assertiva/,"Comunicação e colaboração no trabalho"],
 [/iso 14001/,/sustentabilidade corporativa|gestao ambiental/,'Gestão ambiental e sustentabilidade'],
 [/\bcipa\b/,/saude do trabalhador|seguranca do trabalho/,'Prevenção de acidentes e saúde ocupacional'],
 [/prevencao de burnout/,/saude do trabalhador|organizacao pessoal/,'Temas de saúde e organização no trabalho'],
 [/linguagem corporal/,/falar em publico|oratoria|feedback/,'Comunicação verbal e não verbal'],
 [/feedback/,/\bdisc\b|lideranca|gestao de pessoas/,'Comunicação e desenvolvimento de pessoas'],
 [/organizacao pessoal|organizacao do ambiente de trabalho/,/foco e concentracao|gestao do tempo|habitos de leitura/,'Hábitos, organização e produtividade pessoal'],
 [/analise swot pessoal/,/planejamento pessoal|crencas limitantes/,'Reflexão e desenvolvimento pessoal'],
 [/excel fundamentos/,/excel nivel intermediario/,'Progressão temática no estudo de planilhas'],
 [/inteligencia artificial generativa|modelos de linguagem|llms/,/modelos de linguagem|llms|engenharia de prompts|agentes de ia/,'Fundamentos de IA generativa e agentes'],
 [/\b(?:ihm|hmi)\b|interface homem maquina/,/\b(?:clp|clps|plc|gx works ?3)\b|automacao industrial|portas e protocolos de comunicacao industrial/,'Integração entre controle industrial e interface de operação'],
 [/\b(?:ihm|hmi)\b|interface homem maquina/,/criacao de telas|registro de dados|data logging|monitoramento|dashboard/,'Visualização operacional e registro de dados'],
 [/\b(?:clp|clps|plc|gx works ?3)\b/,/entradas e saidas|sensores?|programacao ladder|programacao em texto estruturado|simulacao de clp|diagnostico de clp|portas e protocolos de comunicacao industrial/,'Programação, instrumentação e diagnóstico de controladores'],
 [/licitac|pregao|compras publicas/,/contratos administrativos|gestao de contratos|compras publicas|pregao|licitac/,'Procedimentos de contratação pública'],
 [/licitac|pregao|compras publicas|contratos administrativos/,/compliance|etica|auditoria|governanca|documentacao|gestao de risco/,'Conformidade e rastreabilidade nas contratações'],
 [/licitac|pregao|compras publicas|contratos administrativos/,/orcamento|planejamento|estoque|logistica|gestao financeira/,'Planejamento e aplicação de recursos nas compras públicas'],
 [/pregao|licitac|compras publicas/,/negociacao|fornecedor/,'Processos de seleção de fornecedores e negociação'],
 [/compliance|etica|lgpd|protecao de dados/,/seguranca da informacao|gestao de risco|auditoria|governanca|documentacao/,'Governança, conformidade e segurança'],
 [/seguranca do trabalho|primeiros socorros|nr 10|nr 35|brigada/,/gestao de risco|seguranca operacional|eletricidade|manutencao|infraestrutura/,'Prevenção e segurança operacional'],
 [/excel|planilha|power bi/,/indicador|dados|financeir|estoque|dashboard|estatistica/,'Informação e indicadores de gestão'],
 [/atendimento ao usuario|suporte tecnico|help desk/,/comunicacao|treinamento|incidente|service desk|manutencao/,'Atendimento, resolução e orientação técnica'],
 [/lideranca|gestao de pessoas|trabalho em equipe|coordenacao/,/comunicacao|planejamento|treinamento|gestao de projeto/,'Coordenação de pessoas e projetos'],
 [/gestao de projeto|planejamento/,/orcamento|gestao de risco|documentacao|auditoria|indicadores/,'Planejamento, controle e acompanhamento'],
 [/eletricidade|eletronica|eletrotecnica/,/automacao|sensor|plc|clp|equipamento|manutencao/,'Integração elétrica e automação'],
 [/cftv|camera|nvr|controle de acesso/,/rede|monitoramento|seguranca|infraestrutura/,'Segurança eletrônica e conectividade'],
 [/idiomas|ingles instrumental|libras|acessibilidade/,/comunicacao|ensino|documentacao|didatica/,'Comunicação e acessibilidade'],
 [/^rust$|^c$|^c plus plus$|^julia$|^java$|^python$|^elixir$/, /algoritm|benchmark|complexidade|programacao|desempenho/,'Implementação e avaliação de algoritmos'],
 [/^rust$|^c$|^c plus plus$|^julia$/, /memoria|compilador|otimizacao/,'Compilação, otimização e memória'],
 [/^elixir$|programacao funcional/,/beam|maquinas virtuais|modelos de execucao/,'Modelos de execução e programação funcional'],
 [/matematica discreta|logica|algebra|calculo diferencial/,/algoritm|matriz|matrizes|computacao cientifica/,'Fundamentos matemáticos da computação'],
 [/estatistica|probabilidade|analise de dados/,/benchmark|desempenho|visualizacao|indicador|pesquisa/,'Análise e interpretação de evidências'],
 [/metodologia cientifica|metodologia experimental|pesquisa|reprodutibilidade/,/benchmark|testes|validacao|git|documentacao|comunicacao tecnica/,'Método, validação e rastreabilidade'],
 [/programacao|desenvolvimento web|software|algoritm/,/estrutura de dados|banco de dados|orientacao a objetos|testes|interface homem|ux/,'Desenvolvimento e qualidade de sistemas'],
 [/interface homem|ux|desenvolvimento web/,/dashboard|visualizacao|acessibilidade|comunicacao tecnica/,'Interfaces e visualização de informação'],
 [/didatica|ensino|educacao|pedagog/,/treinamento|comunicacao|planejamento|libras|acessibilidade/,'Aprendizagem, comunicação e inclusão'],
 [/ingles instrumental|producao textual|comunicacao escrita/,/documentacao|pesquisa|comunicacao tecnica/,'Leitura e produção de documentação técnica'],
 [/matematica comercial|matematica financeira/,/orcamento|financeir|gestao de projeto|custo/,'Análise financeira e planejamento'],
 [/arquitetura de computadores|sistemas operacionais|linux|wsl/,/memoria|hardware|servidor|virtualizacao|rede/,'Arquitetura e operação de ambientes computacionais'],
 [/git|github/,/software|programacao|reprodutibilidade|desenvolvimento|automacao de testes/,'Versionamento e rastreabilidade de software'],
 [/fibra optica/,/anel optico/,'Topologia e conectividade óptica'],
 [/radiocomunicacao/,/rede|telefo|telecomunicacao|infraestrutura/,'Comunicação operacional e conectividade'],
 [/\bsat\b|\bplc\b|controle de trafego/,/redutores|sensor|monitoramento|automacao/,'Integração temática de sistemas rodoviários e automação'],
 [/pabx|telefonia/,/telefonia ip|cisco|intelbras|siemens/,'Integração de telecomunicações'],
 [/pesagem|balanca/,/balanca|toledo|sensor/,'Instrumentação e automação de pesagem'],
 [/sensor|cancela/,/semaforo|camera|clp|plc|automacao/,'Integração de dispositivos de campo'],
 [/semaforo|camera|cftv|automacao/,/rede|fibra|infraestrutura corporativa|vlan|switch/,'Comunicação e integração de equipamentos'],
 [/suporte/,/hardware|periferico|citrix|infraestrutura corporativa/,'Sustentação de ambientes e atendimento técnico'],
 [/citrix/,/infraestrutura|servidor|rede/,'Disponibilidade de ambientes corporativos'],
 [/aplicativo|software|sistema/,/planejamento tecnologico|processo|banco de dados|postgres|sql/,'Soluções digitais aplicadas à operação'],
 [/gestao financeira/,/faturamento|estoque|orcamento|contabil/,'Controles e informação financeira'],
 [/estoque/,/logistica|compras|faturamento/,'Integração de processos administrativos'],
 [/planejamento tecnologico|gestao de ti/,/infraestrutura|automacao|suporte|aplicativo|gestao financeira/,'Planejamento e alinhamento de recursos tecnológicos'],
 [/rede|vlan|switch/,/seguranca da informacao|monitoramento|vpn/,'Disponibilidade e segurança de redes'],
 [/dados|postgres|sql|power bi/,/aplicativo|sistema|dashboard|excel/,'Tratamento e aplicação de dados']
];
export function buildSkillSphere(skills:string[]){
 const groups=groupSkills(skills);
 // Interleave groups so no single category monopolizes the front of the sphere.
 const flat:{label:string;group:string;groupTitle:string}[]=[];
 for(let i=0;i<Math.max(0,...groups.map(g=>g.skills.length));i++)for(const g of groups)if(g.skills[i])flat.push({label:g.skills[i],group:g.id,groupTitle:g.title});
 const golden=Math.PI*(3-Math.sqrt(5));
 const nodes:SphereNode[]=flat.map((v,i)=>{const y=1-2*(i+.5)/flat.length,r=Math.sqrt(Math.max(0,1-y*y)),theta=i*golden;return {...v,id:skillKey(v.label),x:r*Math.cos(theta),y,z:r*Math.sin(theta)}});
 const edges:SphereEdge[]=[];const keys=new Set<string>();
 const add=(a:SphereNode,b:SphereNode,reason:string,type:SphereEdge['type'])=>{if(a.id===b.id)return;const k=[a.id,b.id].sort().join('|');if(keys.has(k))return;keys.add(k);edges.push({a:a.id,b:b.id,reason,type})};
 for(let i=0;i<nodes.length;i++)for(let j=i+1;j<nodes.length;j++){
  const a=nodes[i],b=nodes[j];
  const match=relations.find(([p,q])=>(p.test(a.id)&&q.test(b.id))||(p.test(b.id)&&q.test(a.id)));
  if(match)add(a,b,match[2],'application');
 }
 // Semantic links first; domain affinity is weaker. Do not force unrelated nodes together.
 const tokens=(s:string)=>new Set(s.split(' ').filter(t=>t.length>3&&!['para','pela','pelo','sistemas','gestao','tecnico','tecnica','profissional'].includes(t)));
 for(const a of nodes){const at=tokens(a.id);const candidates=nodes.filter(b=>b.id!==a.id).map(b=>({b,score:[...tokens(b.id)].filter(x=>at.has(x)).length})).filter(x=>x.score>0).sort((b,c)=>c.score-b.score||b.b.id.localeCompare(c.b.id));for(const x of candidates.slice(0,2))add(a,x.b,'Vocabulário técnico em comum','affinity');
 }
 return {nodes,edges,groups:groups.map(g=>({id:g.id,title:g.title}))};
}
/** Sparse overview, not a deletion of semantic connections. Focus retains all incident edges. */
export function overviewSphereEdges(edges:readonly SphereEdge[],limit=3){
 const degree=new Map<string,number>(), result:SphereEdge[]=[], chosen=new Set<SphereEdge>();
 const count=(id:string)=>degree.get(id)||0;
 const add=(e:SphereEdge)=>{chosen.add(e);result.push(e);degree.set(e.a,count(e.a)+1);degree.set(e.b,count(e.b)+1)};
 const ordered=[...edges].sort((a,b)=>Number(b.type==='application')-Number(a.type==='application')||a.a.localeCompare(b.a)||a.b.localeCompare(b.b));
 // Give more skills at least one visible connection before adding secondary links.
 for(const e of ordered)if((!count(e.a)||!count(e.b))&&count(e.a)<limit&&count(e.b)<limit)add(e);
 for(const e of ordered)if(!chosen.has(e)&&count(e.a)<limit&&count(e.b)<limit)add(e);
 return result;
}
export function projectNode(n:SphereNode,yaw:number,pitch:number){
 const x=n.x*Math.cos(yaw)+n.z*Math.sin(yaw),z=-n.x*Math.sin(yaw)+n.z*Math.cos(yaw);
 const y=n.y*Math.cos(pitch)-z*Math.sin(pitch),depth=n.y*Math.sin(pitch)+z*Math.cos(pitch);
 const perspective=3.6/(3.6-depth);
 return {...n,px:320+x*168*perspective,py:260+y*168*perspective,depth,perspective};
}
