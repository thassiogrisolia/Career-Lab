"""Windows folder synchronizer; encrypted GitHub vault protocol v1."""
import argparse, base64, datetime as dt, getpass, hashlib, json, mimetypes, os, pathlib, re, time, uuid, sys
import requests
from cryptography.hazmat.primitives.ciphers.aead import AESGCM
from cryptography.exceptions import InvalidTag
import windows_credentials as credentials
import unicodedata
from academic_portfolio import graduation_plan
from local_library import safe_move, safe_child, valid_date
from local_library import eligible, digest, plan, apply_plan, manifest_years, is_year, write_download, attendance, sync_preview, filename_year, TAUGHT, document_kind
REPO="thassiogrisolia/Career-Lab-Data"
MANIFEST="vault/manifest.json"
ACCESS_KEY="vault/access-key.json"
REQUEST="vault/sync-request.json"
STATUS="vault/sync-status.json"
QUEUE_REQUEST="vault/queue-request.json"
QUEUE_STATUS="vault/queue-status.json"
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
        if not re.fullmatch(r"vault/(?:manifest\.json|access-key\.json|sync-request\.json|sync-status\.json|queue-request\.json|queue-status\.json|documents/\d{4}/[a-f0-9]{64}\.bin|school-documents/[a-f0-9]{64}\.bin)",path):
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
                c=dict(id=cid,title=p.stem,category="A classificar",institution="",completedOn=date,minutes=suggested_minutes(p.name),expiresOn="",renewalId="",kind="Ministrado" if p.parent==root/TAUGHT else "Individual",status="Pendente de revisão",verification="Pendente",notes="Importado pelo agente Windows. Conferir informações no certificado.",investment=0,validationUrl="",docIds=[h],rhStatus="Não se aplica" if p.parent==root/TAUGHT else "Pendente")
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

def cycle(root,store,password,download,organize):
    print(log_time(),"Início do sincronismo",flush=True)
    failures=sync(root,store,password)
    if download:failures+=receive(root,store,password)
    if organize and not failures:failures+=organize_confirmed(root,store,password)
    print(log_time(),"Fim do sincronismo | Falhas:",failures,flush=True)
    return failures

def poll_request(store,last,run):
    """Read only the request marker while idle. Never scan files without a new request."""
    request=store.read(REQUEST)
    if not request or request[0]==last:return last
    current=request[0]
    print(log_time(),"Solicitação recebida",current,flush=True)
    try:
        failures=run()
    except Exception as e:
        failures=1
        print(log_time(),"Falha no sincronismo:",type(e).__name__,str(e),flush=True)
    try:
        previous=store.read(STATUS)
        store.put(STATUS,json.dumps(dict(requestSha=current,failures=failures,completedAt=now())).encode(),previous[0] if previous else None)
        print(log_time(),"Retorno registrado no Career Lab | Falhas:",failures,flush=True)
    except Exception as e:
        print(log_time(),"Falha ao registrar retorno; nova solicitação necessária:",type(e).__name__,str(e),flush=True)
    return current


def clean_title(name):
    text=re.sub(r"\.[a-z]{2,5}$","",name,flags=re.I)
    text=re.sub(r"\d{4}[-.]\d{2}[-.]\d{2}","",text)
    text=re.sub(r"\([^)]*\d+\s*(?:h|min)[^)]*\)","",text,flags=re.I)
    text=re.sub(r"^certificado\s*[-:]?\s*","",text,flags=re.I)
    text="".join(c for c in unicodedata.normalize("NFD",text.lower()) if not unicodedata.combining(c))
    return re.sub(r"[^a-z0-9]+"," ",text).strip()

def display_title(p):
    text=re.sub(r"\d{4}[-.]\d{2}[-.]\d{2}","",p.stem)
    text=re.sub(r"\([^)]*\d+\s*(?:h|min)[^)]*\)","",text,flags=re.I)
    return text.strip(" -_") or p.stem

def stable_bytes(p):
    a=p.stat()
    if not 0<a.st_size<=10*1024*1024 or time.time()-a.st_mtime<15:return None
    data=p.read_bytes();b=p.stat()
    if (a.st_size,a.st_mtime_ns)!=(b.st_size,b.st_mtime_ns) or len(data)!=a.st_size:return None
    return data

