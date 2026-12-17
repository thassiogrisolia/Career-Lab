import {useState,useEffect,useRef} from 'react';
import {rememberedDevice,forgetDevice,rememberDevice,recoverDevice,simpleRemembered,rememberSimpleDevice,recoverSimpleDevice,automaticLoginAllowed,resumeAutomaticLogin} from '../infra/device.ts';
import {Vault} from '../infra/vault.ts';
import {LegacyPasswordRequired} from '../infra/accessKey.ts';
import type {State} from '../domain/types.ts';
import {prepareRecentRh} from '../domain/entryAudit.ts';
async function reconcileRhAtLogin(result:Awaited<ReturnType<typeof Vault.unlock>>){
 const plan=prepareRecentRh(result.state);
 if(!plan.changes)return '';
 try{
  const next={...plan.state,updatedAt:new Date().toISOString()};
  await result.vault.save(next);result.state=next;
  return plan.changes+' pendência(s) de RH regularizada(s).';
 }catch{return 'A regularização do RH não foi gravada; a auditoria tentará novamente. Atualize os dados se necessário.';}
}
export function Login({busy,error,run,onUnlock}:{busy:boolean;error:string;run:(fn:()=>Promise<void>)=>Promise<void>;onUnlock:(v:Vault,s:State,warning:string)=>void}){
 const [saved,SetSaved]=useState<'simple'|'legacy'|''>(()=>simpleRemembered()?'simple':rememberedDevice()?'legacy':'');
 const [token,T]=useState(''),[password,P]=useState(''),[legacy,L]=useState(saved==='legacy'),[remember,R]=useState(!!saved),[migrate,M]=useState(false);
 const [automatic,SetAutomatic]=useState(()=>saved==='simple'&&automaticLoginAllowed());
 const attempted=useRef(false);
 // Only a previously validated token-only device may attempt automatic entry.
 // Always revalidate against the private repository and decrypt the current manifest.
 useEffect(()=>{
  if(!automatic||attempted.current)return;
  attempted.current=true;
  void run(async()=>{
   try{
    const actual=await recoverSimpleDevice();
    let result:Awaited<ReturnType<typeof Vault.unlock>>;
    try{result=await Vault.unlock(actual)}catch(e){if(e instanceof LegacyPasswordRequired)L(true);throw e}
    if(!result.vault.tokenOnly)throw Error('Este cofre exige autenticação manual.');
    const rh=await reconcileRhAtLogin(result);
    onUnlock(result.vault,result.state,['Dispositivo confiável validado automaticamente.',rh].filter(Boolean).join(' '));
   }finally{SetAutomatic(false)}
  });
 },[automatic,run,onUnlock]);
 function forget(){try{forgetDevice();SetSaved('');L(false);T('');P('');R(false);M(false)}catch{alert('O navegador não permitiu limpar o armazenamento. Use as configurações de dados do site.')}}
 return <main className="login"><form className="panel" autoComplete="off" onSubmit={e=>{e.preventDefault();if(busy||automatic)return;void run(async()=>{
  const actual=saved==='simple'?await recoverSimpleDevice():saved==='legacy'?await recoverDevice(password):token.trim();
  let result:Awaited<ReturnType<typeof Vault.unlock>>;
  try{result=await Vault.unlock(actual,password)}catch(e){if(e instanceof LegacyPasswordRequired)L(true);throw e}
  let warning='';
  if(!result.vault.tokenOnly&&migrate){
   if(confirm('Ativar acesso somente por token? A chave será guardada no mesmo repositório privado. Quem tiver acesso a esse repositório poderá descriptografar os dados, inclusive versões anteriores. A proteção independente por senha será perdida. Os certificados não serão regravados.')){
    try{await result.vault.enableTokenOnly(result.state)}catch{warning='Não foi possível confirmar a migração. Seu cofre continua acessível; tente entrar novamente.'}
   }
  }
  try{
   if(remember){if(result.vault.tokenOnly)await rememberSimpleDevice(actual);else await rememberDevice(actual,password)}
   else if(saved)forgetDevice();
  }catch{warning+=(warning?' ':'')+'Cofre desbloqueado, mas não foi possível lembrar este dispositivo.'}
  const rh=await reconcileRhAtLogin(result);
  resumeAutomaticLogin();T('');P('');onUnlock(result.vault,result.state,[warning||(result.vault.tokenOnly?'Acesso somente por token ativo.':''),rh].filter(Boolean).join(' '));
 })}}>
 <h2>{automatic?'Validando dispositivo confiável…':'Desbloquear cofre privado'}</h2><p>Career-Lab-Data · acesso privado.</p>{automatic&&<p role="status" aria-live="polite">Confirmando acesso ao cofre privado.</p>}
 {saved?<><p className="tag good">{saved==='simple'?'Token associado a este dispositivo':'Token anteriormente salvo com senha'}</p><div className="toolbar"><button type="button" disabled={busy||automatic} onClick={forget}>Trocar token / esquecer dispositivo</button></div></>:<label className="field">Token GitHub (somente Career-Lab-Data)<input type="password" name="career-github-token" required autoComplete="new-password" value={token} onChange={e=>T(e.target.value)}/></label>}
 {(legacy||saved==='legacy')&&<><label className="field">Senha original do cofre (somente para acesso antigo)<input type="password" name="career-vault-password" required minLength={12} autoComplete="new-password" value={password} onChange={e=>P(e.target.value)}/></label><label className="remember-choice"><input type="checkbox" checked={migrate} onChange={e=>M(e.target.checked)}/> Ativar acesso somente por token (sem senha adicional)</label><p className="muted">A chave será armazenada no repositório privado junto aos dados. O token e as permissões do GitHub passam a ser a única proteção de acesso. Esta opção não regrava seus certificados.</p></>}
 <label className="remember-choice"><input type="checkbox" disabled={busy||automatic} checked={remember} onChange={e=>R(e.target.checked)}/> Lembrar este dispositivo</label>
 <div className="toolbar"><button className="primary" disabled={busy||automatic}>{busy||automatic?'Verificando…':'Entrar'}</button></div>
 <p className="muted">Use somente em dispositivos confiáveis. Ao expirar ou revogar o token, escolha Trocar token. Não compartilhe suas credenciais.</p>{error&&<p role="alert" className="error">{error}</p>}
 </form></main>
}
