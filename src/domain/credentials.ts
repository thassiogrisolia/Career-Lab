import type {Course,State,RadarItem} from './types.ts';
import {blankCourse,safeLink,today,validateCourse,counted} from './courses.ts';
import {validDate} from './certificateIntake.ts';
import {recordDurationChange} from './durationAudit.ts';
import {normalized} from './review.ts';

export const credentialKinds=['certificate','participation','declaration','badge','trophy','certification','applied-skills'] as const;
export type CredentialKind=typeof credentialKinds[number];
export type ProofKind='transcript'|'individual'|'profile';
export type Credential={kind:CredentialKind;language?:'pt-BR'|'en';score?:number;id?:string;badgeUrl?:string;courseUrl?:string;proofKind?:ProofKind;shareProof?:boolean};
export type PresentedCredential=Omit<Credential,'shareProof'> & {proofUrl?:string};
const labels:Record<CredentialKind,[string,string]>={certificate:['Certificado de conclusão','Certificate of completion'],participation:['Certificado de participação','Certificate of participation'],declaration:['Declaração de participação','Statement of participation'],badge:['Selo digital','Digital badge'],trophy:['Troféu de aprendizagem','Learning trophy'],certification:['Certificação profissional','Professional certification'],'applied-skills':['Credencial de habilidades aplicadas','Applied Skills credential']};
export function credentialLabel(kind:CredentialKind,lang:'pt'|'en'='pt'){return labels[kind]?.[lang==='en'?1:0]||''}
export function proofLabel(kind:ProofKind|undefined,lang:'pt'|'en'='pt'){return kind==='transcript'?(lang==='en'?'View official transcript':'Consultar histórico oficial'):kind==='profile'?(lang==='en'?'View issuer profile':'Consultar perfil no emissor'):(lang==='en'?'View issuer credential':'Consultar credencial no emissor')}
export function httpsLink(value?:string){if(!value)return '';const url=safeLink(value);if(!url)return '';const parsed=new URL(url);return parsed.protocol==='https:'&&!parsed.username&&!parsed.password&&url.length<=2048?url:''}
export function validateCredential(c:Course){
 const x=c.credential;if(!x)return;
 if(!credentialKinds.includes(x.kind))throw Error('Tipo de credencial inválido.');
 if(x.score!==undefined&&(!Number.isFinite(x.score)||x.score<0||x.score>100))throw Error('Aproveitamento deve estar entre 0 e 100%.');
 if(x.language&&!['pt-BR','en'].includes(x.language))throw Error('Idioma inválido.');
 if(x.proofKind&&!['transcript','individual','profile'].includes(x.proofKind))throw Error('Tipo de comprovação inválido.');
 if(x.id&&x.id.length>150)throw Error('Identificador muito longo.');
 for(const v of [x.badgeUrl,x.courseUrl,c.validationUrl])if(v&&!httpsLink(v))throw Error('Informe URLs HTTPS válidas para a credencial.');
}
export function presentedCredential(c:Course,external:boolean):PresentedCredential|undefined{
 const x=c.credential;if(!x||!credentialKinds.includes(x.kind))return undefined;
 const show=!external||x.shareProof===true;
 return {kind:x.kind,...(x.language?{language:x.language}:{}),...(x.score!==undefined?{score:x.score}:{}),...(httpsLink(x.courseUrl)?{courseUrl:httpsLink(x.courseUrl)}:{}),...(show?{proofKind:x.proofKind,...(x.id?{id:x.id}:{}),...(httpsLink(c.validationUrl)?{proofUrl:httpsLink(c.validationUrl)}:{}),...(httpsLink(x.badgeUrl)?{badgeUrl:httpsLink(x.badgeUrl)}:{})}:{})};
}
/** The résumé showcase is for digital distinctions; ordinary certificates stay in the qualification list and admin archive. */
export function showcaseCredential(value?:Pick<Credential,'kind'>):boolean{return !!value&&value.kind!=='certificate'&&value.kind!=='participation'&&value.kind!=='declaration'&&credentialKinds.includes(value.kind)}
export function credentialCourses(s:State){return s.courses.filter(c=>counted(c)&&!!c.credential&&credentialKinds.includes(c.credential.kind));}
function institutionMatches(a:string,b:string){const x=normalized(a),y=normalized(b);return !x||x===y||x.startsWith(y+' ')||y.startsWith(x+' ')}
function filenameTitle(raw:string,item:RadarItem){const n=normalized(raw),t=normalized(item.title),i=normalized(item.institution);return n===t||n.includes(i+' '+t+' ')||n.endsWith(i+' '+t)}
/** Client-only shortcut. A selected Radar opportunity supplies the title, hours and course link.
 * No personal URL is shipped in the shell. All changes remain in the normal encrypted save flow. */
