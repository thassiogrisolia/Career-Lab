import type {State} from '../domain/types.ts';
import {dateBr} from '../domain/courses.ts';
import {Panel,Empty} from './common.tsx';
export function RecognitionPanel({state,showDoc,open}:{state:State;showDoc:(id:string)=>void;open:(category:string)=>void}){
 const records=state.recognitions||[],categories=['Honrarias e moções','Esportes e experiências pessoais'] as const;
 return <Panel title="Reconhecimentos e vivências"><p className="muted">Conquistas e experiências pessoais · acervo separado das capacitações, horas e RH.</p><div className="kpis">{categories.map(category=><button key={category} className="kpi kpi-link" onClick={()=>open(category)}><small>{category}</small><strong>{records.filter(r=>r.category===category).length}</strong></button>)}</div>{records.length?<div className="twocol">{categories.map(category=><section key={category}><h3>{category}</h3>{records.filter(r=>r.category===category).sort((a,b)=>b.date.localeCompare(a.date)).map(r=><div key={r.id} className="record static"><div><strong>{r.title}</strong><small>{[r.institution,dateBr(r.date)].filter(Boolean).join(' · ')}</small></div><button disabled={!r.path} onClick={()=>showDoc(r.id)}>Visualizar PDF</button></div>)}</section>)}</div>:<Empty text="Nenhum reconhecimento arquivado."/>}<button onClick={()=>open('')}>Abrir acervo completo</button></Panel>
}
