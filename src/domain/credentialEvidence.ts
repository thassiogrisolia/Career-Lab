import type {Course,State} from './types.ts';
import type {Credential,CredentialKind} from './credentials.ts';
import {credentialLabel} from './credentials.ts';
import {normalized} from './review.ts';
import {explicitCertificateFields} from './entryAudit.ts';
export type CredentialEvidence={kinds:CredentialKind[];languages:NonNullable<Credential['language']>[];readable:boolean;textKey?:string;minutes?:number;completedOn?:string};
export function detectCredentialEvidence(text:string):CredentialEvidence{
 const n=text.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/\s+/g,' ').trim();
 const kinds=new Set<CredentialKind>(),languages=new Set<NonNullable<Credential['language']>>();
 const complete=/\b(?:certificado de conclusao|certificate of completion|certificado de aproveitamento)\b/.test(n)||
 /\b(?:certifica(?:mos)? que|certificamos|certifies that|this is to certify)\b.{0,300}\b(?:concluiu|completou|completed)\b.{0,180}\b(?:curso|treinamento|course|training)\b/.test(n);
 const participation=/\b(?:certificado de participacao|certificate of participation|certificate of attendance)\b/.test(n)||
 /\b(?:certifica(?:mos)? que|certificamos|certifies that|this is to certify)\b.{0,300}\b(?:participou|participated|attended)\b.{0,160}\b(?:evento|congresso|seminario|oficina|workshop|encontro|curso|treinamento|conference|event|course|training)\b/.test(n);
 const declaration=/\b(?:declaracao de participacao|statement of participation)\b/.test(n);
 if(complete)kinds.add('certificate');
 if(declaration)kinds.add('declaration');else if(participation&&(!complete||/\b(?:certificado de participacao|certificate of participation|certificate of attendance)\b/.test(n)))kinds.add('participation');
 // Mere subject names are not proof of a digital or professional award.
 const awarded=/\b(?:conquistou|recebeu|obteve|outorgado|conferido|earned|awarded|has achieved|has been awarded)\b/;
 if(awarded.test(n)&&/\b(?:selo digital|digital badge)\b/.test(n))kinds.add('badge');
 if(awarded.test(n)&&/\b(?:certificacao profissional|professional certification)\b/.test(n))kinds.add('certification');
 if(awarded.test(n)&&/\b(?:credencial de habilidades aplicadas|applied skills credential)\b/.test(n))kinds.add('applied-skills');
 if(awarded.test(n)&&/\b(?:trofeu de aprendizagem|learning trophy)\b/.test(n))kinds.add('trophy');
 for(const m of n.matchAll(/(?:idioma (?:do curso|de instrucao)|course language|language of instruction)\s*[:\-]\s*(portugues(?:\s*\(brasil\))?|pt-br|portuguese|ingles|english|en-us|en-gb)\b/g))languages.add(/^(?:portug|pt-br)/.test(m[1])?'pt-BR':'en');
 // A diploma, transcript or attendance list is never silently called a course completion certificate.
 if(/\b(?:lista de presenca|attendance list|historico escolar|academic transcript|diploma)\b/.test(n)&&!kinds.has('participation'))kinds.clear();
 return {kinds:[...kinds],languages:[...languages],readable:!!n,textKey:normalized(text),...explicitCertificateFields(text)};
}
export function suggestedCredential(e:CredentialEvidence):Credential|undefined{
 return e.kinds.length===1?{kind:e.kinds[0],...(e.languages.length===1?{language:e.languages[0]}:{})}:undefined;
}
export function auditableCourse(c:Course){return c.kind!=='Ministrado'&&['Concluído','Pendente de revisão'].includes(c.status)}
export type CredentialAuditRow={id:string;title:string;kind?:CredentialKind;status:'Atualizada'|'Confirmada'|'Conferir';reason:string;documents:{id:string;name:string}[];issues:string[]};
export type CredentialAuditResult={state:State;rows:CredentialAuditRow[];changes:number;inspected:number;verified:number;readable:number;unreadable:number};
export function planCredentialAudit(state:State,evidence:ReadonlyMap<string,CredentialEvidence>,inspected=evidence.size,verified=evidence.size):CredentialAuditResult{
 const next=structuredClone(state);let changes=0;const rows:CredentialAuditRow[]=[];
 for(const c of next.courses.filter(auditableCourse)){
  const docs=state.docs.filter(d=>d.path&&(d.courseId===c.id||c.docIds.includes(d.id)));
  // An ambiguous link must not justify classification of two separate courses.
  const sources=docs.filter(d=>state.courses.filter(x=>x.id===d.courseId||x.docIds.includes(d.id)).length===1);
  const proofs=sources.map(d=>evidence.get(d.id)).filter((x):x is CredentialEvidence=>!!x&&x.readable);
  const kinds=new Set(proofs.flatMap(e=>e.kinds)),languages=new Set(proofs.flatMap(e=>e.languages)),issues:string[]=[];
  if(sources.length!==docs.length)issues.push('Vínculo documental ambíguo.');
  if(docs.length===0)issues.push('Sem comprovante arquivado.');
  else if(!proofs.length)issues.push('Original sem texto extraível ou não confirmado; conferir visualmente.');
  else if(proofs.length<sources.length)issues.push('Há original(is) sem texto extraível ou acesso confirmado.');
  if(kinds.size>1)issues.push('Tipos de credencial divergentes nos originais.');
  const detected=kinds.size===1?[...kinds][0]:undefined;
  if(c.credential&&detected&&c.credential.kind!==detected)issues.push('Tipo cadastrado: '+credentialLabel(c.credential.kind)+'; documento: '+credentialLabel(detected)+'. Conferir sem substituir.');
  if(languages.size>1)issues.push('Idiomas de instrução divergentes.');
  const language=languages.size===1?[...languages][0]:undefined;
  if(c.credential?.language&&language&&c.credential.language!==language)issues.push('Idioma de instrução divergente; cadastro preservado.');
  for(const e of proofs){
   if(e.minutes!==undefined&&c.hoursUnit!=='ha'&&e.minutes!==c.minutes)issues.push('Carga horária explícita no original: '+e.minutes+' min; cadastro: '+c.minutes+' min.');
   if(e.completedOn&&e.completedOn!==c.completedOn)issues.push('Conclusão explícita no original: '+e.completedOn+'; cadastro: '+(c.completedOn||'não informada')+'.');
  }
  const mismatch=proofs.some(e=>(e.minutes!==undefined&&c.hoursUnit!=='ha'&&e.minutes!==c.minutes)||(e.completedOn&&c.completedOn&&e.completedOn!==c.completedOn));
  const title=normalized(c.title),issuer=normalized(c.institution||'');
  if(proofs.length&&title&&!proofs.some(e=>e.textKey?.includes(title)))issues.push('Título cadastrado não localizado literalmente no texto; conferir abreviações ou nomenclatura.');
  if(proofs.length&&!issuer)issues.push('Instituição não cadastrada; conferir o original.');
  else if(proofs.length&&issuer&&!proofs.some(e=>e.textKey?.includes(issuer)))issues.push('Nome completo do emissor não localizado literalmente no texto; conferir variações.');
  const before=c.credential;
  if(!before&&detected&&!mismatch&&sources.length===docs.length&&state.credentialReviews?.[c.id]?.outcome!=='held'){c.credential={kind:detected,...(language?{language}:{})};changes++}
  else if(before&&(!detected||before.kind===detected)&&kinds.size<=1&&!before.language&&language&&!mismatch&&sources.length===docs.length){c.credential={...before,language};changes++}
  const updated=before!==c.credential;
  if(!c.credential)issues.push('Tipo de credencial não comprovado.');
  else if(!detected&&proofs.length)issues.push('Documento legível, mas não comprova explicitamente o tipo cadastrado.');
  if(!c.credential?.language)issues.push('Idioma do curso não comprovado; não inferido pelo idioma impresso.');
  rows.push({id:c.id,title:c.title,kind:c.credential?.kind,status:updated?'Atualizada':issues.length?'Conferir':'Confirmada',reason:updated?'Metadados ausentes preenchidos com evidência textual do original.':issues.length?'Revisão humana necessária; dados preservados.':'Classificação coerente com o documento.',documents:docs.map(d=>({id:d.id,name:d.name})),issues:[...new Set(issues)]});
 }
 const readable=[...evidence.values()].filter(e=>e.readable).length;
 return {state:next,rows,changes,inspected,verified,readable,unreadable:inspected-readable};
}
