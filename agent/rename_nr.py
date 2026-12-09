"""Rename local NR originals to the canonical manifest names; explicit confirmation."""
import argparse, pathlib, re, os
from sync import Store, load_manifest, verify_archived
from windows_credentials import read_token
from local_library import eligible, digest, safe_child

def main():
    parser=argparse.ArgumentParser()
    parser.add_argument("--root",type=pathlib.Path,required=True)
    args=parser.parse_args()
    root=args.root.resolve(strict=True)
    if not root.is_dir():raise ValueError("Pasta inválida")
    token=read_token()
    if not token:raise ValueError("Token salvo não encontrado")
    store=Store(token);token=None
    manifest,_,key,state=load_manifest(store,None)
    nr={c["id"]:c for c in state["courses"] if c.get("category")=="Normas Regulamentadoras (NRs)"}
    docs=[d for d in state["docs"] if d.get("courseId") in nr and d.get("path")]
    by_hash={}
    for p in eligible(root):by_hash.setdefault(digest(p),[]).append(p)
    rows=[];issues=[]
    for d in docs:
        h=d["id"];name=d["name"];sources=by_hash.get(h,[])
        if not re.match(r"^NR-\d+\b",name) or pathlib.Path(name).name!=name or re.search(r'[<>:"/\\|?*\x00-\x1f]',name):
            issues.append("Nome não padronizado ou inválido: "+name);continue
        if len(sources)!=1:
            issues.append("Original local ausente ou múltiplo: "+name);continue
        source=sources[0];dest=source.with_name(name)
        if source==dest:continue
        if dest.exists() or not safe_child(dest):
            issues.append("Destino ocupado: "+str(dest));continue
        verify_archived(store,key,d)
        rows.append((source,dest,h))
        print(source.name,"=>",dest.name)
    for issue in issues:print("PENDENTE:",issue)
    print("Renomeações:",len(rows),"| Pendências:",len(issues))
    if not rows or input("Digite RENOMEAR para aplicar: ").strip()!="RENOMEAR":return
    if store.read("vault/manifest.json")[0]!=manifest:raise ValueError("Manifesto mudou; execute novamente")
    for source,dest,h in rows:
        if not safe_child(source) or not safe_child(source.parent) or digest(source)!=h or dest.exists():raise ValueError("Origem/destino mudou; arquivo preservado")
        os.link(source,dest)
        if not os.path.samefile(source,dest) or digest(dest)!=h:raise ValueError("Verificação falhou; original preservado")
        source.unlink()
        print("Renomeado:",dest)
    print("Renomeações concluídas:",len(rows),"| Pendências:",len(issues))
if __name__=="__main__":main()
