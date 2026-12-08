"""Windows folder synchronizer; encrypted GitHub vault protocol v1."""
import argparse, base64, datetime as dt, getpass, hashlib, json, mimetypes, os, pathlib, re, time, uuid, sys
import requests
from cryptography.hazmat.primitives.ciphers.aead import AESGCM
from cryptography.exceptions import InvalidTag
import windows_credentials as credentials
from local_library import eligible, digest, plan, apply_plan, manifest_years, is_year, write_download, attendance, sync_preview, filename_year, TAUGHT, document_kind
REPO="thassiogrisolia/Career-Lab-Data"
MANIFEST="vault/manifest.json"
ACCESS_KEY="vault/access-key.json"
REQUEST="vault/sync-request.json"
STATUS="vault/sync-status.json"
EXTS={".pdf",".png",".jpg",".jpeg",".webp"}
def b64(x): return base64.b64encode(x).decode("ascii")
def un64(x): return base64.b64decode(x)
def now(): return dt.datetime.now(dt.timezone.utc).isoformat()
def log_time(): return dt.datetime.now(dt.timezone(dt.timedelta(hours=-3))).isoformat(timespec="seconds")
def key_for(password,salt): return hashlib.pbkdf2_hmac("sha256",password.encode(),salt,600000,32)
def seal(key,data,path):
    iv=os.urandom(12)
    return iv+AESGCM(key).encrypt(iv,data,path.encode())
def open_seal(key,data,path): return AESGCM(key).decrypt(data[:12],data[12:],path.encode())
class Store:
    def __init__(self,token):
        self.session=requests.Session()
        self.session.headers.update({"Authorization":"Bearer "+token,"Accept":"application/vnd.github+json","X-GitHub-Api-Version":"2022-11-28"})
        self.base="https://api.github.com/repos/"+REPO
        self.verify()
    def verify(self):
        r=self.session.get(self.base,timeout=30);r.raise_for_status()
        meta=r.json()
        if meta.get("private") is not True or meta.get("full_name","").lower()!=REPO.lower() or meta.get("archived"):
            raise ValueError("Career-Lab-Data precisa existir, ser privado e não estar arquivado")
    @staticmethod
    def guard(path):
        if not re.fullmatch(r"vault/(?:manifest\.json|access-key\.json|sync-request\.json|sync-status\.json|documents/\d{4}/[a-f0-9]{64}\.bin)",path):
            raise ValueError("Caminho fora do cofre autorizado")
    def read(self,path):
        self.guard(path)
        from urllib.parse import quote
        u=self.base+"/contents/"+quote(path,safe="/")
        r=self.session.get(u,timeout=60)
        if r.status_code==404:return None
        r.raise_for_status();j=r.json()
        if j.get("encoding")=="base64":return j["sha"],un64(j["content"])
        r=self.session.get(u,headers={"Accept":"application/vnd.github.raw+json"},timeout=60);r.raise_for_status()
        return j["sha"],r.content
    def put(self,path,data,sha=None):
        self.guard(path)
        from urllib.parse import quote
        self.verify()
        payload={"message":"Career Lab: sincronização cifrada","content":b64(data)}
        if sha:payload["sha"]=sha
        r=self.session.put(self.base+"/contents/"+quote(path,safe="/"),json=payload,timeout=120)
        r.raise_for_status()
        return r.json()["content"]["sha"]
def files(root):return eligible(root)
def suggested_date(name):
    for pattern,order in [(r"(?<!\d)((?:19|20)\d{2})[-.](\d{2})[-.](\d{2})(?!\d)",(0,1,2)),(r"(?<!\d)(\d{2})[-.](\d{2})[-.]((?:19|20)\d{2})(?!\d)",(2,1,0))]:
        m=re.search(pattern,name)
        if m:
            try:return dt.date(*(int(m.groups()[i]) for i in order)).isoformat()
            except ValueError:pass
    return ""
def suggested_minutes(name):
    m=re.search(r"\b(\d+)\s*h\s*(\d+)\s*min\b",name,re.I)
    if m:return int(m.group(1))*60+int(m.group(2))
    m=re.search(r"\b(\d+)\s*min\b",name,re.I)
    if m:return int(m.group(1))
    m=re.search(r"\b(\d+)\s*h\b",name,re.I)
    return int(m.group(1))*60 if m else 0
