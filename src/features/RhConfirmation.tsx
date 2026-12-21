import {useState} from 'react';
import type {State,Course} from '../domain/types.ts';
import {today,courseDate,courseDuration} from '../domain/courses.ts';
import {confirmRhDelivery} from '../domain/queue.ts';
import {Field} from './common.tsx';
export function RhConfirmation({state,course,submit,close,busy}:{state:State;course:Course;submit:(c:Course,date:string)=>void;close:()=>void;busy:boolean}){
 const [date,D]=useState(today()),[error,X]=useState('');
 return <div className="overlay" role="dialog" aria-modal="true"><section className="dialog"><div className="section-head"><h2>Registrar envio ao RH</h2><button disabled={busy} onClick={close}>Fechar</button></div><p><strong>{course.title}</strong></p><p>{course.institution} · {courseDate(course)} · {courseDuration(course)}</p><p>Use somente se o comprovante já foi efetivamente entregue ao RH. A conclusão e o arquivamento permanecem independentes.</p><Field label="Data de envio ao RH"><input type="date" value={date} max={today()} onChange={e=>D(e.target.value)}/></Field>{error&&<p className="error">{error}</p>}<button className="primary" disabled={busy} onClick={()=>{try{confirmRhDelivery(state,course.id,date);if(!confirm('Confirma que o comprovante já foi entregue ao RH nessa data?'))return;submit(course,date);close()}catch(e){X(String(e))}}}>Confirmar entrega ao RH</button></section></div>
}