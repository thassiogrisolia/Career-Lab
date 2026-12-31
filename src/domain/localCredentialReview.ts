import type {State} from './types.ts';
import {credentialKinds,type CredentialKind} from './credentials.ts';
import {auditableCourse} from './credentialEvidence.ts';

export type LocalCredentialDocument={sha256:string;kind:CredentialKind|null;hold?:boolean;observation?:string};
export type LocalCredentialReview={schema:1;documents:LocalCredentialDocument[]};
export type LocalCredentialRow={id:string;title:string;kind?:CredentialKind;status:'classificar'|'preservar'|'conferir';documents:string[];observations:string[]};
export type LocalCredentialPlan={state:State;rows:LocalCredentialRow[];matched:number;unmatched:number;changes:number;records:number};
export function parseLocalCredentialReview(raw:string):LocalCredentialReview{
 if(raw.length>1024*1024)throw Error('Arquivo de conferência muito grande.');
 const data=JSON.parse(raw);
 if(data?.schema!==1||!Array.isArray(data.documents)||!data.documents.length||data.documents.length>2000)throw Error('Formato de conferência local inválido.');
 const seen=new Set<string>();
 const documents:LocalCredentialDocument[]=data.documents.map((d:unknown)=>{
  if(!d||typeof d!=='object')throw Error('Linha inválida.');
  const x=d as LocalCredentialDocument;
  if(typeof x.sha256!=='string'||!/^([a-f0-9]{64})$/.test(x.sha256)||seen.has(x.sha256))throw Error('SHA-256 inválido ou duplicado.');
  if(x.kind!==null&&!credentialKinds.includes(x.kind))throw Error('Tipo de credencial inválido.');
  if(x.hold!==undefined&&typeof x.hold!=='boolean')throw Error('Ressalva de titularidade inválida.');
  if(x.observation!==undefined&&(typeof x.observation!=='string'||x.observation.length>600))throw Error('Observação inválida.');
  seen.add(x.sha256);return {sha256:x.sha256,kind:x.kind,...(x.hold?{hold:true}:{}),...(x.observation?{observation:x.observation}:{})};
 });
 return {schema:1,documents};
}
export function planLocalCredentialReview(state:State,review:LocalCredentialReview,reviewedAt=new Date().toISOString()):LocalCredentialPlan{
 const next=structuredClone(state),byId=new Map<string,LocalCredentialDocument[]>(),rows:LocalCredentialRow[]=[];
 let matched=0,changes=0,records=0;
 for(const proof of review.documents){
  const docs=state.docs.filter(d=>d.id===proof.sha256&&d.path&&d.path.endsWith('/'+proof.sha256+'.bin'));
  if(docs.length!==1)continue;
  const d=docs[0];const linked=state.courses.filter(c=>d.courseId===c.id||c.docIds.includes(d.id));
  if(linked.length!==1||!auditableCourse(linked[0]))continue;
  matched++;const id=linked[0].id;byId.set(id,[...(byId.get(id)||[]),proof]);
 }
 for(const c of next.courses){
  const selected=byId.get(c.id);if(!selected)continue;
  const documents=selected.map(d=>d.sha256).sort(),kinds=[...new Set(selected.flatMap(d=>d.kind?[d.kind]:[]))],observations=selected.flatMap(d=>d.observation?[d.observation]:[]);
  // Every associated original must have been reviewed before changing the record. No inference from filenames.
  const activeDocs=state.docs.filter(d=>d.path&&(d.courseId===c.id||c.docIds.includes(d.id)));
  const complete=activeDocs.every(d=>documents.includes(d.id));
  if(!complete)observations.push('Nem todos os originais vinculados constam da conferência.');
  if(kinds.length>1)observations.push('Tipos distintos nos originais; conferir sem sobrescrever.');
  const held=selected.some(d=>d.hold)||!complete||kinds.length!==1;
  const kind=kinds.length===1?kinds[0]:undefined;
  if(c.credential&&kind&&c.credential.kind!==kind)observations.push('Tipo previamente cadastrado é diferente; preservado.');
  const qualify=!held&&!c.credential&&kind;
  if(qualify){c.credential={kind:kind!};changes++;}
  const status=qualify?'classificar':held?'conferir':'preservar';
  const unique=[...new Set(observations)];
  const prior=state.credentialReviews?.[c.id],outcome=held?'held':qualify?'classified':prior?.outcome==='classified'?'classified':'existing';
  const value={reviewedAt,documents,observations:unique,outcome} as NonNullable<State['credentialReviews']>[string];
  if(!prior||JSON.stringify([prior.documents,prior.observations,prior.outcome])!==JSON.stringify([documents,unique,outcome])){
    next.credentialReviews={...next.credentialReviews,[c.id]:value};records++;
  }
  rows.push({id:c.id,title:c.title,kind:c.credential?.kind||kind,status,documents,observations:unique});
 }
 return {state:next,rows,matched,unmatched:review.documents.length-matched,changes,records};
}
