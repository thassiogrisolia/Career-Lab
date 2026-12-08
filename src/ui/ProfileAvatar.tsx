import {useState} from 'react';
import portrait from '../assets/presenter.webp';
import './profileAvatar.css';

/** Reuses the original, previously published Matrix Lab presenter portrait. */
export function ProfileAvatar({name}:{name:string}){
 const [failed,setFailed]=useState(false);
 const initials=name.trim().split(/\s+/).filter(Boolean).slice(0,2).map(n=>n[0]).join('').toUpperCase()||'CL';
 return <div className="avatar profile-avatar">{name.trim()&&!failed?<img src={portrait} alt="Foto de perfil" width={52} height={52} onError={()=>setFailed(true)}/>:<span aria-label="Iniciais do perfil">{initials}</span>}</div>;
}
