import unittest, json, hashlib, os, time
from pathlib import Path
from tempfile import TemporaryDirectory
from sync import suggested_minutes, sync, organize_confirmed, seal, b64, MANIFEST, ACCESS_KEY

class FakeStore:
    def __init__(self):
        self.key=os.urandom(32);self.salt=os.urandom(16)
        self.data={ACCESS_KEY:("access",json.dumps(dict(version=1,salt=b64(self.salt),key=b64(self.key))).encode())}
        cipher=seal(self.key,b'{"schema":1,"courses":[],"docs":[]}',MANIFEST)
        self.data[MANIFEST]=("initial",json.dumps(dict(version=1,salt=b64(self.salt),iv=b64(cipher[:12]),data=b64(cipher[12:]))).encode())
    def read(self,path):return self.data.get(path)
    def put(self,path,data,sha=None):
        if sha is not None:assert self.data[path][0]==sha
        self.data[path]=(hashlib.sha256(data).hexdigest(),data)
        return self.data[path][0]
class AutoTest(unittest.TestCase):
    def test_combined_duration(self):
        self.assertEqual(suggested_minutes("PMV (ch 2h30min)"),150)
    def test_remote_integrity_before_move(self):
        with TemporaryDirectory() as tmp:
            root=Path(tmp);p=root/"curso 2026-08-31.pdf";p.write_bytes(b"test")
            os.utime(p,(time.time()-60,time.time()-60))
            store=FakeStore()
            self.assertEqual(sync(root,store,None),0)
            path=next(x for x in store.data if x.startswith("vault/documents/"))
            original=store.data[path];store.data[path]=("corrupt",b"broken")
            self.assertEqual(organize_confirmed(root,store,None),1)
            self.assertTrue(p.exists())
            store.data[path]=original
            self.assertEqual(organize_confirmed(root,store,None),0)
            self.assertFalse(p.exists())
            self.assertEqual((root/"2026"/p.name).read_bytes(),b"test")
            self.assertEqual(sync(root,store,None),0)
    def test_taught_import_review(self):
        from sync import load_manifest
        with TemporaryDirectory() as tmp:
            root=Path(tmp);folder=root/"Ministrados Thassio";folder.mkdir()
            p=folder/"PMV 2026-08-31 (2h30min).pdf";p.write_bytes(b"test")
            os.utime(p,(time.time()-60,time.time()-60))
            store=FakeStore();self.assertEqual(sync(root,store,None),0)
            c=load_manifest(store,None)[3]["courses"][0]
            self.assertEqual((c["kind"],c["minutes"],c["status"]),("Ministrado",150,"Pendente de revisão"))

class RequestOnlyTest(unittest.TestCase):
    def test_only_new_button_request_triggers_work(self):
        from sync import poll_request, REQUEST, STATUS
        store=FakeStore();calls=[]
        def run():calls.append("sync");return 0
        self.assertIsNone(poll_request(store,None,run))
        self.assertEqual(calls,[])
        store.data[REQUEST]=("req-1",b"{}")
        self.assertEqual(poll_request(store,"req-1",run),"req-1")
        self.assertEqual(calls,[])
        last=poll_request(store,None,run)
        self.assertEqual(last,"req-1")
        self.assertEqual(calls,["sync"])
        self.assertEqual(json.loads(store.read(STATUS)[1])["requestSha"],"req-1")
        self.assertEqual(poll_request(store,last,run),last)
        self.assertEqual(calls,["sync"])
        store.data[REQUEST]=("req-2",b"{}")
        self.assertEqual(poll_request(store,last,run),"req-2")
        self.assertEqual(calls,["sync","sync"])
    def test_failed_request_is_not_repeated(self):
        from sync import poll_request, REQUEST, STATUS
        store=FakeStore();store.data[REQUEST]=("req",b"{}");calls=[]
        def fail():calls.append(1);raise ValueError("test")
        last=poll_request(store,None,fail)
        self.assertEqual(last,"req")
        self.assertEqual(json.loads(store.read(STATUS)[1])["failures"],1)
        self.assertEqual(poll_request(store,last,fail),last)
        self.assertEqual(calls,[1])
