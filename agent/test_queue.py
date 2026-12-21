import unittest, os, time, hashlib, json
from pathlib import Path
from tempfile import TemporaryDirectory
from test_auto import FakeStore
from sync import detect_queue, approve_queue, load_manifest, save_state, queue_command, poll_queue_request, QUEUE_REQUEST, QUEUE_STATUS, MANIFEST

class QueueTest(unittest.TestCase):
    def test_detection_then_individual_approval(self):
        with TemporaryDirectory() as tmp:
            root=Path(tmp);store=FakeStore()
            a=root/"curso 2025-01-02 (30min).pdf";b=root/"outro 2025-01-02 (2h).pdf"
            for p in (a,b):
                p.write_bytes(p.name.encode());os.utime(p,(time.time()-60,time.time()-60))
            self.assertEqual(detect_queue(root,store,None),0)
            sha,salt,key,s=load_manifest(store,None)
            self.assertEqual(len(s["localQueue"]),2)
            self.assertEqual(len(s["docs"]),2)
            self.assertTrue(all(not d["path"] for d in s["docs"]))
            self.assertTrue(a.exists() and b.exists())
            self.assertFalse(any(p.startswith("vault/documents/") for p in store.data))
            h=hashlib.sha256(a.read_bytes()).hexdigest()
            with self.assertRaises(ValueError):approve_queue(root,store,None,dict(manifestSha=sha,ids=[h]))
            c=next(c for c in s["courses"] if h in c["docIds"]);c.update(status="Concluído",rhStatus="Pendente",institution="Test")
            sha=save_state(store,sha,salt,key,s)
            self.assertEqual(approve_queue(root,store,None,dict(manifestSha=sha,ids=[h])),0)
            self.assertFalse(a.exists());self.assertTrue((root/"2025"/a.name).exists());self.assertTrue(b.exists())
            _,_,_,s=load_manifest(store,None)
            self.assertEqual(len(s["localQueue"]),1);self.assertEqual(sum(bool(d["path"]) for d in s["docs"]),1);self.assertEqual(next(c for c in s["courses"] if h in c["docIds"])["rhStatus"],"Pendente")
    def test_protocol_separation(self):
        store=FakeStore();calls=[]
        store.data["vault/sync-request.json"]=("legacy",b"{}")
        self.assertIsNone(poll_queue_request(store,None,lambda x:calls.append(x)))
        self.assertEqual(calls,[])
        store.data[QUEUE_REQUEST]=("new",b'{"protocol":2,"mode":"detect"}')
        self.assertEqual(poll_queue_request(store,None,lambda x:calls.append(x) or 0),"new")
        self.assertEqual(len(calls),1)
        self.assertEqual(json.loads(store.read(QUEUE_STATUS)[1])["protocol"],2)