def save_state(store,sha,salt,key,s):
    s["updatedAt"]=now()
    b=seal(key,json.dumps(s,ensure_ascii=False,separators=(",",":")).encode(),MANIFEST)
    return store.put(MANIFEST,json.dumps(dict(version=1,salt=b64(salt),iv=b64(b[:12]),data=b64(b[12:]))).encode(),sha)

def find_course(s,p,date,minutes):
    if not valid_date(date) or not minutes:return None
    title=clean_title(p.name);radar={r["id"]:r for r in s.get("radar",[])}
    matches=[c for c in s["courses"] if c.get("kind")=="Individual" and c.get("status")=="Concluído" and c.get("completedOn")==date and c.get("minutes")==minutes and title in (clean_title(c.get("title","")),clean_title(radar.get(c.get("radarId"),{}).get("title","")))]
    return matches[0] if len(matches)==1 else None

def suggested_destination(root,p,c,d):
    if c.get("kind")=="Ministrado":return root/TAUGHT/p.name
    date=c.get("completedOn","")
    year=date[:4] if valid_date(date) else d.get("year","")
    if not is_year(year):return None
    return root/year/p.name

def detect_queue(root,store,password):
    sha,salt,key,s=load_manifest(store,password)
    docs={d["id"]:d for d in s["docs"]}
    courses={c["id"]:c for c in s["courses"]}
    excluded={d["id"] for d in s.get("excludedDocs",[])}
    rows=[];seen=set();errors=0;changed=False
    for p in files(root):
        try:
            data=stable_bytes(p)
            if data is None:
                errors+=1;print("Arquivo local ainda indisponível:",p.name);continue
            h=hashlib.sha256(data).hexdigest()
            if h in excluded or h in seen:continue
            seen.add(h);d=docs.get(h)
            if not d:
                date=suggested_date(p.name);minutes=suggested_minutes(p.name)
                kind="Ministrado" if p.parent==root/TAUGHT else "Individual"
                c=find_course(s,p,date,minutes) if kind=="Individual" else None
                if not c:
                    title=display_title(p)
                    radar=[r for r in s.get("radar",[]) if clean_title(r.get("title",""))==clean_title(title) and r.get("track")!="Acadêmico"]
                    r=radar[0] if len(radar)==1 else {}
                    # Filename/radar evidence is not a verified completion. User confirms the course.
                    c=dict(id=str(uuid.uuid4()),title=title,institution=r.get("institution",""),category="TIC e dados" if r.get("track")=="TIC" else "Infraestrutura rodoviária" if r.get("track")=="Rodovias" else "A classificar",completedOn=date,minutes=minutes,expiresOn="",renewalId="",kind=kind,status="Pendente de revisão",verification="Pendente",notes="Detectado localmente; confirme os dados e a conclusão.",investment=0,validationUrl="",docIds=[],rhStatus="Pendente",studyTracked=kind=="Individual")
                    if r:c.update(radarId=r["id"],track=r["track"])
                    s["courses"].append(c);courses[c["id"]]=c
                if not c.get("rhStatus"):c["rhStatus"]="Pendente"
                year=date[:4] or filename_year(p.name) or (p.parent.name if is_year(p.parent.name) else "0000")
                d=dict(id=h,name=p.name,year=year,mime=mimetypes.guess_type(p.name)[0] or "application/octet-stream",size=len(data),path="",courseId=c["id"],verification="Pendente",validationUrl="",method="SHA-256 local; somente metadados",checkedOn="",signature="Não avaliada",notes="Original ainda não enviado")
                s["docs"].append(d);docs[h]=d
                if h not in c["docIds"]:c["docIds"].append(h)
                changed=True
            c=courses.get(d.get("courseId"),{})
            target=suggested_destination(root,p,c,d)
            if d.get("path") and target==p:continue
            rows.append(dict(id=h,source=p.relative_to(root).as_posix(),destination=target.relative_to(root).as_posix() if target else "",conflict=bool(target and target!=p and target.exists())))
        except Exception as e:errors+=1;print("Falha na detecção:",p.name,type(e).__name__,str(e))
    # Replace the queue with currently observed hashes; preserve old rows on partial failure.
    if errors:
        rows += [r for r in s.get("localQueue",[]) if r["id"] not in {x["id"] for x in rows}]
    if changed or s.get("localQueue",[])!=rows:
        s["localQueue"]=rows;save_state(store,sha,salt,key,s)
    print("Pendências locais:",len(rows),"| Falhas:",errors)
    return errors