def load_manifest(store,password):
    raw=store.read(MANIFEST)
    if not raw:raise ValueError("Inicialize e salve o cofre na interface primeiro.")
    sha,blob=raw;e=json.loads(blob)
    if e.get("version")!=1:raise ValueError("Versão desconhecida")
    salt=un64(e["salt"])
    access=store.read(ACCESS_KEY)
    if access:
        record=json.loads(access[1])
        if record.get("version")!=1 or record.get("salt")!=b64(salt):raise ValueError("Registro de acesso não corresponde ao cofre.")
        key=un64(record["key"])
        if len(key)!=32:raise ValueError("Chave inválida.")
    else:
        if not password:raise ValueError("Ative acesso somente por token no Career Lab, ou informe a senha original.")
        key=key_for(password,salt)
    try:s=json.loads(open_seal(key,un64(e["iv"])+un64(e["data"]),MANIFEST))
    except InvalidTag:raise ValueError("Não foi possível descriptografar o cofre. Nenhum arquivo foi alterado.") from None
    if s.get("schema")!=1:raise ValueError("Schema desconhecido")
    return sha,salt,key,s

def sync(root,store,password):
    sha,salt,key,s=load_manifest(store,password)
    docs={d["id"]:d for d in s["docs"]};n=0;errors=0
    for p in files(root):
        try:
            initial=p.stat()
            if initial.st_size>10*1024*1024 or initial.st_size<=0:print("Ignorado (tamanho inválido):",p.name);continue
            if time.time()-initial.st_mtime<15:continue
            data=p.read_bytes();final=p.stat()
            if (initial.st_size,initial.st_mtime_ns)!=(final.st_size,final.st_mtime_ns) or len(data)!=initial.st_size:continue
            h=hashlib.sha256(data).hexdigest()
            if any(d.get("id")==h for d in s.get("excludedDocs",[])):continue
            if h in docs and docs[h].get("path"):continue
            d=docs.get(h)
            if not d:
                date=suggested_date(p.name);year=date[:4] or filename_year(p.name) or (p.parent.name if is_year(p.parent.name) else "0000");cid=str(uuid.uuid4())
                c=dict(id=cid,title=p.stem,category="A classificar",institution="",completedOn=date,minutes=suggested_minutes(p.name),expiresOn="",renewalId="",kind="Ministrado" if p.parent==root/TAUGHT else "Individual",status="Pendente de revisão",verification="Pendente",notes="Importado pelo agente Windows. Conferir informações no certificado.",investment=0,validationUrl="",docIds=[h])
                d=dict(id=h,name=p.name,year=year,mime=mimetypes.guess_type(p.name)[0] or "application/octet-stream",size=len(data),path="",courseId=cid,verification="Pendente",validationUrl="",method="SHA-256 local",checkedOn="",signature="Não avaliada",notes="Revisão necessária")
            path="vault/documents/"+d["year"]+"/"+h+".bin"
            old=store.read(path)
            if old:
                if hashlib.sha256(open_seal(key,old[1],path)).hexdigest()!=h:raise ValueError("Integridade divergente")
            else:
                store.put(path,seal(key,data,path))
                confirmed=store.read(path)
                if not confirmed or hashlib.sha256(open_seal(key,confirmed[1],path)).hexdigest()!=h:raise ValueError("Envio não confirmado")
            if h not in docs:s["courses"].append(c);s["docs"].append(d);docs[h]=d
            d["path"]=path;d["size"]=len(data);n+=1;print("Sincronizado:",p.name)
        except Exception as e:errors+=1;print("Falha:",p.name,type(e).__name__,str(e))
    if n:
        s["updatedAt"]=now();b=seal(key,json.dumps(s,ensure_ascii=False,separators=(",",":")).encode(),MANIFEST)
        store.put(MANIFEST,json.dumps(dict(version=1,salt=b64(salt),iv=b64(b[:12]),data=b64(b[12:]))).encode(),sha)
    print("Sincronizados:",n,"| Falhas:",errors)
    return errors
def receive(root,store,password):
    _,_,key,state=load_manifest(store,password)
    known={digest(p) for p in files(root)}
    years=manifest_years(state);kinds=document_kind(state);n=0;errors=0
    for d in state.get("docs",[]):
        h=d["id"];path=d.get("path");year=years.get(h)
        if not path or h in known or attendance(d.get("name","")):continue
        if not year and kinds.get(h)!="Ministrado":print("Revisar ano:",d.get("name",""));continue
        try:
            if not re.fullmatch(r"vault/documents/\d{4}/"+re.escape(h)+r"\.bin",path):raise ValueError("Caminho incompatível com hash")
            raw=store.read(path)
            if not raw:raise ValueError("Arquivo remoto não encontrado")
            data=open_seal(key,raw[1],path)
            dest,created=write_download(root,year,d["name"],d["mime"],h,data,ministrado=kinds.get(h)=="Ministrado")
            known.add(h)
            if created:n+=1;print("Recebido:",dest)
        except Exception as e:errors+=1;print("Falha ao receber:",d.get("name",""),type(e).__name__,str(e))
    print("Recebidos:",n,"| Falhas:",errors)
    return errors

