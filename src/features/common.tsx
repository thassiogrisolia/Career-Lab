import type {ReactNode} from 'react';import {safeLink} from '../domain/courses.ts';
export function Panel({title,children}:{title:string;children:ReactNode}){return <section className="panel"><h2>{title}</h2>{children}</section>}
export function Tag({value}:{value:string}){const color=({'Vigente':'good','A vencer':'warn','Vencido / renovado':'renewed','Vencido':'bad','Autenticado pelo emissor':'good','Integridade válida':'warn','QR lido':'warn','Pendente':'neutral','Pendente de revisão':'warn'} as Record<string,string>)[value]||'neutral';return <span className={'tag '+color}>{value||'Não informado'}</span>}
export function LinkOut({url,label='Abrir link'}:{url:string;label?:string}){const safe=safeLink(url);return safe?<a href={safe} target="_blank" rel="noopener noreferrer">{label} ↗</a>:<span className="muted">Sem link informado</span>}
export function Field({label,children}:{label:string;children:ReactNode}){return <label className="field"><span>{label}</span>{children}</label>}
export function Empty({text='Nenhum registro encontrado.'}:{text?:string}){return <p className="muted">{text}</p>}
