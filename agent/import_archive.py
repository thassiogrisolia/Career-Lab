"""Explicit historical ZIP intake. Run in the existing Windows agent directory.
No network writes or local mutations until the displayed plan is confirmed.
"""
import argparse, csv, copy, hashlib, io, json, os, pathlib, re, shutil, uuid, zipfile, unicodedata
from sync import Store, load_manifest, save_state, verify_archived, seal, now, MANIFEST
from local_library import eligible, digest, safe_child
from windows_credentials import read_token

def norm(v):
    return re.sub(r"[^a-z0-9]+"," ","".join(c for c in unicodedata.normalize("NFD",v.lower()) if not unicodedata.combining(c))).strip()
def title(v):
    return re.sub(r"^(?:(?:curso|treinamento|minicurso|informatica|certificado) (?:de )?)+","",norm(v))
def title_match(a,b):
    a,b=title(a),title(b)
    if not a or not b:return False
    if a==b:return True
    small,big=sorted((a,b),key=len)
    return (len(small.split())>=2 or len(small)>=6) and (" "+small+" ") in (" "+big+" ")
def provider_match(a,b):
    a,b=norm(a),norm(b)
    return bool(a and b and (a==b or (" "+a+" ") in (" "+b+" ") or (" "+b+" ") in (" "+a+" ")))
def sha(data):return hashlib.sha256(data).hexdigest()
def date_value(row):
    period=row["periodo_conclusao"]
    m=re.match(r"^((?:19|20)\d{2})(?:-\d{2}(?:-\d{2})?)?",period)
    if not m:raise ValueError("Período não reconhecido")
    return m[0]
def read_package(path):
    rows=[]
    with zipfile.ZipFile(path) as z:
        if len(z.namelist())!=len(set(z.namelist())):raise ValueError("Entradas ZIP duplicadas")
        raw=z.read("Auditoria.csv").decode("utf-8-sig")
        for r in csv.DictReader(io.StringIO(raw),delimiter=";"):
            name=r["caminho"];p=pathlib.PurePosixPath(name)
            if p.is_absolute() or ".." in p.parts or "\\" in name or any(":" in x for x in p.parts) or p.suffix.lower()!=".pdf":raise ValueError("Caminho inválido")
            info=z.getinfo(name)
            if not 0<info.file_size<=10*1024*1024:raise ValueError("Tamanho fora do limite")
            data=z.read(name)
            if sha(data)!=r["sha256"] or not data.startswith(b"%PDF-") or b"%%EOF" not in data[-2048:]:raise ValueError("Integridade divergente: "+p.name)
            if r["grupo"] not in ("novo","sub","school","rec"):raise ValueError("Grupo inválido")
            date_value(r)
            if r["unidade"] not in ("","h","ha","min") or (r["carga_declarada"] and not re.fullmatch(r"\d+",r["carga_declarada"])):raise ValueError("Carga inválida")
            rows.append((r,data,p.name))
        if len({r["sha256"] for r,_,_ in rows})!=len(rows):raise ValueError("Hashes repetidos no pacote")
        if {r["caminho"] for r,_,_ in rows}!={x for x in z.namelist() if x.lower().endswith(".pdf")}:raise ValueError("PDF não auditado")
    return rows
def classify(r):
    v=norm(r["titulo"]+" "+r["instituicao"])
    if any(x in v for x in ("nr 20","seguranca do trabalho")):return "Segurança e operação"
    if "educacao ambiental" in v:return "Meio ambiente"
    if "propriedade intelectual" in v or "legislacao trabalhista" in v:return "Ética e compliance"
    if "convivencia e fortalecimento" in v:return "Responsabilidade social"
    if any(x in v for x in ("gestao de contratos","licitacoes","pregao","compras publicas","contratos administrativos")):return "Processos corporativos"
    if "empreendedorismo" in v:return "Gestão e liderança"
    if any(x in v for x in ("intel","computacao","informatica","cftv","lpr","tecnologia","storage","gestao de ti","obra modelo","computadores","certificacao digital","clp","ihm","gx works3","automacao industrial")):return "TIC e dados"
    return "A classificar"