def approve_queue(root,store,password,request):
    sha,salt,key,s=load_manifest(store,password)
    if request.get("manifestSha")!=sha:raise ValueError("Cadastro mudou; atualize os dados e autorize novamente")
    ids=request.get("ids")
    if not isinstance(ids,list) or not ids or len(ids)!=len(set(ids)) or any(not isinstance(h,str) or not re.fullmatch(r"[a-f0-9]{64}",h) for h in ids):raise ValueError("Seleção inválida")
    queue={r["id"]:r for r in s.get("localQueue",[])}
    docs={d["id"]:d for d in s["docs"]};courses={c["id"]:c for c in s["courses"]}
    excluded={d["id"] for d in s.get("excludedDocs",[])}
    # Preflight every selected item before any remote upload or local move.
    work=[]
    for h in ids:
        if h not in queue or h not in docs or h in excluded:raise ValueError("Documento não está na fila ativa")
        r=queue[h];d=docs[h];c=courses.get(d.get("courseId"),{})
        if c.get("status")!="Concluído" or (c.get("rhStatus") not in ("Enviado","Não se aplica") and not (d.get("path") and not c.get("rhStatus"))):raise ValueError("Confirme conclusão e entrega ao RH antes de autorizar")
        p=root/r["source"]
        if p not in set(files(root)) or not safe_child(p):raise ValueError("Origem ausente ou não autorizada")
        data=stable_bytes(p)
        if data is None or hashlib.sha256(data).hexdigest()!=h:raise ValueError("Arquivo alterado; solicite nova detecção")
        target=suggested_destination(root,p,c,d)
        if target is None or target.relative_to(root).as_posix()!=r.get("destination") or (target!=p and target.exists()):raise ValueError("Destino alterado ou ocupado; solicite nova detecção")
        year=c.get("completedOn","")[:4] or d.get("year","")
        if not is_year(year):raise ValueError("Ano não confirmado")
        path=d.get("path") or "vault/documents/"+year+"/"+h+".bin"
        if not re.fullmatch(r"vault/documents/\d{4}/"+h+r"\.bin",path):raise ValueError("Caminho remoto inválido")
        work.append((h,p,target,path,data,d,year))
    for h,p,target,path,data,d,year in work:
        old=store.read(path)
        if not old:
            store.put(path,seal(key,data,path));old=store.read(path)
        if not old or hashlib.sha256(open_seal(key,old[1],path)).hexdigest()!=h:raise ValueError("Original remoto não confirmado")
        d.update(path=path,year=year,size=len(data))
    sha=save_state(store,sha,salt,key,s)
    # Committed encrypted originals exist before moving. Each move rechecks the exact hash.
    errors=0;finished=set()
    for h,p,target,path,data,d,year in work:
        try:
            if store.read(MANIFEST)[0]!=sha:raise ValueError("Cadastro mudou durante a organização")
            if target!=p:
                report=apply_plan(root,[dict(action="mover",source=str(p),target=str(target),sha256=h,reason="Autorização individual no Career Lab")])
                if report[0]["result"]!="movido":raise ValueError("Movimento não concluído; original preservado")
            finished.add(h)
        except Exception as e:errors+=1;print("Organização pendente:",p.name,type(e).__name__,str(e))
    if finished:
        s["localQueue"]=[r for r in s.get("localQueue",[]) if r["id"] not in finished]
        save_state(store,sha,salt,key,s)
    return errors


def academic_name(name,first_name=""):
    text=clean_title(name)
    text=re.sub(r"\b(?:19|20)\d{2}\b"," ",text)
    text=re.sub(r"\bfrente e verso\b"," ",text)
    text=" ".join(text.split())
    prefix=clean_title(first_name)
    if prefix and text.startswith(prefix+" "):text=text[len(prefix)+1:]
    return text