def organize_confirmed(root,store,password):
    # Re-read the committed manifest. A failed or conflicting upload cannot trigger a move.
    _,_,key,state=load_manifest(store,password)
    docs={d["id"]:d for d in state["docs"]}
    approved=[];errors=0
    for row in plan(root,state,confirmed_only=True):
        if row["action"]!="mover":
            print("Organização pendente:",row["source"],row["reason"]);continue
        try:
            h=row["sha256"];path=docs[h]["path"]
            if not re.fullmatch(r"vault/documents/\d{4}/"+re.escape(h)+r"\.bin",path):raise ValueError("Caminho divergente")
            remote=store.read(path)
            if not remote or hashlib.sha256(open_seal(key,remote[1],path)).hexdigest()!=h:raise ValueError("Original remoto não confirmado")
            approved.append(row)
        except Exception as e:errors+=1;print("Organização não autorizada:",row["source"],type(e).__name__,str(e))
    if approved:
        report=apply_plan(root,approved)
        for row in report:
            print("Organização:",row["result"],row["source"],"=>",row["target"])
            errors+=row["result"]!="movido"
    return errors

def cycle(root,store,password,download,auto):
    print(log_time(),"Início do sincronismo",flush=True)
    failures=sync(root,store,password)
    if download:failures+=receive(root,store,password)
    if auto and not failures:failures+=organize_confirmed(root,store,password)
    print(log_time(),"Fim do sincronismo | Falhas:",failures,flush=True)
    return failures

