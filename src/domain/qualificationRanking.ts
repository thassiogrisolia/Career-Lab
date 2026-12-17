import type {Course,State} from './types.ts';
import {counted,today,validity} from './courses.ts';
import {normalized} from './review.ts';

// Fixed recruitment editorial order requested by the owner; not a proficiency rating.
export const categoryPriority=[
 ['Formação acadêmica e científica',100],['Gestão e liderança',95],['TIC e dados',90],
 ['Infraestrutura rodoviária',85],['Segurança e operação',80],['Normas Regulamentadoras (NRs)',75],
 ['Processos corporativos',70],['Desenvolvimento humano',65],['Ética e compliance',60],
 ['Atendimento e serviços',55],['Educação financeira',50],['Meio ambiente',45],
 ['Responsabilidade social',40],['A classificar',0]
] as const;
const priorities=new Map<string,number>(categoryPriority.map(([name,n])=>[normalized(name),n]));
export function categoryRelevance(name:string){return priorities.get(normalized(name))??0}
export function orderQualificationGroups<T extends {name:string}>(groups:readonly T[]):T[]{
 return [...groups].sort((a,b)=>categoryRelevance(b.name)-categoryRelevance(a.name)||a.name.localeCompare(b.name,'pt-BR'));
}
const technology=/\b(?:ti|tic|redes?|vlan|switch(?:es)?|roteadores?|linux|windows|servidor(?:es)?|cisco|mikrotik|unifi|postgresql|sql|python|rust|julia|elixir|java|javascript|typescript|git|github|plc|clp|ihm|lpr|gx works3|cftv|telemetria|automacao|programacao|algoritmos?|software|hardware|firewall|virtualizacao|backup|vpn|fibra optica|banco de dados|seguranca da informacao|inteligencia artificial|computacao|dados|monitoramento|telecomunicacoes|eletricidade|eletronica|instrumentacao|sistemas industriais|excel|power bi|its|pedagio|trafego|benchmarking)\b/;
const applied=/\b(?:configuracao|instalacao|manutencao|diagnostico|operacao|projeto|desenvolvimento|pratica|pratico|laboratorio|implementacao|integracao|administracao|gerenciamento|analise|solucao|supervisao|planejamento|gestao de projetos?|lideranca|auditoria|seguranca|pesquisa|metodologia|teste|testes|programacao|automacao)\b/;
const technicalCategories=new Set(['tic e dados','infraestrutura rodoviaria','seguranca e operacao','normas regulamentadoras nrs']);
const recognized=/^(?:validado|validada|verificado|verificada|autenticado|autenticada|autenticidade confirmada|assinatura valida|assinatura digital valida)$/;
export type QualificationScore={alignment:number;application:number;evidence:number;currency:number;depth:number;total:number};
function completedYear(c:Course){const y=c.completedOn.match(/^((?:19|20)\d{2})(?:-|$)/);return y?Number(y[1]):0}
export function qualificationScore(c:Course,s:State,day=today()):QualificationScore{
 const title=normalized(c.title),cat=normalized(c.category||'A classificar');
 const tech=technology.test(title),practice=applied.test(title);
 // Title/category signals are heuristics, not claims about actual mastery.
 const alignment=Math.round(40*Math.min(1,(categoryRelevance(c.category||'A classificar')/100)*.8+(tech?.2:0)));
 const application=tech?(practice?25:21):technicalCategories.has(cat)?(practice?19:15):practice?15:8;
 const documents=s.docs.filter(d=>!!d.path&&(d.courseId===c.id||(c.docIds||[]).includes(d.id)));
 const verified=documents.some(d=>recognized.test(normalized(d.verification||'')));
 const evidence=verified?15:documents.length?12:0; // archived copy is not equivalent to verified authenticity.
 const currentYear=Number(day.slice(0,4)),year=completedYear(c),age=year&&year<=currentYear?currentYear-year:Infinity;
 const recency=age<=1?6:age<=3?5:age<=5?4:age<=10?2:Number.isFinite(age)?1:0;
 const valid=validity(c,s.courses,day);
 const currency=recency+(valid==='Vigente'||valid==='A vencer'?4:valid==='Sem vencimento informado'?2:0);
 // A declared class-hour value is never converted or used to change the course totals.
 const depth=Math.round(10*Math.min(1,Math.log1p(Math.max(0,c.minutes||0)/60)/Math.log1p(80)));
 return {alignment,application,evidence,currency,depth,total:alignment+application+evidence+currency+depth};
}
export function rankQualifications(courses:readonly Course[],s:State,day=today()){
 return courses.map(course=>({course,score:qualificationScore(course,s,day)})).sort((a,b)=>b.score.total-a.score.total||b.course.completedOn.localeCompare(a.course.completedOn)||a.course.title.localeCompare(b.course.title,'pt-BR')||a.course.id.localeCompare(b.course.id));
}
export function qualificationRanking(s:State){
 const day=today();const groups=orderQualificationGroups([...new Set(s.courses.filter(counted).map(c=>c.category||'A classificar'))].map(name=>({name})));
 return groups.map(g=>({...g,priority:categoryRelevance(g.name),entries:rankQualifications(s.courses.filter(c=>counted(c)&&(c.category||'A classificar')===g.name),s,day)}));
}
