"""Optional per-user Windows DPAPI protection for the PAT. No plaintext token file."""
import ctypes
from ctypes import wintypes
import os
from pathlib import Path
import tempfile

def supported():return os.name=="nt" and bool(os.environ.get("LOCALAPPDATA"))
def credential_path():
    if not supported():raise RuntimeError("Credencial local disponível somente no Windows.")
    return Path(os.environ["LOCALAPPDATA"])/"CareerLab"/"token.dpapi"

class Blob(ctypes.Structure):
    _fields_=[("cbData",wintypes.DWORD),("pbData",ctypes.POINTER(ctypes.c_ubyte))]

def transform(data,protect):
    if not supported():raise RuntimeError("DPAPI indisponível")
    buf=(ctypes.c_ubyte*len(data)).from_buffer_copy(data)
    source=Blob(len(data),ctypes.cast(buf,ctypes.POINTER(ctypes.c_ubyte)))
    out=Blob()
    crypt=ctypes.WinDLL("crypt32",use_last_error=True)
    kernel=ctypes.WinDLL("kernel32",use_last_error=True)
    fn=crypt.CryptProtectData if protect else crypt.CryptUnprotectData
    fn.argtypes=[ctypes.POINTER(Blob),wintypes.LPCWSTR if protect else ctypes.c_void_p,ctypes.c_void_p,ctypes.c_void_p,ctypes.c_void_p,wintypes.DWORD,ctypes.POINTER(Blob)]
    fn.restype=wintypes.BOOL
    kernel.LocalFree.argtypes=[ctypes.c_void_p];kernel.LocalFree.restype=ctypes.c_void_p
    try:
        if not fn(ctypes.byref(source),"Career Lab" if protect else None,None,None,None,1,ctypes.byref(out)):
            raise ctypes.WinError(ctypes.get_last_error())
        return ctypes.string_at(out.pbData,out.cbData)
    finally:
        ctypes.memset(buf,0,len(data))
        if out.pbData:
            ctypes.memset(out.pbData,0,out.cbData)
            kernel.LocalFree(out.pbData)

def read_token():
    if not supported():return None
    p=credential_path()
    if not p.exists():return None
    return transform(p.read_bytes(),False).decode("utf-8")

def save_token(token):
    p=credential_path();p.parent.mkdir(parents=True,exist_ok=True)
    encrypted=transform(token.encode("utf-8"),True)
    tmp=None
    try:
        with tempfile.NamedTemporaryFile(dir=p.parent,delete=False) as f:
            tmp=Path(f.name);f.write(encrypted)
        os.replace(tmp,p)
    finally:
        if tmp:tmp.unlink(missing_ok=True)

def forget_token():
    if supported():credential_path().unlink(missing_ok=True)
