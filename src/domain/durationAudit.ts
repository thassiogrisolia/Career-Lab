import type {Course,State,DurationValue} from './types.ts';
import {counted,declaredClassHours,durationUnknown,courseDuration,duration,MISSING_DURATION_FILTER} from './courses.ts';
export function durationValue(c:Course):DurationValue{return {minutes:c.minutes,hoursUnit:c.hoursUnit||'h',...(c.declaredHours!==undefined?{declaredHours:c.declaredHours}:{})}}
export function durationChanged(previous:Course|undefined,next:Course){return !!previous&&JSON.stringify(durationValue(previous))!==JSON.stringify(durationValue(next))}
export function recordDurationChange(s:State,next:Course,evidence:string,at=new Date().toISOString()):State{
 const previous=s.courses.find(c=>c.id===next.id);
 if(!previous||!durationChanged(previous,next))return s;
 const reason=evidence.trim();
 if(!reason||reason.length>2000)throw Error('Informe a fonte ou evidência documental da correção de CH (até 2.000 caracteres).');
 return {...s,durationLog:[...(s.durationLog||[]),{courseId:next.id,title:next.title,at,before:durationValue(previous),after:durationValue(next),evidence:reason}]};
}
export type Coverage={count:number;minutes:number;unknown:number;declaredOnly:number};
export function coverage(courses:readonly Course[]):Coverage{
 return courses.reduce<Coverage>((a,c)=>({count:a.count+1,minutes:a.minutes+c.minutes,unknown:a.unknown+Number(durationUnknown(c)),declaredOnly:a.declaredOnly+Number(declaredClassHours(c)&&!(c.minutes>0))}),{count:0,minutes:0,unknown:0,declaredOnly:0});
}
export function durationCoverage(s:State){
 const cs=s.courses.filter(counted),groups=new Map<string,Course[]>(),years=new Map<string,Course[]>();
 for(const c of cs){const name=c.category||'A classificar',year=c.completedOn.slice(0,4);groups.set(name,[...(groups.get(name)||[]),c]);if(year)years.set(year,[...(years.get(year)||[]),c]);}
 return {...coverage(cs),groups:new Map([...groups].map(([k,v])=>[k,coverage(v)])),years:new Map([...years].map(([k,v])=>[k,coverage(v)]))};
}
export function coverageChartValue(c:Coverage):number|null{return c.minutes===0&&(c.unknown+c.declaredOnly)>0?null:c.minutes}
export function coverageLabel(name:string,c:Coverage){
 if(c.unknown===c.count&&c.count>0)return name+' · CH não informada';
 const parts=[c.unknown?c.unknown+' sem CH':'',c.declaredOnly?c.declaredOnly+' em h/a sem conversão':''].filter(Boolean);
 return name+(parts.length?' · '+parts.join(', '):'');
}
export function durationValueLabel(v:DurationValue){return courseDuration(v as Course)}
export function coverageSummary(c:Pick<Coverage,'minutes'|'unknown'|'declaredOnly'>){
 return (c.minutes>0?duration(c.minutes)+' contabilizadas':c.unknown?MISSING_DURATION_FILTER:'Sem horas-relógio contabilizadas')+
 (c.unknown?' · '+c.unknown+' curso(s) sem CH informada':'')+(c.declaredOnly?' · '+c.declaredOnly+' curso(s) em h/a sem conversão':'');
}
