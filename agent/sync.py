"""Windows folder synchronizer; encrypted GitHub vault protocol v1."""
import argparse, base64, datetime as dt, getpass, hashlib, json, mimetypes, os, pathlib, re, time, uuid
import requests
from cryptography.hazmat.primitives.ciphers.aead import AESGCM
REPO="thassiogrisolia/Career-Lab-Data"
MANIFEST="vault/manifest.json"
REQUEST="vault/sync-request.json"
STATUS="vault/sync-status.json"
EXTS={".pdf",".png",".jpg",".jpeg",".webp"}
def b64(x): return base64.b64encode(x).decode("ascii")
def un64(x): return base64.b64decode(x)
def now(): return dt.datetime.now(dt.timezone.utc).isoformat()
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
        if not re.fullmatch(r"vault/(?:manifest\.json|sync-request\.json|sync-status\.json|documents/\d{4}/[a-f0-9]{64}\.bin)",path):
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
def files(root):
    for p in sorted(root.iterdir()):
        if p.is_symlink():continue
        if p.is_file() and p.suffix.lower() in EXTS:yield p
        elif p.is_dir() and re.fullmatch(r"\d{4}",p.name):
            for f in sorted(p.iterdir()):
                if f.is_file() and not f.is_symlink() and f.suffix.lower() in EXTS:yield f
def suggested_date(name):
    for pattern,order in [(r"(?<!\d)((?:19|20)\d{2})[-.](\d{2})[-.](\d{2})(?!\d)",(0,1,2)),(r"(?<!\d)(\d{2})[-.](\d{2})[-.]((?:19|20)\d{2})(?!\d)",(2,1,0))]:
        m=re.search(pattern,name)
        if m:
            try:return dt.date(*(int(m.groups()[i]) for i in order)).isoformat()
            except ValueError:pass
    return ""
def suggested_minutes(name):
    m=re.search(r"\b(\d+)\s*min\b",name,re.I)
    if m:return int(m.group(1))
    m=re.search(r"\b(\d+)\s*h\b",name,re.I)
    return int(m.group(1))*60 if m else 0
def sync(root,store,password):
    raw=store.read(MANIFEST)
    if not raw:raise ValueError("Inicialize e salve o cofre na interface primeiro.")
    sha,blob=raw;e=json.loads(blob)
    if e.get("version")!=1:raise ValueError("Versão desconhecida")
    salt=un64(e["salt"]);key=key_for(password,salt)
    s=json.loads(open_seal(key,un64(e["iv"])+un64(e["data"]),MANIFEST))
    if s.get("schema")!=1:raise ValueError("Schema desconhecido")
    docs={d["id"]:d for d in s["docs"]};n=0;errors=0
    for p in files(root):
        try:
            if p.stat().st_size>10*1024*1024:print("Ignorado (>10 MB):",p.name);continue
            data=p.read_bytes();h=hashlib.sha256(data).hexdigest()
            if h in docs and docs[h].get("path"):continue
            d=docs.get(h)
            if not d:
                date=suggested_date(p.name);year=date[:4] or (p.parent.name if re.fullmatch(r"\d{4}",p.parent.name) else "0000");cid=str(uuid.uuid4())
                c=dict(id=cid,title=p.stem,category="A classificar",institution="",completedOn=date,minutes=suggested_minutes(p.name),expiresOn="",renewalId="",kind="Individual",status="Pendente de revisão",verification="Pendente",notes="Importado pelo agente Windows. Conferir informações no certificado.",investment=0,validationUrl="",docIds=[h])
                d=dict(id=h,name=p.name,year=year,mime=mimetypes.guess_type(p.name)[0] or "application/octet-stream",size=len(data),path="",courseId=cid,verification="Pendente",validationUrl="",method="SHA-256 local",checkedOn="",signature="Não avaliada",notes="Revisão necessária")
            path="vault/documents/"+d["year"]+"/"+h+".bin"
            old=store.read(path)
            if old:
                if hashlib.sha256(open_seal(key,old[1],path)).hexdigest()!=h:raise ValueError("Integridade divergente")
            else:store.put(path,seal(key,data,path))
            if h not in docs:s["courses"].append(c);s["docs"].append(d);docs[h]=d
            d["path"]=path;d["size"]=len(data);n+=1;print("Sincronizado:",p.name)
        except Exception as e:errors+=1;print("Falha:",p.name,type(e).__name__,str(e))
    if n:
        s["updatedAt"]=now();b=seal(key,json.dumps(s,ensure_ascii=False,separators=(",",":")).encode(),MANIFEST)
        store.put(MANIFEST,json.dumps(dict(version=1,salt=b64(salt),iv=b64(b[:12]),data=b64(b[12:]))).encode(),sha)
    print("Sincronizados:",n,"| Falhas:",errors)
    return errors
def main():
    p=argparse.ArgumentParser();p.add_argument("--root",type=pathlib.Path,required=True);p.add_argument("--watch",action="store_true");a=p.parse_args()
    if not a.root.is_dir():raise SystemExit("Pasta não existe")
    print("Arquivos elegíveis:",sum(1 for _ in files(a.root)))
    if input("Autoriza enviar os documentos ao cofre GitHub privado? [s/N] ").lower()!="s":return
    store=Store(getpass.getpass("Token GitHub: "));password=getpass.getpass("Senha do cofre: ")
    sync(a.root,store,password)
    if a.watch:
        last=None;print("Agente aguardando solicitações (Ctrl+C para sair).")
        while True:
            try:
                request=store.read(REQUEST)
                if request and request[0]!=last:
                    failures=sync(a.root,store,password)
                    previous=store.read(STATUS)
                    store.put(STATUS,json.dumps(dict(requestSha=request[0],failures=failures,completedAt=now())).encode(),previous[0] if previous else None)
                    last=request[0]
            except Exception as e:print("Sincronismo interrompido:",type(e).__name__,str(e))
            time.sleep(60)
if __name__=="__main__":main()