def school_folder(root):
    folder=root/"Formação acadêmica"/"Comprovantes escolares"
    if not all(safe_child(p) and p.is_dir() for p in (folder.parent,folder)):raise ValueError("Pasta escolar ausente ou insegura")
    return folder

def school_level(name):
    t=clean_title(name)
    found=[level for level in ("Ensino Fundamental","Ensino Médio") if re.search(r"\b"+clean_title(level)+r"\b",t)]
    return found[0] if len(found)==1 else None

def verify_archived(store,key,d):
    h=d.get("id","");path=d.get("path","")
    if not re.fullmatch(r"[a-f0-9]{64}",h) or not re.fullmatch(r"vault/(?:documents/\d{4}|school-documents)/"+h+r"\.bin",path):raise ValueError("Arquivo arquivado inválido")
    # GitHub may briefly return 404 immediately after a successful write.
    # Retry only absence, never ignore an authentication or integrity error.
    for attempt,delay in enumerate((0,2,4,8,12,20),1):
        if delay:
            print(f"Leitura remota indisponível; tentativa {attempt}/6.",flush=True)
            time.sleep(delay)
        raw=store.read(path)
        if raw is None:continue
        if hashlib.sha256(open_seal(key,raw[1],path)).hexdigest()!=h:
            raise ValueError("Integridade do original remoto divergente")
        return
    raise ValueError("Original remoto não confirmado após seis tentativas")

def event_match(s,p):
    # Only explicitly named front/back copies, with a unique year and exact normalized event name.
    if p.suffix.lower()!=".pdf" or not re.search(r"\bfrente e verso\b",clean_title(p.name)):return None
    year=filename_year(p.name)
    if not year:
        found=set(re.findall(r"\b(?:19|20)\d{2}\b",clean_title(p.name)))
        if len(found)!=1:return None
        year=found.pop()
    first=(s.get("profile",{}).get("name","").split() or [""])[0]
    title=academic_name(p.name,first)
    if not title:return None
    hits=[]
    for c in s["courses"]:
        if c.get("status")!="Concluído" or c.get("kind")!="Individual" or c.get("rhStatus")=="Pendente" or not valid_date(c.get("completedOn","")) or c["completedOn"][:4]!=year:continue
        docs=[d for d in s["docs"] if d.get("courseId")==c["id"] and d.get("path")]
        if docs and title in [academic_name(c.get("title",""),first)]+[academic_name(d.get("name",""),first) for d in docs]:
            hits.append((year,c,docs))
    return hits[0] if len(hits)==1 else None

def safe_copy_move(root,p,year,h,alternate):
    if p.parent!=root or not safe_child(p) or digest(p)!=h:raise ValueError("Origem alterada")
    folder=root/year
    if not is_year(year) or not safe_child(folder) or (folder.exists() and not folder.is_dir()):raise ValueError("Pasta anual insegura")
    folder.mkdir(exist_ok=True)
    if alternate:
        folder=folder/"Cópias locais"
        if not safe_child(folder) or (folder.exists() and not folder.is_dir()):raise ValueError("Pasta de cópias insegura")
        folder.mkdir(exist_ok=True)
    target=folder/p.name
    if target.exists():raise FileExistsError("Destino já existe; cópia na raiz preservada")
    os.link(p,target)
    if not os.path.samefile(p,target) or digest(target)!=h:raise ValueError("Conferência do destino falhou; origem preservada")
    p.unlink()
    return target

