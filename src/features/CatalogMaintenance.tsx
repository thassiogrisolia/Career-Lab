import {useState} from 'react';
import type {State} from '../domain/types.ts';
import {planCatalogMaintenance} from '../domain/catalogMaintenance.ts';
import {Panel} from './common.tsx';
export function CatalogMaintenance({state,change}:{state:State;change:(s:State)=>void}){
 const [show,Show]=useState(false);const plan=planCatalogMaintenance(state);
 return <Panel title="Padronização do acervo"><p>Revise a nomenclatura das NRs, a classificação por evidência documental e os registros provisórios de eventos já arquivados. Nenhum PDF é alterado e nenhuma data de RH é presumida.</p><button onClick={()=>Show(!show)}>{show?'Ocultar prévia':'Conferir adequações do acervo'}</button>{show&&<><p>{plan.changes.length} adequações propostas · {plan.warnings.length} itens para conferência</p>{plan.changes.map((r,i)=><div className="record static" key={i}><div><small>{r.kind}</small><strong>{r.before}</strong><p>→ {r.after}</p><small>{r.reason}</small></div></div>)}{plan.warnings.map(w=><p key={w} className="muted">{w}</p>)}<button className="primary" disabled={!plan.changes.length} onClick={()=>{if(confirm('Aplicar as adequações desta prévia ao cadastro local? Revise e clique em Salvar para gravar no cofre.')){change(plan.state);Show(false)}}}>Aplicar adequações do acervo</button><p className="muted">Depois de aplicar, clique em Salvar no cabeçalho. A renomeação física é realizada separadamente pelo agente Windows.</p></>}</Panel>
}
