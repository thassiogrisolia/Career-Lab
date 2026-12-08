import {useState} from 'react';
import {rememberedDevice,forgetDevice,rememberDevice,recoverDevice} from '../infra/device.ts';
import {Vault} from '../infra/vault.ts';
import type {State} from '../domain/types.ts';
export function Login({busy,error,run,onUnlock}:{busy:boolean;error:string;run:(fn:()=>Promise<void>)=>Promise<void>;onUnlock:(v:Vault,s:State,warning:string)=>void}){
 const [saved,SetSaved]=useState(rememberedDevice),[token,T]=useState(''),[password,P]=useState(''),[remember,R]=useState(saved);
 function forget(){try{forgetDevice();SetSaved(false);R(false);T('')}catch{alert('O navegador não permitiu limpar o armazenamento. Use as configurações de dados do site.')}}
 return <main className="login"><form className="panel" autoComplete="off" onSubmit={e=>{e.preventDefault();void run(async()=>{
  const actual=saved?await recoverDevice(password):token.trim();
  const result=await Vault.unlock(actual,password);let warning='';
  if(!saved&&remember){try{await rememberDevice(actual,password)}catch{warning='Cofre desbloqueado, mas o navegador não permitiu lembrar o dispositivo.'}}
  T('');P('');onUnlock(result.vault,result.state,warning);
 })}}>
 <h2>Desbloquear cofre privado</h2><p>Career-Lab-Data · acesso privado. A senha nunca é armazenada.</p>
 {saved?<><p className="tag good">Token criptografado neste dispositivo</p><div className="toolbar"><button type="button" disabled={busy} onClick={forget}>Trocar token / esquecer dispositivo</button></div></>:<label className="field">Token GitHub (somente Career-Lab-Data)<input type="password" name="career-github-token" required autoComplete="new-password" value={token} onChange={e=>T(e.target.value)}/></label>}
 <label className="field">Senha de criptografia (mínimo 12 caracteres)<input type="password" name="career-vault-password" required minLength={12} autoComplete="new-password" value={password} onChange={e=>P(e.target.value)}/></label>
 {!saved&&<label className="remember-choice"><input type="checkbox" checked={remember} onChange={e=>R(e.target.checked)}/> Lembrar este dispositivo (token cifrado pela senha)</label>}
 <div className="toolbar"><button className="primary" disabled={busy}>{busy?'Verificando…':'Entrar'}</button></div>
 <p className="muted">Use somente em dispositivos confiáveis. Ao expirar o token, escolha Trocar token. A senha do cofre é a mesma em todos os dispositivos.</p>{error&&<p role="alert" className="error">{error}</p>}
 </form></main>
}
