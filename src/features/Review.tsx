import {useState} from 'react';import {documentStage} from '../domain/queue.ts';
import type {State,Course} from '../domain/types.ts';
import {candidates,mergeCourses,archiveCourse,attendance} from '../domain/review.ts';
import {dateBr,duration} from '../domain/courses.ts';
import {Panel,Empty} from './common.tsx';
export function Review({state,change,edit,showDoc,onlyWithoutRh=false}:{state:State;change:(s:State)=>void;edit:(c:Course)=>void;showDoc:(id:string)=>void;onlyWithoutRh?:boolean}){
 const [targets,T]=useState<Record<string,string>>({}),[error,E]=useState('');
 const pending=state.courses.filter(c=>c.status==='Pendente de revisão'&&(!onlyWithoutRh||documentStage(state,c)==='review'));
 return <Panel title="Fila de revisão"><p className="muted">Sugestões por título, instituição e data. Nenhuma mesclagem automática. Confira o documento antes de decidir.</p>{error&&<p className="error">{error}</p>}{!pending.length&&<Empty text="Nenhuma pendência de revisão."/>}
 {pending.map(c=>{const possible=candidates(state,c),chosen=targets[c.id]||'';const others=state.courses.filter(x=>x.id!==c.id&&x.kind===c.kind&&x.status==='Concluído');return <div className="review-item" key={c.id}><strong>{c.title}</strong><small>{c.institution||'Instituição a confirmar'} · {dateBr(c.completedOn)} · {duration(c.minutes)}</small>
 {state.docs.filter(d=>d.courseId===c.id).map(d=><div className="compact" key={d.id}><span>{d.name}</span><button disabled={!d.path} onClick={()=>showDoc(d.id)}>Visualizar</button></div>)}
 <label className="field">Mesclar com registro existente<select value={chosen} onChange={e=>T({...targets,[c.id]:e.target.value})}><option value="">Selecione o destino</option>{possible.length>0&&<optgroup label="Possíveis duplicidades">{possible.map(x=><option key={x.course.id} value={x.course.id}>{x.course.title} — {dateBr(x.course.completedOn)}</option>)}</optgroup>}<optgroup label="Outros registros concluídos">{others.filter(x=>!possible.some(y=>y.course.id===x.id)).map(x=><option key={x.id} value={x.id}>{x.title} — {dateBr(x.completedOn)}</option>)}</optgroup></select></label>
 <div className="toolbar"><button disabled={!chosen} onClick={()=>{const target=state.courses.find(x=>x.id===chosen);if(!target||!confirm('Mesclar "'+c.title+'" com "'+target.title+'"? O cadastro de destino e suas horas serão mantidos; os documentos serão vinculados a ele.'))return;try{change(mergeCourses(state,c.id,chosen));E('')}catch(e){E(String(e))}}}>Mesclar</button>
 <button onClick={()=>edit(c)}>Corrigir / aprovar</button><button onClick={()=>edit({...c,kind:'Ministrado',minutes:0,expiresOn:'',renewalId:'',status:'Concluído',notes:c.notes+'\nTreinamento ministrado; duração a confirmar.'})}>Classificar como ministrado{attendance(c.title)?' (sugerido)':''}</button>
 <button onClick={()=>{if(confirm('Arquivar registro e seus documentos? Eles saem dos indicadores, mas permanecem recuperáveis no cofre.'))change(archiveCourse(state,c.id))}}>Excluir / arquivar</button></div></div>})}</Panel>
}
