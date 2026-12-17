import unittest,tempfile,pathlib,hashlib,os,time
from unittest.mock import patch
import sync

class EntryArchiveTest(unittest.TestCase):
    def test_annual_known_document_preserves_pending_rh_and_course(self):
        with tempfile.TemporaryDirectory() as tmp:
            root=pathlib.Path(tmp);(root/"2026").mkdir()
            p=root/"2026"/"sample.pdf";data=b"%PDF-1.4\\nexample\\n%%EOF"
            p.write_bytes(data);os.utime(p,(time.time()-60,time.time()-60))
            h=hashlib.sha256(data).hexdigest()
            c=dict(id="course",kind="Individual",status="Pendente de revisão",rhStatus="Pendente",completedOn="2026-12-08",docIds=[h])
            d=dict(id=h,courseId="course",path="",name=p.name)
            state=dict(courses=[c],docs=[d],localQueue=[dict(id=h)])
            key=b"x"*32;salt=b"y"*16
            class Store:
                def __init__(self):self.data={sync.MANIFEST:("sha",b"")}
                def read(self,path):return self.data.get(path)
                def put(self,path,data,sha=None):
                    self.data[path]=("new",data);return "new"
            store=Store()
            with patch.object(sync,"detect_queue",return_value=0),patch.object(sync,"load_manifest",return_value=("sha",salt,key,state)),patch.object(sync,"save_state",return_value="sha") as save:
                report=sync.reconcile_entry(root,store,None,False)
            self.assertEqual(report["failures"],0)
            self.assertEqual(report["audit"]["annualArchived"],1)
            self.assertEqual(c["rhStatus"],"Pendente")
            self.assertEqual(c["status"],"Pendente de revisão")
            self.assertTrue(p.exists())
            self.assertEqual(state["localQueue"],[])
            self.assertEqual(sync.open_seal(key,store.read(d["path"])[1],d["path"]),data)
            save.assert_called_once()

if __name__=="__main__":unittest.main()
