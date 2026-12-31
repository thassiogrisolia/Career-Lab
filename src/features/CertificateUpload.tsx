import {useState,useEffect} from 'react';
import type {State,Course} from '../domain/types.ts';
import type {Intake} from '../infra/intake.ts';
import {inspectCertificate} from '../infra/intake.ts';
import {categories,duration} from '../domain/courses.ts';
import {Field,Panel,LinkOut} from './common.tsx';
import {credentialLabel} from '../domain/credentials.ts';
import {CredentialFields} from './Credentials.tsx';
export function CertificateUpload({state,submit,showDoc,initialCourseId=''}:{state:State;submit:(i:Intake,c:Course,existing:string)=>Promise<void>;showDoc:(id:string)=>void;initialCourseId?:string}){
 const [item,I]=useState<Intake|null>(null),[course,C]=useState<Course|null>(null),[existing,X]=useState(''),[error,E]=useState(''),[working,W]=useState(false),[preview,U]=useState('');
 useEffect(()=>{if(!item)return;const u=URL.createObjectURL(new Blob([new Uint8Array(item.bytes).buffer],{type:item.mime}));U(u);return()=>URL.revokeObjectURL(u)},[item]);
 const patch=(p:Partial<Course>)=>C(c=>c?{...c,...p}:c);
 async function choose(f:File){W(true);E('');try{const i=await inspectCertificate(f,state);I(i);C(i.course);X(i.existingId||initialCourseId)}catch(e){E(String(e))}finally{W(false)}}
 return <Panel title="Adicionar certificado">{initialCourseId&&<p><strong>{state.courses.find(c=>c.id===initialCourseId)?.title}</strong></p>}<p className="muted">Envie um PDF ou foto pelo celular ou computador. O sistema sugere dados e organiza pelo ano de conclusão confirmado. O arquivamento não confirma entrega ao RH. Não envia o arquivo antes da aprovação.</p>
 <label className="upload">{working?'Analisando…':'+ Enviar certificado'}<input type="file" accept=".pdf,.png,.jpg,.jpeg,.webp" disabled={working} onChange={e=>{const f=e.target.files?.[0];e.target.value='';if(f)void choose(f)}}/></label>{!item&&error&&<p className="error">{error}</p>}
 {item&&course&&<div className="overlay" role="dialog" aria-modal="true"><section className="dialog"><div className="section-head"><h2>Conferir certificado</h2><button disabled={working} onClick={()=>{I(null);E('')}}>Fechar</button></div><p>{item.name}</p>
 {item.duplicate?<><p>Este arquivo já existe no cofre (SHA-256 idêntico). Nenhum novo registro será criado.</p><button onClick={()=>{showDoc(item.id);I(null)}}>Visualizar existente</button></>:<>
 {preview&&(item.mime==='application/pdf'?<p><a href={preview} target="_blank" rel="noopener noreferrer">Abrir PDF original ↗</a></p>:<img src={preview} alt="Prévia do certificado" style={{maxWidth:'100%',maxHeight:240,objectFit:'contain'}}/>)}
 <Field label="Vincular a curso existente (opcional)"><select value={existing} onChange={e=>X(e.target.value)}><option value="">Cadastrar novo curso</option>{state.courses.map(c=><option key={c.id} value={c.id}>{c.title} — {c.completedOn}</option>)}</select></Field>
 {existing?<><p>O documento será associado à capacitação selecionada, sem duplicar suas horas nem alterar a situação de RH. Ano: {state.courses.find(c=>c.id===existing)?.completedOn.slice(0,4)||'a confirmar'}</p>{item.suggestedCredential&&!state.courses.find(c=>c.id===existing)?.credential&&<p className="muted">Tipo sugerido pelo original: {credentialLabel(item.suggestedCredential.kind)}. Será adotado apenas se não houver outro original arquivado; os demais casos entram na auditoria.</p>}</>:<div className="formgrid">
 <Field label="Curso"><input value={course.title} onChange={e=>patch({title:e.target.value})}/></Field><Field label="Instituição"><input value={course.institution} onChange={e=>patch({institution:e.target.value})}/></Field>
 <Field label="Conclusão (define a pasta anual)"><input type="date" value={course.completedOn} onChange={e=>patch({completedOn:e.target.value})}/></Field>
 <Field label="Minutos"><input type="number" min="0" value={course.minutes} onChange={e=>patch({minutes:Number(e.target.value)})}/><small>{duration(course.minutes)}</small></Field>
 <Field label="Categoria"><select value={course.category} onChange={e=>patch({category:e.target.value})}>{categories.map(c=><option key={c}>{c}</option>)}</select></Field>
 <Field label="Vencimento (opcional)"><input type="date" value={course.expiresOn} onChange={e=>patch({expiresOn:e.target.value})}/></Field>
 <Field label="Status"><select value={course.status} onChange={e=>patch({status:e.target.value as Course['status']})}><option>Pendente de revisão</option><option>Concluído</option></select></Field>
 <Field label="Link de validação"><input value={course.validationUrl} onChange={e=>patch({validationUrl:e.target.value})}/></Field>
 </div>}
 {!existing&&<><CredentialFields course={course} patch={patch}/>{!course.credential&&<p className="muted">Tipo de credencial não identificado automaticamente. Confira o documento e classifique, se houver evidência; caso contrário, deixe pendente para a auditoria.</p>}</>}
 <p><LinkOut url={item.qr} label="QR encontrado — consultar emissor"/></p>
 {item.excerpt?<details><summary>Texto extraído (conferir)</summary><p>{item.excerpt}</p></details>:<p className="muted">Sem texto digital extraível. Confira os campos manualmente na prévia.</p>}
 <p className="muted">A extração é sugestiva, não valida a autenticidade. O agente Windows poderá baixar o original para a pasta anual.</p>
 {error&&<p className="error">{error}</p>}
 <button className="primary" disabled={working} onClick={()=>{if(!confirm('Confirma os dados e autoriza armazenar este certificado no cofre privado?'))return;W(true);E('');void submit(item,course,existing).then(()=>I(null)).catch(e=>E(String(e))).finally(()=>W(false))}}>Confirmar e adicionar</button>
 </>}
 </section></div>}
 </Panel>
}