def academic_sync(root,store,password,request):
    sha,salt,key,s=load_manifest(store,password)
    if request.get("manifestSha")!=sha:raise ValueError("Cadastro mudou; atualize os dados e solicite novamente")
    try:folder=school_folder(root)
    except ValueError:
        if not (root/'Graduacao_UNEMAT').is_dir():raise
        folder=None
    portfolio,graduation_new=graduation_plan(root,s,stable_bytes,safe_child,now)
    known={d["id"]:d for d in s.get("schoolDocs",[])}
    superseded={d["id"] for d in s.get("archivedSchoolDocs",[])}
    other={d["id"] for d in s["docs"]+s.get("excludedDocs",[])}
    new=list(graduation_new);moves=[];errors=0
    if portfolio:
        for spec in portfolio['documents']:
            if spec['sha256'] in known:verify_archived(store,key,known[spec['sha256']])
        for _,_,d in graduation_new:known[d['id']]=d
    # Preflight the local school files and existing archived event links.
    for p in sorted(folder.iterdir()) if folder else []:
        if not safe_child(p) or not p.is_file() or p.suffix.lower()!=".pdf":continue
        try:
            level=school_level(p.name)
            if not level:raise ValueError("Etapa escolar não identificada no nome; use o envio manual")
            data=stable_bytes(p)
            if data is None or not data.startswith(b"%PDF-") or b"%%EOF" not in data[-2048:]:raise ValueError("PDF inválido ou ainda em gravação")
            h=hashlib.sha256(data).hexdigest()
            if h in superseded:continue
            if h in other:raise ValueError("Documento já vinculado a curso; revisão necessária")
            if h in known:
                verify_archived(store,key,known[h]);continue
            path="vault/school-documents/"+h+".bin"
            year=filename_year(p.name)
            if not year:
                years=set(re.findall(r"\b(?:19|20)\d{2}\b",clean_title(p.name)))
                year=years.pop() if len(years)==1 else ""
            d=dict(id=h,name=p.name,level=level,institution="",completedOn="",notes=("Ano indicado no nome: "+year+". " if year else "")+"Comprovante importado da pasta escolar por solicitação; dados a conferir.",path=path,size=len(data),mime="application/pdf",addedAt=now())
            new.append((p,data,d));known[h]=d
        except Exception as e:errors+=1;print("Comprovante pendente:",p.name,str(e))
    for p in sorted(root.iterdir()):
        if not safe_child(p) or not p.is_file() or p.suffix.lower()!=".pdf" or not re.search(r"\bfrente e verso\b",clean_title(p.name)):continue
        try:
            match=event_match(s,p)
            if not match:raise ValueError("Nenhum evento já arquivado identificado de forma única; arquivo preservado")
            year,c,docs=match
            data=stable_bytes(p)
            if data is None or not data.startswith(b"%PDF-"):raise ValueError("PDF inválido ou ainda em gravação")
            h=hashlib.sha256(data).hexdigest()
            exact=next((d for d in docs if d["id"]==h),None)
            if exact:verify_archived(store,key,exact)
            else:
                # Different bytes are a local alternate copy, not a new qualification or verified duplicate.
                for d in docs:verify_archived(store,key,d)
            existing_local=any(digest(f)==h for f in files(root) if f!=p and f.parent==root/year)
            moves.append((p,year,h,not exact or existing_local))
        except Exception as e:errors+=1;print("Evento pendente:",p.name,str(e))
    if new or portfolio:
        for p,data,d in new:
            if digest(p)!=d["id"]:raise ValueError("Comprovante alterado após conferência")
            raw=store.read(d["path"])
            if not raw:store.put(d["path"],seal(key,data,d["path"]))
            verify_archived(store,key,d)
        s["schoolDocs"]=[*s.get("schoolDocs",[]),*(d for _,_,d in new)]
        if portfolio:
            s['academicPortfolio']=portfolio
            translations={x['source']:x['english'] for x in s['profile'].get('englishTranslations',[])}
            for skill in portfolio['skills']:
                translations.setdefault(skill['label'],skill['english'])
                for a,b in zip(skill.get('evidence',[]),skill.get('evidenceEn',[])):translations.setdefault(a,b)
            translations.setdefault(portfolio['degree']+' — '+portfolio['institution']+' — '+portfolio['status'],portfolio['degreeEn']+' — '+portfolio['institution']+' — '+portfolio['statusEn'])
            s['profile']['englishTranslations']=[dict(source=k,english=v) for k,v in translations.items()]
        sha=save_state(store,sha,salt,key,s)
    for p,year,h,alternate in moves:
        try:
            if store.read(MANIFEST)[0]!=sha:raise ValueError("Cadastro mudou; organização interrompida")
            target=safe_copy_move(root,p,year,h,alternate)
            print("Cópia organizada:",target)
        except Exception as e:errors+=1;print("Evento pendente:",p.name,str(e))
    print("Comprovantes escolares novos:",len(new),"| Eventos identificados:",len(moves),"| Falhas:",errors,flush=True)
    return errors


