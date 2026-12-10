import type {State} from './types.ts';
import {uncertifiedTrainings} from './trajectory.ts';
export const UNCERTIFIED_GROUP='Treinamentos técnicos não certificados';
export const UNCERTIFIED_FILTER='Sem certificação emitida';
const norm=(s:string)=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLocaleLowerCase('pt-BR').trim();
export function visibleUncertifiedTrainings(s:State,opts:{query:string;category:string;year:string;filter:string;onlyExpiry:boolean}){
 if(opts.onlyExpiry||(opts.category&&opts.category!==UNCERTIFIED_GROUP)||(opts.filter&&!['Concluído',UNCERTIFIED_FILTER].includes(opts.filter)))return [];
 return uncertifiedTrainings(s).filter(t=>(!opts.year||(t.corporateTraining?.period||t.year).startsWith(opts.year))&&norm([t.title,t.institution,UNCERTIFIED_GROUP,t.corporateTraining?.contractor,t.corporateTraining?.instructor,...(t.corporateTraining?.skills||[])].filter(Boolean).join(' ')).includes(norm(opts.query))).sort((a,b)=>(b.corporateTraining?.period||b.year).localeCompare(a.corporateTraining?.period||a.year)||a.title.localeCompare(b.title,'pt-BR'));
}
export function trainingYears(s:State,onlyExpiry=false){
 return [...new Set([...s.courses.map(c=>c.completedOn.slice(0,4)),...(onlyExpiry?[]:uncertifiedTrainings(s).map(t=>(t.corporateTraining?.period||t.year).slice(0,4)))].filter(Boolean))].sort().reverse();
}