def find_matches(s,r):
    date=date_value(r);year=date[:4]
    hits=[]
    for c in s["courses"]:
        if c.get("kind")!="Individual" or not title_match(c.get("title",""),r["titulo"]):continue
        olddate=c.get("completedOn","")
        if olddate and olddate[:4]!=year:continue
        if olddate and len(olddate)==10 and len(date)==10 and olddate!=date:
            # Another event or edition must never be merged based on year alone.
            continue
        if c.get("institution") and not provider_match(c["institution"],r["instituicao"]):continue
        hits.append(c)
    return hits
def link_history(s,r,c):
    date=date_value(r);years={date[:4]}
    if "curriculo historico citava 2014" in norm(r["observacao"]):years.add("2014")
    matches=[]
    for t in s.get("profile",{}).get("historicalTraining",[]):
        if t.get("status") not in ("A recuperar","Sem comprovante"):continue
        if t.get("year") and t["year"] not in years:continue
        if t.get("institution") and not provider_match(t["institution"],r["instituicao"]):
            # Institutional variants may include a parenthetical acronym; do not assume unrelated providers.
            continue
        if any(title_match(x,r["titulo"]) for x in [t["title"],*t.get("aliases",[])]):matches.append(t)
    if len(matches)==1:
        t=matches[0];t["status"]="Vinculado";t["courseId"]=c["id"]
        t["notes"]=(t.get("notes","")+" | Comprovante recuperado; conclusão: "+r["periodo_conclusao"]).strip(" |")
        return 1
    return 0
