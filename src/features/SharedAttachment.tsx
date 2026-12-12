import {useEffect,useState} from 'react';
import type {SharedAttachment as Descriptor} from '../domain/shareDocuments.ts';
import {readSharedAttachment} from '../infra/profileShares.ts';
export function SharedAttachment({doc,token,lang}:{doc:Descriptor;token?:string;lang:'pt'|'en'}){
 const [url,U]=useState(''),[busy,B]=useState(false),[error,E]=useState('');const en=lang==='en';
 useEffect(()=>()=>{if(url)URL.revokeObjectURL(url)},[url]);
 return <div className="no-print"><button disabled={!token||busy} onClick={async()=>{if(!token)return;B(true);E('');try{const data=await readSharedAttachment(token,doc);U(URL.createObjectURL(new Blob([new Uint8Array(data).buffer],{type:doc.mime})));}catch{E(en?'Document unavailable or access expired.':'Documento indisponível ou acesso expirado.')}finally{B(false);}}}>{busy?(en?'Loading…':'Carregando…'):doc.kind==='defense'?(en?'View official defense record':'Consultar ata oficial de aprovação'):doc.label}</button>{url&&<a href={url} target="_blank" rel="noreferrer">{en?'Open verified file':'Abrir arquivo conferido'} ↗</a>}{error&&<small role="alert">{error}</small>}</div>
}
