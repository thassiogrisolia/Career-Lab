import {useState} from 'react';
import type {State} from '../domain/types.ts';
import {auditableCourse,type CredentialAuditResult} from '../domain/credentialEvidence.ts';
import {credentialLabel} from '../domain/credentials.ts';
import {Panel,Empty} from './common.tsx';
export function CredentialAudit({state,result,busy,run,showDoc,editCourse}:{state:State;result:CredentialAuditResult|null;busy:boolean;run:()=>void;showDoc:(id:string)=>void;editCourse:(id:string)=>void}){
 const [filter,F]=useState('review');
 const courses=state.courses.filter(auditableCourse),missing=courses.filter(c=>!c.credential);
 const rows=result?.rows.filter(r=>filter==='all'||(filter==='updated'?r.status==='Atualizada':r.issues.length>0))||[];
 return <Panel title="Auditoria de credenciais"><p>{courses.length} capacitações auditáveis · {missing.length} sem tipo de credencial.</p><p className="muted">Confere originais privados por SHA-256 e texto de todas as páginas. Classifica somente evidências expressas; não altera horas, situação de conclusão, RH, datas, vínculos ou credenciais já registradas. Imagens e PDFs digitalizados exigem conferência visual.</p><button className="primary" disabled={busy} onClick={run}>Revisar credenciais do acervo</button>
 {result&&<><p role="status">{result.inspected} originais examinados · {result.verified} íntegros · {result.readable} com texto legível · {result.unreadable} sem texto ou acesso confirmado · {result.changes} fichas atualizadas · {result.rows.filter(r=>r.issues.length).length} com ressalvas.</p><div className="toolbar"><select aria-label="Filtrar auditoria de credenciais" value={filter} onChange={e=>F(e.target.value)}><option value="review">Itens com ressalvas</option><option value="updated">Fichas atualizadas</option><option value="all">Todos os registros</option></select></div><details open><summary>Resultados da revisão · {rows.length}</summary>{rows.map(r=><div className="record static" key={r.id}><div><strong>{r.title}</strong><small>{r.status} · {r.kind?credentialLabel(r.kind):'Tipo não classificado'}</small><small>{r.reason}</small>{r.issues.map(i=><small key={i}>{i}</small>)}</div><div className="right">{r.documents.map((d,i)=><button key={d.id} title={d.name} onClick={()=>showDoc(d.id)}>Original {i+1}</button>)}<button onClick={()=>editCourse(r.id)}>Conferir ficha</button></div></div>)}{!rows.length&&<Empty text="Nenhum item para este filtro."/>}</details></>}
 </Panel>
}
