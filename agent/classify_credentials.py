"""Conservative, local-only evidence review of legacy credential metadata."""
import argparse, copy, json, os, pathlib, re, unicodedata, uuid
from local_library import eligible, digest

def normalize(text):
    return re.sub(r"\s+", " ", "".join(v for v in unicodedata.normalize("NFD", text.lower()) if not unicodedata.combining(v))).strip()

def detect(text):
    n=normalize(text)
    # Do not infer delivery language from the certificate's printed language.
    languages=set()
    for m in re.finditer(r"(?:idioma (?:do curso|de instrucao)|course language|language of instruction|\bidioma)\s*[:\-]\s*(portugues(?:\s*\(brasil\))?|pt-br|portuguese|ingles|english|en-us|en-gb)\b",n):
        languages.add("pt-BR" if m.group(1).startswith(("portug","pt-br")) else "en")
    language=next(iter(languages)) if len(languages)==1 else None
    # Explicit award statements; ordinary course subjects are not awards.
    kinds=set()
    completion=re.search(r"\b(?:certificado de conclusao|certificate of completion|certificado de aproveitamento)\b",n)
    explicit=re.search(r"\b(?:certifica(?:mos)? que|certificamos|certifies that|this is to certify)\b.{0,300}\b(?:concluiu|completou|completed)\b.{0,180}\b(?:curso|treinamento|course|training)\b",n)
    participation=re.search(r"\b(?:certificado de participacao|certificate of participation|certificate of attendance)\b",n) or re.search(r"\b(?:certifica(?:mos)? que|certificamos|certifies that|this is to certify)\b.{0,300}\b(?:participou|participated|attended)\b.{0,160}\b(?:evento|congresso|seminario|oficina|workshop|encontro|curso|treinamento|conference|event|course|training)\b",n)
    if completion or explicit:kinds.add("certificate")
    declaration=re.search(r"\b(?:declaracao de participacao|statement of participation)\b",n)
    if declaration:kinds.add("declaration")
    elif participation and (not (completion or explicit) or re.search(r"\b(?:certificado de participacao|certificate of participation|certificate of attendance)\b",n)):kinds.add("participation")
    if re.search(r"\b(?:conquistou|recebeu|obteve|outorgado|conferido|earned|awarded|has achieved|has been awarded)\b",n):
        for pattern,kind in [(r"\b(?:selo digital|digital badge)\b","badge"),(r"\b(?:certificacao profissional|professional certification)\b","certification"),(r"\b(?:credencial de habilidades aplicadas|applied skills credential)\b","applied-skills"),(r"\b(?:trofeu de aprendizagem|learning trophy)\b","trophy")]:
            if re.search(pattern,n):kinds.add(kind)
    if re.search(r"\b(?:lista de presenca|attendance list|historico escolar|academic transcript|diploma)\b",n) and "participation" not in kinds:kinds.clear()
    result={"kind":next(iter(kinds)) if len(kinds)==1 else None,"language":language}
    if len(kinds)>1:result["conflict"]=True
    return result

def extract(path):
    from pypdf import PdfReader
    r=PdfReader(path)
    return "\n".join(page.extract_text() or "" for page in r.pages)

def plan(s, index, reader=extract):
    proposals=[];pending=[]
    for course in s.get("courses",[]):
        if course.get("status") not in ("Concluído","Pendente de revisão") or course.get("kind")=="Ministrado":continue
        old=course.get("credential") or {}
        if old.get("kind") and old.get("language"):continue
        ds=[d for d in s.get("docs",[]) if d.get("path") and (d.get("courseId")==course["id"] or d.get("id") in course.get("docIds",[]))]
        sources=[];kinds=set();languages=set();conflict=False
        for d in ds:
            path=index.get(d["id"])
            if not path or path.suffix.lower()!=".pdf":continue
            try:
                if digest(path)!=d["id"]:continue
                evidence=detect(reader(path))
            except Exception:continue
            if evidence.get("conflict"):conflict=True
            if evidence["kind"]:kinds.add(evidence["kind"])
            if evidence["language"]:languages.add(evidence["language"])
            if evidence["kind"] or evidence["language"]:sources.append(d["name"])
        patch={}
        if not old.get("kind") and len(kinds)==1 and not conflict and (s.get("credentialReviews",{}).get(course["id"],{}).get("outcome")!="held"):patch["kind"]=next(iter(kinds))
        if (old.get("kind") or patch.get("kind")) and not old.get("language") and len(languages)==1 and not conflict and len(kinds)<=1 and (not old.get("kind") or not kinds or old["kind"] in kinds):patch["language"]=next(iter(languages))
        row={"id":course["id"],"title":course["title"],"sources":sources,"before":old,"patch":patch}
        if patch:proposals.append(row)
        if not (old.get("kind") or patch.get("kind")) or not (old.get("language") or patch.get("language")):
            pending.append({"title":course["title"],"tipo_pendente":not (old.get("kind") or patch.get("kind")),"idioma_pendente":not (old.get("language") or patch.get("language"))})
    return proposals,pending

def main():
    from sync import Store,load_manifest,save_state,MANIFEST
    from windows_credentials import read_token
    from import_archive import totals
    p=argparse.ArgumentParser();p.add_argument("--root",required=True,type=pathlib.Path);args=p.parse_args()
    store=Store(read_token());sha,salt,key,s=load_manifest(store,None)
    index={digest(path):path for path in eligible(args.root) if path.suffix.lower()==".pdf"}
    proposals,pending=plan(s,index)
    target=pathlib.Path(os.environ["LOCALAPPDATA"])/"CareerLab"/"archive-backups"/("credenciais-"+uuid.uuid4().hex)
    target.mkdir(parents=True)
    report=target/"revisao-credenciais.json"
    report.write_text(json.dumps({"propostas":proposals,"pendencias":pending},ensure_ascii=False,indent=2),encoding="utf-8")
    print("PROPOSTAS:",len(proposals),"| Tipos:",sum("kind" in x["patch"] for x in proposals),"| Idiomas confirmados:",sum("language" in x["patch"] for x in proposals),"| Pendências:",len(pending))
    for x in proposals: print(x["title"],"|",x["patch"])
    print("Plano completo para revisar:",report)
    if not proposals or input("Confira o relatório. Digite APLICAR para gravar apenas as propostas: ")!="APLICAR":return
    before=totals(s);byid={x["id"]:x for x in proposals}
    for course in s["courses"]:
        if course["id"] in byid:
            row=byid[course["id"]];course["credential"]={**(course.get("credential") or {}),**row["patch"]}
    if totals(s)!=before:raise ValueError("Totais alterados; cancelado.")
    raw=store.read(MANIFEST)
    if raw[0]!=sha:raise ValueError("Cofre alterado; cancelado.")
    (target/"manifest-before.json").write_bytes(raw[1])
    save_state(store,sha,salt,key,s)
    _,_,_,confirmed=load_manifest(store,None)
    if totals(confirmed)!=before:raise ValueError("Totais divergentes.")
    for course in confirmed["courses"]:
        if course["id"] in byid and any((course.get("credential") or {}).get(k)!=v for k,v in byid[course["id"]]["patch"].items()):raise ValueError("Conferência divergente.")
    print("CREDENCIAIS ATUALIZADAS:",len(proposals),"| Pendências:",len(pending),"| Totais:",totals(confirmed))
if __name__=="__main__":main()
