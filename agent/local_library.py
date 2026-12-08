"""Independent local-library operations. No network, no credentials."""
import datetime as dt
import hashlib
import json
import os
from pathlib import Path
import re
import unicodedata
EXTS={".pdf",".png",".jpg",".jpeg",".webp"}
YEAR=re.compile(r"\d{4}")
TAUGHT="Ministrados Thassio"
def is_year(value):
    return bool(YEAR.fullmatch(str(value))) and str(value)!="0000"
def safe_child(p):
    junction=getattr(p,"is_junction",lambda:False)
    return not p.is_symlink() and not junction()
def attendance(name):
    text=unicodedata.normalize('NFD',name.lower())
    text=''.join(c for c in text if not unicodedata.combining(c))
    text=re.sub(r'[^a-z0-9]+',' ',text)
    return bool(re.search(r'\b(?:lista (?:de )?(?:presenca|frequencia))\b',text))
def eligible(root):
    for p in sorted(root.iterdir()):
        if not safe_child(p):continue
        if p.is_file() and p.suffix.lower() in EXTS and not attendance(p.name):yield p
        elif p.is_dir() and (is_year(p.name) or p.name==TAUGHT):
            for f in sorted(p.iterdir()):
                if safe_child(f) and f.is_file() and f.suffix.lower() in EXTS and not attendance(f.name):yield f
def digest(p):
    h=hashlib.sha256()
    with p.open("rb") as f:
        for block in iter(lambda:f.read(1024*1024),b""):h.update(block)
    return h.hexdigest()
def valid_date(value):
    try:return dt.date.fromisoformat(value).isoformat()==value
    except (ValueError,TypeError):return False
def filename_year(name):
    matches=set()
    for pattern,order in [(r"(?<!\d)(\d{4})[-.](\d{2})[-.](\d{2})(?!\d)",(0,1,2)),(r"(?<!\d)(\d{2})[-.](\d{2})[-.](\d{4})(?!\d)",(2,1,0))]:
        for m in re.finditer(pattern,name):
            try:matches.add(dt.date(*(int(m.groups()[i]) for i in order)).isoformat())
            except ValueError:pass
    # Complete dates take priority; multiple distinct dates remain ambiguous.
    if matches:return next(iter(matches))[:4] if len(matches)==1 else ""
    stem=Path(name).stem
    months=set()
    for pattern,order in [(r"(?<![\d.-])((?:19|20)\d{2})[-.](0[1-9]|1[0-2])(?![\d.-])",(0,1)),(r"(?<![\d.-])(0[1-9]|1[0-2])[-.]((?:19|20)\d{2})(?![\d.-])",(1,0))]:
        for m in re.finditer(pattern,stem):
            y,month=(m.groups()[i] for i in order)
            months.add((y,month))
    if months:return next(iter(months))[0] if len(months)==1 else ""
    # Bare years are accepted only if unambiguous and not part of a malformed date.
    years=set(re.findall(r"(?<![\d.-])(?:19|20)\d{2}(?![\d.-])",stem))
    return next(iter(years)) if len(years)==1 else ""
def manifest_years(state):
    courses={str(c["id"]):c for c in state.get("courses",[])}
    result={}
    for d in state.get("docs",[]):
        c=courses.get(str(d.get("courseId")),{})
        date=c.get("completedOn","")
        year=date[:4] if valid_date(date) else str(d.get("year",""))
        if is_year(year):result[d["id"]]=year
    return result
def year_dir(root,year,create=False):
    if not is_year(year):raise ValueError("Ano inválido")
    target=root/year
    if not safe_child(target):raise ValueError("Pasta anual é link ou junção")
    if target.exists() and not target.is_dir():raise ValueError("Ano não é uma pasta")
    if create:target.mkdir(exist_ok=True)
    return target
def taught_dir(root,create=False):
    target=root/TAUGHT
    if not safe_child(target) or (target.exists() and not target.is_dir()):raise ValueError("Pasta de ministrados insegura")
    if create:target.mkdir(exist_ok=True)
    return target
def document_kind(state):
    courses={str(c["id"]):c for c in state.get("courses",[])}
    return {d["id"]:courses.get(str(d.get("courseId")),{}).get("kind") for d in state.get("docs",[])}
def plan(root,state,confirmed_only=False):
    known=manifest_years(state)
    kinds=document_kind(state)
    stored={d["id"] for d in state.get("docs",[]) if d.get("path")}
    rows=[]
    for p in eligible(root):
        h=digest(p)
        if any(d.get('id')==h for d in state.get('excludedDocs',[])):continue
        if confirmed_only and h not in stored:continue
        if kinds.get(h)=="Ministrado":
            target=taught_dir(root)/p.name;source="ministrado no manifesto"
        elif p.parent==root/TAUGHT:
            # Never move an existing taught-folder document into an annual folder based on inference.
            continue
        else:
            year=known.get(h);source="manifesto"
            if not year:
                year=filename_year(p.name);source="nome do arquivo"
            if not year:
                rows.append(dict(action="revisar",source=str(p),sha256=h,reason="Ano de conclusão não confirmado"));continue
            target=year_dir(root,year)/p.name
        if p==target:continue
        if target.exists():
            rows.append(dict(action="revisar",source=str(p),target=str(target),sha256=h,reason="Destino já existe; nenhum arquivo será sobrescrito"));continue
        rows.append(dict(action="mover",source=str(p),target=str(target),sha256=h,reason=source))
    return rows