def plan_archive(state,rows):
    s=copy.deepcopy(state);s.setdefault("schoolDocs",[]);s.setdefault("archivedSchoolDocs",[]);s.setdefault("recognitions",[]);s.setdefault("excludedDocs",[])
    ops=[];pending=[];linked=0
    def issue(r,msg):pending.append((r["titulo"],msg))
    for r,data,name in rows:
        h=r["sha256"];group=r["grupo"];date=date_value(r);year=date[:4];notes=r["observacao"];number=int(r["carga_declarada"] or 0);unit=r["unidade"];minutes=number*60 if unit=="h" else number if unit=="min" else 0
        active=[d for key in ("docs","schoolDocs","recognitions") for d in s[key] if d["id"]==h]
        if len(active)>1:raise ValueError("Hash ativo duplicado")
        if any(d["id"]==h for key in ("excludedDocs","archivedSchoolDocs") for d in s[key]):
            issue(r,"Hash previamente arquivado; não reativado");continue
        target=pathlib.PurePosixPath(year,name)
        if group=="school":target=pathlib.PurePosixPath("Formação acadêmica","Comprovantes escolares",name)
        if group=="rec":
            cat="Honrarias e moções" if "honrarias" in norm(r["caminho"]) else "Esportes e experiências pessoais"
            target=pathlib.PurePosixPath("Reconhecimentos e vivências",cat,name)
        if active:
            ops.append(dict(action="já arquivado",r=r,data=data,doc=active[0],old=[],target=target))
            continue
        old=[]
        if group=="school":
            level="Ensino Fundamental" if "fundamental" in norm(r["titulo"]) else "Ensino Médio" if "medio" in norm(r["titulo"]) else None
            if not level:issue(r,"Etapa escolar não identificada");continue
            candidates=[d for d in s["schoolDocs"] if d["level"]==level and "historico" not in norm(d["name"]) and ("conclusao" in norm(d["name"]) or norm(level) in norm(d["name"]))]
            if len(candidates)!=1:issue(r,"Certificado escolar anterior não identificado de forma única");continue
            old=candidates
            s["schoolDocs"]=[d for d in s["schoolDocs"] if d not in old];s["archivedSchoolDocs"].extend(old)
            doc=dict(id=h,name=name,level=level,institution=r["instituicao"],completedOn=date,notes=notes,path="vault/school-documents/"+h+".bin",size=len(data),mime="application/pdf",addedAt=now())
            s["schoolDocs"].append(doc);action="substituir escolar"
        elif group=="rec":
            if any(norm(d["title"])==norm(r["titulo"]) and d["date"]==date for d in s["recognitions"]):issue(r,"Reconhecimento semelhante já existe");continue
            doc=dict(id=h,name=name,title=r["titulo"],institution=r["instituicao"],date=date,category=cat,notes=notes,path="vault/school-documents/"+h+".bin",size=len(data),mime="application/pdf",addedAt=now())
            s["recognitions"].append(doc);action="novo reconhecimento"
        else:
            hits=find_matches(s,r)
            if group=="sub":
                # Known duplicate scans only: unique title, same exact conclusion date and workload (existing h/a convention retained).
                hits=[c for c in hits if c.get("completedOn")==date and c.get("status")=="Concluído" and c.get("minutes")==minutes and c.get("rhStatus")!="Pendente"]
                if len(hits)!=1:issue(r,"Evento anterior não identificado de forma única");continue
                c=hits[0];old=[d for d in s["docs"] if d.get("courseId")==c["id"] or d["id"] in c.get("docIds",[])]
                if len(old)!=1 or not old[0].get("path"):issue(r,"Requer seleção manual do comprovante anterior");continue
                s["docs"]=[d for d in s["docs"] if d not in old];s["excludedDocs"].extend(old)
                c["docIds"]=[i for i in c.get("docIds",[]) if i not in {d["id"] for d in old}]
                action="substituir evento"
            elif hits:
                if len(hits)!=1:issue(r,"Possíveis cursos duplicados: "+", ".join(c["title"] for c in hits));continue
                c=hits[0]
                if c.get("rhStatus")=="Pendente" or c.get("docIds") or any(d.get("courseId")==c["id"] for d in s["docs"]):
                    issue(r,"Curso existente; conferir comprovante ou RH antes de vincular");continue
                if c.get("minutes",0)!=minutes or c.get("status")!="Concluído":issue(r,"Curso existente com metadados divergentes");continue
                action="vincular curso existente"
            else:
                c=dict(id=str(uuid.uuid4()),title=r["titulo"],category=classify(r),institution=r["instituicao"],completedOn=date,minutes=minutes,expiresOn="2022-05" if "validade expressa ate maio de 2022" in norm(notes) else "",renewalId="",kind="Individual",status="Concluído",verification="Conferido",notes=" | ".join(x for x in (notes,"Emissão: "+r["emissao"] if r["emissao"] else "") if x),investment=0,validationUrl="",docIds=[],historicalEvidence=True)
                if r["periodo_conclusao"]!=date:c["completionPeriod"]=r["periodo_conclusao"]
                if unit in ("h","ha"):c.update(declaredHours=number,hoursUnit=unit)
                if date>="2026-12-17" and len(date)==10:c.update(rhStatus="Pendente",rhSentOn="")
                s["courses"].append(c);action="novo curso"
            doc=dict(id=h,name=name,year=year,mime="application/pdf",size=len(data),path="vault/documents/"+year+"/"+h+".bin",courseId=c["id"],verification="Conferido",validationUrl="",method="Leitura visual e SHA-256 do pacote auditado",checkedOn="",signature="Não avaliada",notes=notes)
            s["docs"].append(doc);c.setdefault("docIds",[]).append(h)
            linked+=link_history(s,r,c)
        ops.append(dict(action=action,r=r,data=data,doc=doc,old=old,target=target))
    return s,ops,pending,linked
def safe_destination(root,target):
    p=root
    for part in target.parts:
        if part in ("",".","..") or "/" in part or "\\" in part or ":" in part:raise ValueError("Destino inválido")
        p=p/part
        if not safe_child(p):raise ValueError("Link ou junção não autorizados: "+str(p))
    return p
def local_copy(root,op):
    target=safe_destination(root,op["target"])
    if target.exists():
        if not target.is_file() or digest(target)!=op["doc"]["id"]:raise ValueError("Destino já existe com conteúdo diferente: "+str(target))
        return
    target.parent.mkdir(parents=True,exist_ok=True)
    with target.open("xb") as f:f.write(op["data"])
    if digest(target)!=op["doc"]["id"]:raise ValueError("Cópia local divergente")
def totals(s):
    courses=[c for c in s["courses"] if c.get("kind")=="Individual" and c.get("status")=="Concluído"]
    return len(courses),sum(c.get("minutes",0) for c in courses),len(s["docs"]),len(s.get("schoolDocs",[])),len(s.get("recognitions",[]))
