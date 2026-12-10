import {groupSkills} from './skillsMap.ts';
import {normalized} from './review.ts';
export type SphereNode={id:string;label:string;group:string;groupTitle:string;x:number;y:number;z:number};
export type SphereEdge={a:string;b:string;reason:string;type:'application'|'affinity'};
const relations:[RegExp,RegExp,string][]=[
 [/fibra optica/,/anel optico/,'Topologia e conectividade óptica'],
 [/radiocomunicacao/,/rede|telefo|telecomunicacao|infraestrutura/,'Comunicação operacional e conectividade'],
 [/sat|plc|controle de trafego/,/redutores|sensor|monitoramento|automacao/,'Integração temática de sistemas rodoviários e automação'],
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
 const nodes:SphereNode[]=flat.map((v,i)=>{const y=1-2*(i+.5)/flat.length,r=Math.sqrt(Math.max(0,1-y*y)),theta=i*golden;return {...v,id:normalized(v.label),x:r*Math.cos(theta),y,z:r*Math.sin(theta)}});
 const edges:SphereEdge[]=[];const keys=new Set<string>();
 const add=(a:SphereNode,b:SphereNode,reason:string,type:SphereEdge['type'])=>{if(a.id===b.id)return;const k=[a.id,b.id].sort().join('|');if(keys.has(k))return;keys.add(k);edges.push({a:a.id,b:b.id,reason,type})};
 for(let i=0;i<nodes.length;i++)for(let j=i+1;j<nodes.length;j++){
  const a=nodes[i],b=nodes[j];
  const match=relations.find(([p,q])=>(p.test(a.id)&&q.test(b.id))||(p.test(b.id)&&q.test(a.id)));
  if(match)add(a,b,match[2],'application');
 }
 // Sparse intra-domain links: nearest peers, not a fully connected clique.
 for(const a of nodes){if(a.group==='other')continue;const candidates=nodes.filter(b=>b.id!==a.id&&b.group===a.group).sort((b,c)=>dist(a,b)-dist(a,c));if(candidates[0])add(a,candidates[0],'Afinidade de área: '+a.groupTitle,'affinity')}
 return {nodes,edges,groups:groups.map(g=>({id:g.id,title:g.title}))};
}
function dist(a:SphereNode,b:SphereNode){return (a.x-b.x)**2+(a.y-b.y)**2+(a.z-b.z)**2}
export function projectNode(n:SphereNode,yaw:number,pitch:number){
 const x=n.x*Math.cos(yaw)+n.z*Math.sin(yaw),z=-n.x*Math.sin(yaw)+n.z*Math.cos(yaw);
 const y=n.y*Math.cos(pitch)-z*Math.sin(pitch),depth=n.y*Math.sin(pitch)+z*Math.cos(pitch);
 const perspective=3.6/(3.6-depth);
 return {...n,px:320+x*168*perspective,py:260+y*168*perspective,depth,perspective};
}
