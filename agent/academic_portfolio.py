"""Import a reviewed academic inventory by SHA-256. No local moves or course changes."""
import hashlib,json,re,pathlib

def graduation_plan(root, state, stable_bytes, safe_child, now):
    folder=root/"Graduacao_UNEMAT"
    if not folder.exists():return None,[]
    if not safe_child(folder) or not folder.is_dir():raise ValueError("Pasta da graduação insegura")
    metadata=folder/"academic-portfolio.json"
    if not metadata.is_file() or not safe_child(metadata):raise ValueError("Extraia academic-portfolio.json do pacote acadêmico na pasta Graduacao_UNEMAT")
    if metadata.stat().st_size>500000:raise ValueError("Inventário muito grande")
    p=json.loads(metadata.read_text(encoding="utf-8-sig"))
    if p.get("schema")!=1 or not isinstance(p.get("documents"),list) or len(p["documents"])>30 or not isinstance(p.get("skills"),list) or not isinstance(p.get("checklist"),list):raise ValueError("Inventário acadêmico inválido")
    old=state.get('academicPortfolio') or {}
    if old.get('revision') and p.get('revision','')<old['revision']:raise ValueError('Pacote anterior à revisão já arquivada')
    required=("degree","degreeEn","institution","status","statusEn","title","titleEn","date","grade","summary","summaryEn","demo","repository")
    if any(k not in p for k in required):raise ValueError("Metadados incompletos")
    known={d["id"]:d for d in state.get("schoolDocs",[])}
    existing={d["id"] for d in state.get("docs",[])+state.get("excludedDocs",[])+state.get("archivedSchoolDocs",[])}
    by_hash={}
    for sub in ("01_TCC","02_Historico","04_Atividades_Complementares","05_Conclusao_e_Diploma"):
        directory=folder/sub
        if not directory.is_dir() or not safe_child(directory):continue
        for file in sorted(directory.iterdir()):
            if file.suffix.lower()!=".pdf" or not file.is_file() or not safe_child(file) or file.stat().st_size>10*1024*1024:continue
            data=stable_bytes(file)
            if data and data.startswith(b"%PDF-"):by_hash[hashlib.sha256(data).hexdigest()]=(file,data)
    new=[];seen=set()
    for d in p["documents"]:
        h=d.get("sha256","")
        if not re.fullmatch(r"[a-f0-9]{64}",h) or h in seen or h in existing:raise ValueError("Hash inválido, duplicado ou já associado")
        seen.add(h)
        if h in known:continue
        if h not in by_hash:raise ValueError("PDF original não localizado pelo hash: "+d.get("label",""))
        file,data=by_hash[h]
        new.append((file,data,dict(id=h,name=file.name,level="Graduação",institution=p["institution"],completedOn="",notes=d["label"]+" · "+d["status"],path="vault/school-documents/"+h+".bin",size=len(data),mime="application/pdf",addedAt=now())))
    return p,new