def sync_preview(root,state):
    """Compare local hashes and manifest without modifying either side."""
    local={}
    for p in eligible(root):
        h=digest(p);local.setdefault(h,[]).append(p)
    active={d["id"]:d for d in state.get("docs",[])}
    excluded={d["id"] for d in state.get("excludedDocs",[])}
    rows=[]
    for h,paths in local.items():
        d=active.get(h)
        if h in excluded:continue
        if d and d.get("path"):continue
        rows.append(dict(action="enviar conhecido" if d else "revisar novo arquivo",source=str(paths[0]),sha256=h))
    for h,d in active.items():
        if d.get("path") and h not in local and not attendance(d.get("name","")):
            rows.append(dict(action="receber",name=d.get("name",""),sha256=h))
    return rows
def safe_move(root,row):
    source=Path(row["source"]);target=Path(row["target"]);expected=row["sha256"]
    if source.parent!=root and (source.parent.parent!=root or not (is_year(source.parent.name) or source.parent.name==TAUGHT)):raise ValueError("Origem não autorizada")
    folder=taught_dir(root) if target.parent.name==TAUGHT else year_dir(root,target.parent.name)
    if target.parent!=folder or target.name!=source.name:raise ValueError("Destino não autorizado")
    if not safe_child(source) or not safe_child(source.parent) or digest(source)!=expected:raise ValueError("Origem mudou após ensaio")
    if target.parent.name==TAUGHT:taught_dir(root,True)
    else:year_dir(root,target.parent.name,True)
    # Hard link is exclusive (never replaces a destination); both names point to the same bytes.
    # If NTFS or the source does not support hard links, stop and keep the original.
    os.link(source,target)
    if not os.path.samefile(source,target) or digest(target)!=expected:raise ValueError("Conferência falhou; original preservado")
    source.unlink()
def apply_plan(root,rows):
    report=[]
    for r in rows:
        result=dict(r)
        if r["action"]=="mover":
            try:safe_move(root,r);result["result"]="movido"
            except Exception as e:result["result"]="falha; confira origem e destino";result["error"]=str(e)
        else:result["result"]="revisão manual"
        report.append(result)
    # Log only on definitive execution; never overwrite previous report.
    stamp=dt.datetime.now().strftime("%Y%m%d-%H%M%S-%f")
    with (root/("Career-Lab-organizacao-"+stamp+".jsonl")).open("x",encoding="utf-8") as f:
        for r in report:f.write(json.dumps(r,ensure_ascii=False)+"\n")
    return report
def safe_filename(name,h,mime):
    ext={"application/pdf":".pdf","image/png":".png","image/jpeg":".jpg","image/webp":".webp"}.get(mime)
    if not ext:raise ValueError("Tipo de documento não permitido")
    # Ignore all path components and Windows special/reserved names.
    clean=str(name).replace("\\","/").split("/")[-1]
    stem=re.sub(r'[<>:"/\\|?*\x00-\x1f]',"_",Path(clean).stem).strip(" .")[:110].strip(" .")
    if not stem or re.fullmatch(r"(?i:CON|PRN|AUX|NUL|COM[1-9]|LPT[1-9])(?:\..*)?",stem):stem="Certificado-"+h[:12]
    return stem+ext
def write_download(root,year,name,mime,h,data,ministrado=False):
    if not re.fullmatch(r"[a-f0-9]{64}",h) or hashlib.sha256(data).hexdigest()!=h:raise ValueError("SHA-256 divergente")
    folder=taught_dir(root,True) if ministrado else year_dir(root,year,True)
    filename=safe_filename(name,h,mime);dest=folder/filename
    if dest.exists():
        if safe_child(dest) and dest.is_file() and digest(dest)==h:return dest,False
        dest=folder/(Path(filename).stem+"-"+h[:12]+Path(filename).suffix)
    if dest.exists():
        if safe_child(dest) and dest.is_file() and digest(dest)==h:return dest,False
        raise FileExistsError("Conflito de nome; original preservado")
    # Create exclusively. If interrupted, leave a visible failure rather than replacing any file.
    with dest.open("xb") as f:
        f.write(data);f.flush();os.fsync(f.fileno())
    if digest(dest)!=h:raise ValueError("Falha na conferência do arquivo gravado")
    return dest,True