export function credentialShortcut(s:State,fragment:string,day=today()):{state:State;course:Course;existing:boolean}|undefined{
 if(!fragment.startsWith('#credential?'))return undefined;
 if(fragment.length>6000)throw Error('Atalho inválido.');
 const p=new URLSearchParams(fragment.slice(12)),item=s.radar.find(x=>x.id===p.get('id'));
 if(!item)throw Error('Oportunidade não encontrada no Radar.');
 const date=p.get('date')||'',kind=p.get('kind') as CredentialKind,minutes=item.minutes;
 if(!validDate(date)||date>day||!minutes||!Number.isSafeInteger(minutes)||minutes<=0||!credentialKinds.includes(kind))throw Error('Confira conclusão, carga e categoria da credencial.');
 const title=normalized(item.title);
 const candidates=s.courses.filter(c=>c.kind==='Individual'&&(c.radarId===item.id||((!c.completedOn||c.completedOn===date)&&institutionMatches(c.institution,item.institution)&&(normalized(c.title)===title||filenameTitle(c.title,item)||s.docs.some(d=>d.courseId===c.id&&filenameTitle(d.name,item))))));
 if(candidates.length>1)throw Error('Há mais de um registro possível. Revise as fichas antes de continuar.');
 const old=candidates[0];
 if(old&&((old.completedOn&&old.completedOn!==date)||(old.minutes>0&&old.minutes!==minutes)||old.hoursUnit==='ha'))throw Error('Data ou carga divergente. Revise o curso existente sem sobrescrever os dados.');
 if(!old&&item.status==='Concluído')throw Error('Radar já concluído, mas sem ficha inequívoca. Revise o cadastro.');
 const issuer=p.get('issuer')||item.institution;
 if(!institutionMatches(issuer,item.institution)||issuer.length>150)throw Error('Emissor divergente.');
 const c:Course={...(old||blankCourse()),title:item.title,institution:issuer,category:old&&old.category!=='A classificar'?old.category:item.track==='TIC'?'TIC e dados':item.track==='Rodovias'?'Infraestrutura rodoviária':'A classificar',completedOn:date,minutes,status:'Concluído',track:item.track,radarId:item.id,studyTracked:true,rhStatus:old?.rhStatus||'Pendente',rhSentOn:old?.rhSentOn||'',validationUrl:p.get('proof')||old?.validationUrl||'',credential:{...old?.credential,kind,language:(p.get('lang')||undefined) as Credential['language'],...(p.has('score')?{score:Number(p.get('score'))}:{}),badgeUrl:p.get('image')||old?.credential?.badgeUrl,courseUrl:item.url,proofKind:(p.get('proofKind')||undefined) as ProofKind|undefined,shareProof:p.get('share')==='1'}};
 validateCourse(c);validateCredential(c);
 const audited=recordDurationChange(s,c,'Carga horária da oferta do Radar, confirmada na revisão da conquista.');
 return {course:c,existing:!!old,state:{...audited,courses:old?s.courses.map(x=>x.id===c.id?c:x):[...s.courses,c],radar:s.radar.map(x=>x.id===item.id?{...x,status:'Concluído',progress:100}:x)}};
}
/** Pre-fill only issuer/catalog metadata for a uniquely identified detected Microsoft module. Completion, score, proof link and RH stay unchanged until confirmed. */
export function suggestCredentialReview(s:State,c:Course):Course{
 const matches=s.radar.filter(r=>r.url==='https://learn.microsoft.com/pt-br/training/modules/fundamentals-generative-ai/'&&r.minutes===37&&c.minutes===37&&institutionMatches(c.institution,r.institution)&&(filenameTitle(c.title,r)||s.docs.some(d=>(d.courseId===c.id||c.docIds.includes(d.id))&&filenameTitle(d.name,r))));
 if(matches.length!==1||c.credential||c.kind!=='Individual')return c;
 const r=matches[0];return {...c,title:r.title,institution:c.institution||'Microsoft Learn',category:c.category==='A classificar'?'TIC e dados':c.category,track:c.track||r.track,radarId:c.radarId||r.id,studyTracked:true,credential:{kind:'badge',language:'pt-BR',courseUrl:r.url,badgeUrl:'https://learn.microsoft.com/training/achievements/fundamentals-generative-ai.svg',proofKind:'transcript'}};
}
/** A filename may have issuer/date prefixes and duration suffix. Use only for an exact
 * normalized title inside the documented filename, same date and same minutes. */
export function credentialFilenameMatches(s:State,c:Course,filename:string){
 if(!c.credential||!c.radarId)return false;
 const r=s.radar.find(x=>x.id===c.radarId);
 return !!r&&filenameTitle(filename,r);
}