def main():
    p=argparse.ArgumentParser(description="Career Lab: biblioteca privada local")
    p.add_argument("--root",type=pathlib.Path)
    p.add_argument("--forget-token",action="store_true",help="Esquecer token associado a este usuário Windows")
    p.add_argument("--new-token",action="store_true",help="Informar outro token sem usar o salvo")
    p.add_argument("--preview-sync",action="store_true",help="Conferência de envio/recebimento sem modificar dados")
    p.add_argument("--watch",action="store_true")
    p.add_argument("--auto",action="store_true",help="Sincronizar a cada 60 segundos e organizar somente arquivos verificados")
    p.add_argument("--log-file",type=pathlib.Path,help="Log local UTF-8")
    p.add_argument("--unattended",action="store_true",help="Execução autorizada sem interação; exige token salvo e acesso sem senha")
    p.add_argument("--review-list",action="store_true",help="Listar pendências de cursos e documentos, somente leitura")
    p.add_argument("--download",action="store_true",help="Receber originais cifrados do cofre para pastas anuais")
    p.add_argument("--organize",action="store_true",help="Ensaio de organização, sem alterar arquivos ou dados remotos")
    p.add_argument("--apply",action="store_true",help="Executar a organização exibida, após confirmação")
    a=p.parse_args()
    if a.auto and not (a.watch and a.download and a.unattended):p.error("--auto exige --watch --download --unattended")
    if a.log_file:
        a.log_file.parent.mkdir(parents=True,exist_ok=True)
        sys.stdout=sys.stderr=a.log_file.open("a",encoding="utf-8",buffering=1)
    if a.forget_token:
        credentials.forget_token();print("Token local esquecido.");return
    if not a.root:p.error("--root é obrigatório")
    if a.unattended and (not a.watch or not a.download or a.new_token or a.organize or a.apply or a.preview_sync or a.review_list):p.error("--unattended exige --watch --download e token salvo")
    if a.review_list and (a.watch or a.download or a.organize or a.apply or a.preview_sync):p.error("--review-list é uma operação separada")
    if a.preview_sync and (a.organize or a.apply or a.watch or a.download):p.error("--preview-sync é uma operação separada")
    if a.apply and not a.organize:p.error("--apply exige --organize")
    if a.organize and (a.watch or a.download):p.error("Organização é uma operação separada; não combine com watch/download")
    if not a.root.is_dir():raise SystemExit("Pasta não existe")
    a.root=a.root.resolve()
    print("Arquivos elegíveis:",sum(1 for _ in files(a.root)))
    token=None
    if not a.new_token:
        try:token=credentials.read_token()
        except Exception:print("Token local indisponível. Informe um novo.")
    saved=bool(token)
    if saved:print("Usando token associado a este usuário Windows.")
    elif a.unattended:raise SystemExit("Token salvo indisponível. Execute a associação interativa.")
    else:token=getpass.getpass("Token GitHub: ").strip()
    try:
        store=Store(token)
        access=store.read(ACCESS_KEY)
        if a.unattended and not access:raise SystemExit("Acesso somente por token não ativado.")
        password=None if access else getpass.getpass("Senha original do cofre: ")
        _,_,_,verified_state=load_manifest(store,password)
    except requests.HTTPError as exc:
        print("GitHub recusou o acesso:",exc.response.status_code if exc.response is not None else "erro")
        print("Use --new-token para substituir um token salvo.");raise SystemExit(1)
    except ValueError as exc:
        print(str(exc));raise SystemExit(1)
    if not saved and credentials.supported():
        if input("Lembrar token neste usuário Windows (DPAPI)? [s/N] ").strip().lower()=="s":
            try:credentials.save_token(token);print("Token associado ao usuário Windows.")
            except Exception:print("Não foi possível lembrar o token; operação pode prosseguir.")
    token=None
    if a.review_list:
        docs=verified_state.get("docs",[])
        for c in verified_state.get("courses",[]):
            linked=[d for d in docs if d.get("courseId")==c.get("id")]
            if "revis" in str(c.get("status","")).lower() or c.get("verification")=="Pendente" or any(d.get("verification")=="Pendente" for d in linked):
                print(json.dumps({k:c.get(k) for k in ("id","title","completedOn","minutes","kind","status","verification","institution")}|{"documentos":[{k:d.get(k) for k in ("id","name","verification","year")} for d in linked]},ensure_ascii=False))
        print("SOMENTE LEITURA: nenhum registro alterado.");return
    if a.preview_sync:
        rows=sync_preview(a.root,verified_state)
        for row in rows:print(json.dumps(row,ensure_ascii=False))
        for action in ("enviar conhecido","revisar novo arquivo","receber"):
            print(action.capitalize()+":",sum(r["action"]==action for r in rows))
        print("ENSAIO DE SINCRONIZAÇÃO: nenhum arquivo ou dado remoto alterado.");return
    if a.organize:
        rows=plan(a.root,verified_state)
        for row in rows:print(json.dumps(row,ensure_ascii=False))
        print("A mover:",sum(r["action"]=="mover" for r in rows),"| Revisar:",sum(r["action"]=="revisar" for r in rows))
        if not a.apply:print("ENSAIO: nenhum arquivo alterado.");return
        if input("Confirma mover APENAS os itens exibidos? Digite ORGANIZAR: ")!="ORGANIZAR":return
        report=apply_plan(a.root,rows);print("Movidos:",sum(r["result"]=="movido" for r in report),"| Relatório JSONL na raiz.")
        return
    if not a.unattended and input("Autoriza enviar os documentos ao cofre privado"+(" e receber certificados na pasta local" if a.download else "")+"? [s/N] ").lower()!="s":return
    errors=cycle(a.root,store,password,a.download,a.auto)
    if a.watch:
        last=None;last_manifest=None
        previous=store.read(STATUS)
        if previous:
            try:last=json.loads(previous[1]).get("requestSha")
            except (ValueError,TypeError):pass
        print(log_time(),"Agente ativo; consulta a cada 60 segundos.",flush=True)
        while True:
            try:
                time.sleep(60)
                request=store.read(REQUEST)
                pending=bool(request and request[0]!=last)
                if pending:print(log_time(),"Solicitação recebida",request[0],flush=True)
                if pending or a.auto:
                    failures=cycle(a.root,store,password,a.download,a.auto)
                    if pending:
                        previous=store.read(STATUS)
                        store.put(STATUS,json.dumps(dict(requestSha=request[0],failures=failures,completedAt=now())).encode(),previous[0] if previous else None)
                        print(log_time(),"Retorno registrado no Career Lab | Falhas:",failures,flush=True)
                        last=request[0]
                elif a.download:
                    manifest=store.read(MANIFEST)
                    if manifest and manifest[0]!=last_manifest:
                        if receive(a.root,store,password)==0:last_manifest=manifest[0]
            except Exception as e:print(log_time(),"Sincronismo interrompido:",type(e).__name__,str(e),flush=True)
if __name__=="__main__":
    try:main()
    except KeyboardInterrupt:print(log_time(),"Agente encerrado.",flush=True)
