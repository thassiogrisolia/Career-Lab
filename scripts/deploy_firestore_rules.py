"""Deploy only the default Firestore rules of the dedicated sharing project."""
import json
import os
import pathlib
import re
import sys
import urllib.request
import urllib.error

PROJECT = "career-lab-share"
BASE = "https://firebaserules.googleapis.com/v1/"
RELEASE = f"projects/{PROJECT}/releases/cloud.firestore"
PLACEHOLDER = "REPLACE_WITH_OWNER_UID"
ALLOWED_MATCHES = {
    "/databases/{database}/documents", "/profileShares/{token}",
    "/attachments/{chunk}", "/profileShareAccess/{token}", "/{document=**}",
}

def api(method, path, body=None):
    req = urllib.request.Request(
        BASE + path, method=method,
        headers={"Authorization": "Bearer " + os.environ["RULES_ACCESS_TOKEN"],
                 "Content-Type": "application/json"},
        data=None if body is None else json.dumps(body).encode())
    try:
        with urllib.request.urlopen(req, timeout=30) as response:
            return json.load(response)
    except urllib.error.HTTPError as exc:
        # The response might contain rule source / owner UID. Never print it.
        raise RuntimeError(f"Firebase Rules API: {method} returned HTTP {exc.code}") from None

def prepare(active, template):
    uncommented = re.sub(r"/\*.*?\*/|//[^\n]*", "", active, flags=re.S)
    uid_values = {m[1] for m in re.findall(
        r"""request\s*\.\s*auth\s*\.\s*uid\s*==\s*(['"])([A-Za-z0-9_-]{1,128})\1""",
        uncommented)}
    if len(uid_values) != 1 or PLACEHOLDER in uid_values:
        raise ValueError("Não foi possível identificar um único UID literal nas regras ativas; publicação bloqueada.")
    matches = set(re.findall(r"\bmatch\s+(/\S+)", uncommented))
    if not matches.issubset(ALLOWED_MATCHES) or "/profileShares/{token}" not in matches:
        raise ValueError("Regras ativas contêm escopos não reconhecidos; revisão manual necessária.")
    if template.count(PLACEHOLDER) != 1:
        raise ValueError("Marcador do proprietário inválido.")
    return template.replace(PLACEHOLDER, next(iter(uid_values)))

def main():
    release = api("GET", RELEASE)
    prior = release["rulesetName"]
    if not re.fullmatch(r"projects/(?:career-lab-share|635689947521)/rulesets/[A-Za-z0-9_-]+", prior):
        raise ValueError("Referência inesperada às regras ativas.")
    files = api("GET", prior)["source"]["files"]
    if len(files) != 1:
        raise ValueError("Mais de um arquivo de regras ativo; revisão manual necessária.")
    active = files[0]["content"]
    template = pathlib.Path("firestore.rules").read_text(encoding="utf-8")
    candidate = prepare(active, template)
    print("OIDC autenticado; UID do proprietário preservado sem exposição.")
    print("Ruleset anterior:", prior)
    if active == candidate:
        print("As regras corrigidas já estão ativas.")
        return
    new = api("POST", f"projects/{PROJECT}/rulesets",
              {"source": {"files": [{"name": "firestore.rules", "content": candidate}]}})["name"]
    print("Compilação e validação sintática/semântica aceitas pelo Firebase.")
    print("Ruleset candidato:", new)
    if os.environ.get("PUBLISH_RULES", "").lower() != "true":
        print("Validação concluída; produção inalterada.")
        return
    if api("GET", RELEASE)["rulesetName"] != prior:
        raise RuntimeError("Regras ativas mudaram durante a validação; publicação interrompida.")
    api("PATCH", RELEASE, {"release": {"name": RELEASE, "rulesetName": new},
                           "updateMask": "rulesetName"})
    if api("GET", RELEASE)["rulesetName"] != new:
        raise RuntimeError("Publicação não confirmada na leitura posterior.")
    print("PUBLICACAO CONFIRMADA: regras corrigidas ativas; versão anterior preservada.")

if __name__ == "__main__":
    try:
        main()
    except Exception as exc:
        print("Falha:", str(exc) if isinstance(exc, (ValueError, RuntimeError)) else type(exc).__name__, file=sys.stderr)
        sys.exit(1)