def reconcile_entry(root,store,password,download):
    # Only eligible files and active course documents. No moves, deletions or replacement.
    _,_,_,before=load_manifest(store,password)
    previously_detected={d["id"] for d in before.get("docs",[])}
    failures=detect_queue(root,store,password)
    manifest_sha,salt,key,s=load_manifest(store,password)
    local={}
    for p in files(root):
        try:
            data=stable_bytes(p)
            if data is None:raise ValueError("Arquivo indisponível")
            h=hashlib.sha256(data).hexdigest()
            local.setdefault(h,[]).append(p)
        except Exception as e:failures+=1;print("Conferência local:",p.name,str(e))
    # Annual placement is explicit owner organization, not an assertion of RH delivery.
    # Only already-detected hashes with a unique existing course and matching annual folder.
    archived=0
    courses={c["id"]:c for c in s["courses"]}
    excluded={d["id"] for d in s.get("excludedDocs",[])}
    for d in s["docs"]:
        h=d["id"];c=courses.get(d.get("courseId"),{});date=c.get("completedOn","")
        if h not in previously_detected or d.get("path") or h in excluded or c.get("kind")!="Individual" or c.get("status") not in ("Concluído","Pendente de revisão") or not valid_date(date) or h not in c.get("docIds",[]):continue
        candidates=[p for p in local.get(h,[]) if p.parent==root/date[:4]]
        if len(candidates)!=1:continue
        try:
            data=stable_bytes(candidates[0])
            if data is None or hashlib.sha256(data).hexdigest()!=h:raise ValueError("Original local alterado")
            if store.read(MANIFEST)[0]!=manifest_sha:raise ValueError("Manifesto alterado; nova conferência necessária")
            path="vault/documents/"+date[:4]+"/"+h+".bin"
            old=store.read(path)
            if not old:store.put(path,seal(key,data,path))
            verify_archived(store,key,dict(id=h,path=path))
            d.update(path=path,year=date[:4],size=len(data))
            s["localQueue"]=[r for r in s.get("localQueue",[]) if r["id"]!=h]
            archived+=1;print("Original anual arquivado; RH preservado:",d["name"])
        except Exception as e:failures+=1;print("Arquivamento anual:",d["name"],str(e))
    if archived:
        # Preserve optimistic concurrency; do not mark RH or course completion.
        manifest_sha=save_state(store,manifest_sha,salt,key,s)
    recovered=0
    active=[d for d in s.get("docs",[]) if d.get("path") and not attendance(d.get("name",""))]
    for d in active:
        h=d["id"];path=d["path"]
        if h not in local:continue
        try:
            if not re.fullmatch(r"vault/documents/\d{4}/"+re.escape(h)+r"\.bin",path):raise ValueError("Caminho inválido")
            raw=store.read(path)
            if raw is not None:
                if hashlib.sha256(open_seal(key,raw[1],path)).hexdigest()!=h:raise ValueError("Integridade divergente; não sobrescrito")
                continue
            # Restore only a missing blob with the exact hash already authorized in the manifest.
            data=stable_bytes(local[h][0])
            if data is None or hashlib.sha256(data).hexdigest()!=h:raise ValueError("Original local alterado")
            if store.read(MANIFEST)[0]!=manifest_sha:raise ValueError("Manifesto alterado; nova conferência necessária")
            store.put(path,seal(key,data,path));verify_archived(store,key,d);recovered+=1
            print("Original remoto recuperado:",d["name"])
        except Exception as e:failures+=1;print("Conferência GitHub:",d["name"],str(e))
    if download:failures+=receive(root,store,password)
    # Re-scan after downloads, preserving all duplicates.
    after={}
    for p in files(root):
        try:
            h=digest(p);after[h]=after.get(h,0)+1
        except Exception as e:failures+=1;print("Conferência final:",p.name,str(e))
    missing=sum(d["id"] not in after for d in active)
    duplicates=sum(n-1 for n in after.values())
    audit=dict(localChecked=sum(after.values()),localMissing=missing,remoteRecovered=recovered,annualArchived=archived,localDuplicates=duplicates,download=bool(download))
    print("Conciliação de acesso:",json.dumps(audit),flush=True)
    return dict(failures=failures,audit=audit)


