import {suggestedDate,suggestedMinutes,safeLink} from './courses.ts';
export function validDate(value:string){
 if(!/^\d{4}-\d{2}-\d{2}$/.test(value))return false;
 const d=new Date(value+'T00:00:00Z');return Number.isFinite(+d)&&d.toISOString().slice(0,10)===value&&value.slice(0,4)!=='0000';
}
export function certificateYear(date:string){if(!validDate(date))throw Error('Confirme uma data de conclusão válida.');return date.slice(0,4)}
export function suggestCertificate(name:string,text:string,qr:string){
 const raw=text.replace(/\s+/g,' ').trim();
 const date=raw.match(/(?:conclu(?:são|ído|iu)|emitido|emissão|realizado)\s*(?:em|:)?\s*(\d{1,2})\s+de\s+([a-zç]+)\s+de\s+(\d{4})/i);
 const months=['janeiro','fevereiro','março','abril','maio','junho','julho','agosto','setembro','outubro','novembro','dezembro'];
 const month=date?months.indexOf(date[2].toLowerCase())+1:0;
 const long=date&&month?date[3]+'-'+String(month).padStart(2,'0')+'-'+date[1].padStart(2,'0'):'';
 const textDate=validDate(long)?long:suggestedDate(raw.replaceAll('/','-'));
 const time=raw.match(/carga\s+hor[áa]ria(?:\s+total)?\s*(?:de|:)?\s*(\d+)\s*[:h]\s*(\d{1,2})\s*(?:h|m|min)?/i);
 const timeSimple=raw.match(/carga\s+hor[áa]ria(?:\s+total)?\s*(?:de|:)?\s*(\d+)\s*(horas?|h\b|minutos?|min\b|m\b)/i);
 const minutes=time&&Number(time[2])<60?Number(time[1])*60+Number(time[2]):timeSimple?Number(timeSimple[1])*(/^h/i.test(timeSimple[2])?60:1):suggestedMinutes(name);
 const providers=[[/conasa/i,'Conasa'],[/grupo querino/i,'Grupo Querino'],[/gupy|niduu/i,'Gupy / Conasa'],[/intelbras/i,'Intelbras'],[/cisco/i,'Cisco'],[/ascontran/i,'ASCONTRAN'],[/tribunal superior eleitoral/i,'TSE'],[/\bipos\b/i,'IPOS'],[/\bbio\s*prev\b/i,'BioPrev MT']];
 return {title:name.replace(/\.[^.]+$/,'').replace(/[_]+/g,' ').trim(),institution:providers.find(([re])=>(re as RegExp).test(raw+' '+name))?.[1] as string||'',completedOn:textDate||suggestedDate(name.replaceAll('/','-')),minutes,validationUrl:safeLink(qr),textExcerpt:raw.slice(0,450)};
}
export function documentPath(year:string,id:string){
 if(!/^\d{4}$/.test(year)||year==='0000'||!/^[a-f0-9]{64}$/.test(id))throw Error('Ano ou hash inválido.');
 return 'vault/documents/'+year+'/'+id+'.bin';
}
