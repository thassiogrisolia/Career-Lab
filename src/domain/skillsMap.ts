import {skillKey} from './academicPortfolio.ts';
const groups=[
 {id:'research',title:'Pesquisa e computação científica',description:'Algoritmos, experimentação e análise de desempenho.',pattern:/benchmark|computacao cientifica|metodologia cientifica|metodologia experimental|pesquisa|reprodutibilidade|complexidade|matriz|matrizes|algebra|calculo diferencial|matematica discreta|estatistica|probabilidade|compilador|gerenciamento de memoria|otimizacao de codigo/},
 {id:'education',title:'Educação e comunicação',description:'Formação pedagógica, acessibilidade e comunicação técnica.',pattern:/didatica|educacao|educacional|pedagog|ensino|libras|acessibilidade|producao textual|ingles instrumental|comunicacao escrita|comunicacao tecnica/},
 {id:'software',title:'Desenvolvimento de software',description:'Programação, engenharia, testes e interfaces.',pattern:/^c$|^c plus plus$|^c sharp$|^rust$|^julia$|^elixir$|^java$|^python$|^git$|github|algoritm|programacao|estrutura de dados|engenharia de software|projeto de software|qualidade de software|desenvolvimento web|interface homem|ux|testes|maquinas virtuais|orientacao a objetos/},
 {id:'infra',title:'Infraestrutura, redes e telecomunicações',description:'Conectividade, disponibilidade e sustentação de ambientes tecnológicos.',pattern:/fibra|optico|rede|vlan|switch|radiocomunicacao|telefo|pabx|cisco|intelbras|siemens|infraestrutura corporativa|citrix|wi fi|wireless|servidor|linux|windows|vpn|datacenter|hardware|periferico/},
 {id:'automation',title:'Automação e sistemas operacionais',description:'Integração entre tecnologia, equipamentos e processos de campo.',pattern:/automacao|pesagem|balanca|toledo|sensor|cancela|semaforo|camera|cftv|clp|plc|rodovi|pedagio|telemetria|redutor|redutores|controle de trafego|equipamento/},
 {id:'digital',title:'Sistemas, dados e transformação digital',description:'Soluções de software, informação e melhoria de processos.',pattern:/aplicativo|programa|desenvolvimento de software|banco de dados|postgres|sql|power bi|excel|analise de dados|software|inteligencia artificial|sistema|digital|dashboard/},
 {id:'service',title:'Operações de TI e gestão de serviços',description:'Continuidade, atendimento técnico e qualidade operacional.',pattern:/suporte|help desk|service desk|incidente|chamado|manutencao|monitoramento|seguranca da informacao|backup|contingencia|sla|itil/},
 {id:'strategy',title:'Gestão, estratégia e liderança',description:'Planejamento, coordenação e gestão orientada a resultados.',pattern:/lider|planejamento|gestao de ti|gestao de projeto|projeto|estrateg|equipe|comunicacao|negociacao|gestao de pessoas|coordena|gestao de risco/},
 {id:'business',title:'Gestão administrativa e negócios',description:'Controles corporativos, recursos e processos de negócio.',pattern:/financeir|faturamento|estoque|logistica|compras|contrato|licitac|pregao|administr|contabil|orcamento|vendas|atendimento|processo/},
 {id:'other',title:'Competências complementares',description:'Outras experiências e conhecimentos registrados no perfil.',pattern:/$^/}
];
export function groupSkills(values:string[]){
 const seen=new Set<string>();const unique=values.map(v=>v.trim()).filter(v=>{const k=skillKey(v);if(!k||seen.has(k))return false;seen.add(k);return true});
 const result=groups.map(g=>({id:g.id,title:g.title,description:g.description,skills:[] as string[]}));
 for(const v of unique){const k=skillKey(v),industrial=/\b(?:ihm|hmi|clp|clps|plc|gx works ?3)\b|interface homem maquina|portas e protocolos de comunicacao industrial|^programacao ladder$|^programacao em texto estruturado st$/.test(k),i=industrial?groups.findIndex(g=>g.id==='automation'):groups.findIndex(g=>g.pattern.test(k));result[i<0?result.length-1:i].skills.push(v)}
 return result.filter(g=>g.skills.length);
}
