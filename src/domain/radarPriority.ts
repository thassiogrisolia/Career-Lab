import type {RadarItem,State} from './types.ts';
import {validDate} from './certificateIntake.ts';
import {catalogDuration} from './radar.ts';
export const priorities=['Normal','Alta','Urgente'] as const;
export function studyToday(){return new Intl.DateTimeFormat('sv-SE',{timeZone:'America/Sao_Paulo',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date())}
export function accessDays(x:RadarItem,day=studyToday()){if(!x.accessUntil||!validDate(x.accessUntil))return undefined;return Math.round((Date.parse(x.accessUntil+'T00:00:00Z')-Date.parse(day+'T00:00:00Z'))/86400000)}
export function accessExpired(x:RadarItem,day=studyToday()){return (accessDays(x,day)??0)<0}
export function priorityRank(x:RadarItem,day=studyToday()){if(x.status==='Concluído'||accessExpired(x,day))return 0;const d=accessDays(x,day);return x.priority==='Urgente'||(d!==undefined&&d<=3)?3:x.priority==='Alta'?2:x.status==='Em andamento'?1:0}
export function compareStudy(a:RadarItem,b:RadarItem,day=studyToday()){
 const group=(x:RadarItem)=>x.status==='Concluído'?2:accessExpired(x,day)?1:0;
 return group(a)-group(b)||priorityRank(b,day)-priorityRank(a,day)||((accessDays(a,day)??Infinity)-(accessDays(b,day)??Infinity))||Number(!!b.directUrl)-Number(!!a.directUrl)||((catalogDuration(a)??Infinity)-(catalogDuration(b)??Infinity));
}
export function accessLabel(x:RadarItem,day=studyToday()){const n=accessDays(x,day);if(n===undefined)return '';return n<0?'Prazo de acesso encerrado':n===0?'Último dia de acesso':n===1?'Acesso até amanhã':'Acesso até '+x.accessUntil!.split('-').reverse().join('/')}
export function validateRadarPriority(x:RadarItem){if(x.priority&&!priorities.includes(x.priority))throw Error('Prioridade inválida.');if(x.accessUntil&&!validDate(x.accessUntil))throw Error('Prazo inválido.');if(x.progress!==undefined&&(!Number.isInteger(x.progress)||x.progress<0||x.progress>100))throw Error('Progresso deve estar entre 0 e 100%.');for(const u of [x.url,x.continueUrl])if(u&&!/^https?:\/\/[^/\s]+/i.test(u))throw Error('Use um link HTTP ou HTTPS válido.');}

// A fragment stays client-side. Only modify an existing catalog item after explicit approval.
export function radarShortcut(s:State,fragment:string):{state:State;item:RadarItem}|undefined{
 if(!fragment.startsWith('#study?'))return undefined;
 if(fragment.length>2048)throw Error('Atalho de estudo inválido.');
 const p=new URLSearchParams(fragment.slice(7)),id=p.get('id');
 const matches=s.radar.filter(x=>x.id===id);
 if(matches.length!==1)throw Error('Curso não encontrado no Radar.');
 const old=matches[0];if(old.status==='Concluído')throw Error('Este curso já foi concluído. O registro foi preservado.');
 const item={...old};
 if(p.has('priority')){const v=p.get('priority');if(!priorities.includes(v as typeof priorities[number]))throw Error('Prioridade inválida.');item.priority=v as RadarItem['priority'];}
 if(p.has('until'))item.accessUntil=p.get('until')||'';
 if(p.has('progress')){const v=p.get('progress');if(!v||!/^\d{1,3}$/.test(v))throw Error('Progresso inválido.');item.progress=Number(v);}
 if(p.has('status')){const v=p.get('status');if(v!=='Em andamento'&&v!=='Inscrito'&&v!=='Interesse')throw Error('Status inválido.');item.status=v;}
 if(p.has('continue'))item.continueUrl=p.get('continue')||'';
 validateRadarPriority(item);
 return {item,state:{...s,radar:s.radar.map(x=>x.id===item.id?item:x)}};
}
