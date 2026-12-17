import type {State,Employment} from './types.ts';
import {academicSkills} from './academicPortfolio.ts';import {cvModel,courseLine} from './curriculum.ts';
import {careerPromotions,promotionLine,periodLabel,sortedEmployment,languageLine,uncertifiedTrainings,uncertifiedTrainingLine,trainingSkills} from './trajectory.ts';
import {validity} from './courses.ts';
export const cvTargets={
 general:{label:'Geral',terms:[]},
 it:{label:'TI e infraestrutura',terms:['ti','tic','informatica','computacao','infraestrutura','redes','rede','vlan','switch','switches','linux','windows','servidor','servidores','storage','hardware','software','suporte','cisco','fibra','lpr','cftv','clp','plc','ihm','gx works3','pabx','telefonia','seguranca da informacao','postgresql','citrix','firmware','dados','telecomunicacoes']},
 roads:{label:'Automação e concessões rodoviárias',terms:['automacao','rodovia','rodoviaria','rodoviarias','concessao','concessoes','its','cftv','lpr','plc','clp','ihm','gx works3','sensor','sensores','cancelas','balanca','pesagem','semaforos','monitoramento','trafego','pedagio','drenagem','operacao','infraestrutura rodoviaria']},
 admin:{label:'Gestão administrativa',terms:['administrativo','administrativa','administracao','gestao','lideranca','contratos','financeira','financeiro','faturamento','faturista','estoque','estoquista','logistica','fornecedores','excel','compliance','processos corporativos','planejamento','empreendedorismo','folha de pagamento']},
 research:{label:'Dados e computação científica',terms:['dados','estatistica','matematica','computacao cientifica','benchmarking','desempenho','algoritmos','matrizes','rust','julia','python','elixir','pesquisa','visualizacao','metodologia','otimizacao','git']},
 teaching:{label:'Docência e carreira acadêmica',terms:['docencia','professor','professora','ensino','educacao','educativa','educacional','academica','academico','licenciatura','pesquisa','didatico','didatica','tcc','unemat','computacao','ministrado','ministrados','informatica profissionalizante']},
 dev:{label:'Desenvolvimento de sistemas',terms:['desenvolvimento','sistemas','programacao','programador','aplicativos','aplicacao','software','web','php','javascript','typescript','python','rust','julia','elixir','java','postgresql','mongodb','banco de dados','api','git','github','algoritmos','matrizes']}
} as const;
export type CVTarget=keyof typeof cvTargets;
type Entry={title?:string;detail?:string;lines:string[];promotion?:boolean};
type Section={title:string;entries:Entry[]};
const norm=(s:string)=>' '+s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim()+' ';
const split=(s?:string)=>(s||'').split(/\n+/).map(x=>x.trim()).filter(Boolean);
const unique=(s:string[])=>[...new Map(s.filter(Boolean).map(x=>[norm(x),x])).values()];
function score(text:string,target:CVTarget){const n=norm(text);return cvTargets[target].terms.filter(t=>n.includes(norm(t))).length}
function shorten(s:string,limit:number){const clean=s.trim().replace(/\s+/g,' ');if(clean.length<=limit)return clean;const cut=clean.slice(0,limit-1);const space=cut.lastIndexOf(' ');return (space>limit/2?cut.slice(0,space):cut).trimEnd()+'…'}
function excerpts(text:string,target:CVTarget,limit:number){const parts=(text||'').split(/(?<=[.!?;])\s+|\n+/).map(x=>x.trim()).filter(Boolean);const ranked=target==='general'?parts:[...parts].sort((a,b)=>score(b,target)-score(a,target));return shorten(ranked.slice(0,2).join(' '),limit)}
function chooseText(values:string[],target:CVTarget,max:number,limit:number){const u=unique(values);return (target==='general'?u:u.filter(x=>score(x,target)>0).sort((a,b)=>score(b,target)-score(a,target))).slice(0,max).map(x=>shorten(x,limit))}
function jobScore(e:Employment,target:CVTarget){return 3*score(e.role+' '+(e.officialRole||''),target)+score(e.description+' '+(e.progression||[]).map(x=>x.role+' '+x.description).join(' '),target)}
export function executiveModel(s:State,target:CVTarget='general'){
 const p=s.profile,base=cvModel(s,'complete'),jobs=sortedEmployment(s),featured=new Set(p.featuredCourseIds||[]);
 const selectedJobs=jobs.filter(e=>e.ongoing||careerPromotions(e).length>0).slice(0,5);
 const candidates=jobs.filter(e=>!selectedJobs.includes(e)&&(target==='general'||jobScore(e,target)>0)).sort((a,b)=>jobScore(b,target)-jobScore(a,target));
 for(const e of candidates){if(selectedJobs.length>=5)break;selectedJobs.push(e)}
 const detailed=jobs.filter(e=>selectedJobs.includes(e)),older=jobs.filter(e=>!selectedJobs.includes(e));
 const selectedCourses=base.all.filter(c=>validity(c,s.courses)!=='Vencido'&&(target==='general'||score(c.title+' '+c.category+' '+(c.track||''),target)>0)).sort((a,b)=>Number(featured.has(b.id))-Number(featured.has(a.id))||score(b.title+' '+b.category,target)-score(a.title+' '+a.category,target)||b.completedOn.localeCompare(a.completedOn)).slice(0,8);
 const sections:Section[]=[];
 const add=(title:string,entries:Entry[])=>{if(entries.length)sections.push({title,entries})};
 const plain=(values:string[]):Entry[]=>values.filter(Boolean).map(x=>({lines:[x]}));
 const about=excerpts(p.about,target,340);
 add('Resumo profissional',plain([about]));
 if(detailed.length){
  const entries:Entry[]=detailed.map(e=>{
   const promotions=careerPromotions(e);
   const context=(e.progression||[]).length?[...e.progression!].sort((a,b)=>b.start.localeCompare(a.start)).map(x=>x.description).filter(Boolean).join(' '):e.description;
   const description=excerpts(context||e.description,target,220);
   return {title:e.role+' — '+e.company,detail:periodLabel(e.start)+' — '+(e.ongoing?'Atual':periodLabel(e.end)),lines:[...promotions.map(promotionLine),description].filter(Boolean),promotion:promotions.length>0};
  });
  add('Experiência profissional',entries);
  add('Experiências anteriores',older.length?plain([older.map(e=>e.role+' — '+e.company+' ('+periodLabel(e.start)+' a '+(e.ongoing?'Atual':periodLabel(e.end))+')').join('; ')]):[]);
 }else add('Experiência profissional',plain(chooseText(split(p.experience),target,5,220)));
 add('Resultados e realizações',plain(chooseText(split(p.achievements),target,3,160)));
 add('Projetos relevantes',plain(chooseText(split(p.projects),target,3,180)));
 add('Formação acadêmica',plain([...split(p.education).slice(0,4),...(s.academicPortfolio?[s.academicPortfolio.degree+' — '+s.academicPortfolio.institution+' — '+s.academicPortfolio.status]:[])].map(x=>shorten(x,180))));
 if(s.academicPortfolio){const a=s.academicPortfolio;add('Pesquisa e conquista acadêmica',[{title:'TCC — '+a.grade+'/10',detail:a.date,lines:[a.title,a.demo],promotion:a.grade===10}]);}
 const skills=chooseText([...split(p.skills),...(p.historicalSkills||[]),...trainingSkills(s),...academicSkills(s)],target,12,90);
 add('Competências',plain(skills.length?[skills.join(' · ')]:[]));
 const areas=chooseText(p.professionalAreas||[],target,5,120);add('Áreas de atuação',plain(areas.length?[areas.join(' · ')]:[]));
 add('Capacitações selecionadas',plain(selectedCourses.map(courseLine)));
 add('Treinamentos técnicos não certificados',plain(uncertifiedTrainings(s).filter(t=>target==='general'||score(t.title+' '+(t.corporateTraining?.skills||[]).join(' '),target)>0).map(uncertifiedTrainingLine)));
 const languages=p.languageRecords?.length?p.languageRecords.map(languageLine):split(p.languages);
 add('Idiomas',plain(languages));
 if(target==='teaching'){add('Publicações e pesquisas',plain(chooseText(split(p.publications),'general',3,160)));add('Treinamentos ministrados',plain(base.taught.slice(0,3).map(courseLine)))}
 return {name:base.name,headline:base.headline,company:base.company,location:base.location,contact:base.contact,links:base.links,objective:target==='general'?'':cvTargets[target].label,target,sections,selectedCourses,detailedCount:detailed.length,totalJobs:jobs.length};
}