def main():
    parser=argparse.ArgumentParser();parser.add_argument("--zip",type=pathlib.Path,required=True);parser.add_argument("--root",type=pathlib.Path,required=True);args=parser.parse_args()
    root=args.root.resolve()
    if not root.is_dir():raise ValueError("Pasta de treinamentos não encontrada")
    rows=read_package(args.zip)
    token=read_token()
    if not token:raise ValueError("Token salvo não encontrado")
    store=Store(token);token=None
    original_sha,salt,key,original=load_manifest(store,None)
    s,ops,pending,linked=plan_archive(original,rows)
    for op in ops:
        target=safe_destination(root,op["target"])
        if target.exists() and (not target.is_file() or digest(target)!=op["doc"]["id"]):raise ValueError("Destino conflitante: "+str(target))
        print(op["action"],"|",op["r"]["titulo"],"|",op["target"])
    for item,msg in pending:print("PENDENTE:",item,"|",msg)
    print("Totais anteriores (cursos, minutos, certificados, escolares, reconhecimentos):",totals(original))
    print("Totais previstos:",totals(s),"| Histórico vinculado:",linked,"| Pendências:",len(pending))
    if input("Digite IMPORTAR para autorizar somente as operações acima: ").strip()!="IMPORTAR":
        print("Ensaio encerrado. Nenhuma alteração.");return
    if store.read(MANIFEST)[0]!=original_sha:raise ValueError("Cadastro mudou desde o ensaio; execute novamente")
    # Keep an encrypted snapshot locally; old encrypted blobs are never deleted.
    backup=pathlib.Path(os.environ["LOCALAPPDATA"])/"CareerLab"/"archive-backups"/uuid.uuid4().hex
    backup.mkdir(parents=True)
    (backup/"manifest-before.json").write_bytes(store.read(MANIFEST)[1])
    for op in ops:
        for old in op["old"]:verify_archived(store,key,old)
        d=op["doc"];raw=store.read(d["path"])
        if not raw:store.put(d["path"],seal(key,op["data"],d["path"]))
        verify_archived(store,key,d)
        print("Cofre verificado:",d["name"],flush=True)
    if s!=original:
        committed=save_state(store,original_sha,salt,key,s)
        check,_,_,actual=load_manifest(store,None)
        if check!=committed or actual!=s:raise ValueError("Manifesto não confirmado; organização local interrompida")
    else:committed=original_sha
    failures=[]
    for op in ops:
        try:
            local_copy(root,op)
            # Keep previous versions in a separate, non-monitored backup only after the new copy is verified.
            old_hashes={d["id"] for d in op["old"]}
            if old_hashes:
                candidates=list(eligible(root))
                school=root/"Formação acadêmica"/"Comprovantes escolares"
                if school.is_dir() and safe_child(school) and safe_child(school.parent):candidates.extend(p for p in school.iterdir() if p.is_file() and safe_child(p))
                for p in candidates:
                    if digest(p) not in old_hashes:continue
                    destination=backup/"originais-substituidos"/p.relative_to(root)
                    destination.parent.mkdir(parents=True,exist_ok=True)
                    if destination.exists():raise ValueError("Backup local já existe")
                    shutil.copy2(p,destination)
                    if digest(destination)!=digest(p):raise ValueError("Backup local divergente")
                    p.unlink()
            print("Pasta confirmada:",op["target"])
        except Exception as e:failures.append((op["r"]["titulo"],str(e)))
    (backup/"resultado.json").write_text(json.dumps(dict(totals=totals(s),pending=pending,failures=failures,operations=[dict(action=o["action"],hash=o["doc"]["id"],old=[d["id"] for d in o["old"]],target=str(o["target"])) for o in ops]),ensure_ascii=False,indent=2),encoding="utf-8")
    print("Totais confirmados:",totals(s),"| Pendências:",len(pending),"| Falhas locais:",len(failures))
    for item,msg in failures:print("FALHA LOCAL:",item,msg)
    print("Backup e auditoria:",backup)
    if failures or pending:print("IMPORTAÇÃO PARCIAL: confira as pendências acima.")
    else:print("IMPORTAÇÃO DEFINITIVA CONCLUÍDA.")
if __name__=="__main__":main()