def queue_command(root,store,password,request,download):
    if request.get("protocol")!=2:raise ValueError("Protocolo incompatível")
    if request.get("mode")=="detect":
        if request.get("audit") is True:return reconcile_entry(root,store,password,download)
        failures=detect_queue(root,store,password)
        if download:failures+=receive(root,store,password)
        return failures
    if request.get("mode")=="approve":return approve_queue(root,store,password,request)
    if request.get("mode")=="academic":return academic_sync(root,store,password,request)
    raise ValueError("Operação desconhecida")

def poll_queue_request(store,last,run):
    request=store.read(QUEUE_REQUEST)
    if not request or request[0]==last:return last
    current=request[0]
    audit=None
    try:
        result=run(json.loads(request[1]))
        if isinstance(result,dict):failures=result["failures"];audit=result.get("audit")
        else:failures=result
    except Exception as e:failures=1;print(log_time(),"Falha:",type(e).__name__,str(e),flush=True)
    try:
        previous=store.read(QUEUE_STATUS)
        store.put(QUEUE_STATUS,json.dumps(dict(protocol=2,requestSha=current,failures=failures,completedAt=now(),**({"audit":audit} if audit is not None else {}))).encode(),previous[0] if previous else None)
    except Exception as e:print(log_time(),"Falha no retorno:",type(e).__name__,str(e),flush=True)
    print(log_time(),"Solicitação concluída | Falhas:",failures,flush=True)
    return current


def main():
    p=argparse.ArgumentParser(description="Career Lab: biblioteca privada local")
    p.add_argument("--root",type=pathlib.Path)
    p.add_argument("--forget-token",action="store_true",help="Esquecer token associado a este usuário Windows")
    p.add_argument("--new-token",action="store_true",help="Informar outro token sem usar o salvo")
    p.add_argument("--preview-sync",action="store_true",help="Conferência de envio/recebimento sem modificar dados")
    p.add_argument("--watch",action="store_true")
    p.add_argument("--log-file",type=pathlib.Path,help="Log local UTF-8")
    p.add_argument("--unattended",action="store_true",help="Execução autorizada sem interação; exige token salvo e acesso sem senha")
    p.add_argument("--review-list",action="store_true",help="Listar pendências de cursos e documentos, somente leitura")
    p.add_argument("--download",action="store_true",help="Receber originais cifrados do cofre para pastas anuais")
    p.add_argument("--organize",action="store_true",help="Ensaio de organização, sem alterar arquivos ou dados remotos")
    p.add_argument("--apply",action="store_true",help="Executar a organização exibida, após confirmação")
    a=p.parse_args()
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
    if not a.watch:print("Arquivos elegíveis:",sum(1 for _ in files(a.root)))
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
    if not a.watch:
        raise SystemExit(1 if cycle(a.root,store,password,a.download,False) else 0)
    # On startup, only restore the acknowledged request marker; no initial sync.
    last=None
    previous=store.read(QUEUE_STATUS)
    if previous:
        try:last=json.loads(previous[1]).get("requestSha")
        except (ValueError,TypeError):pass
    print(log_time(),"Agente ativo: protocolo 2; módulo acadêmico 1.4.4; somente sob demanda.",flush=True)
    while True:
        try:
            last=poll_queue_request(store,last,lambda request:queue_command(a.root,store,password,request,a.download))
        except Exception as e:print(log_time(),"Consulta de solicitação indisponível:",type(e).__name__,str(e),flush=True)
        time.sleep(60)
if __name__=="__main__":
    try:main()
    except KeyboardInterrupt:print(log_time(),"Agente encerrado.",flush=True)
