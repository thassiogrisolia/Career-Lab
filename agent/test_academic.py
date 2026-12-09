import unittest, hashlib, os, time
from pathlib import Path
from tempfile import TemporaryDirectory
from test_auto import FakeStore
from sync import academic_sync, load_manifest, save_state, seal, event_match, Store

def write(p,data):
    p.write_bytes(data)
    os.utime(p,(time.time()-60,time.time()-60))

class AcademicSyncTest(unittest.TestCase):
    def test_school_and_event_copy(self):
        with TemporaryDirectory() as tmp:
            root=Path(tmp);folder=root/"Formação acadêmica"/"Comprovantes escolares";folder.mkdir(parents=True)
            store=FakeStore();sha,salt,key,s=load_manifest(store,None)
            original=b"%PDF-1.4 original\n%%EOF";h=hashlib.sha256(original).hexdigest();path="vault/documents/2009/"+h+".bin"
            store.put(path,seal(key,original,path))
            s["profile"]={"name":"Example User"}
            s["courses"]=[dict(id="course",title="Evento teste",completedOn="2009-03-06",kind="Individual",status="Concluído",minutes=1200,docIds=[h])]
            s["docs"]=[dict(id=h,courseId="course",name="Evento teste.pdf",path=path)]
            sha=save_state(store,sha,salt,key,s)
            school=folder/"Example_Ensino_Fundamental_2000.pdf";write(school,b"%PDF-1.4 school\n%%EOF")
            copy=root/"Example_Evento_teste_2009_frente_e_verso.pdf";write(copy,b"%PDF-1.4 alternate\n%%EOF")
            Store.guard("vault/school-documents/"+"a"*64+".bin")
            self.assertEqual(academic_sync(root,store,None,dict(manifestSha=sha)),0)
            self.assertTrue(school.exists());self.assertFalse(copy.exists())
            self.assertTrue((root/"2009"/"Cópias locais"/copy.name).exists())
            sha,_,_,s=load_manifest(store,None)
            self.assertEqual(len(s["schoolDocs"]),1);self.assertEqual(len(s["courses"]),1);self.assertEqual(len(s["docs"]),1)
            self.assertEqual(s["schoolDocs"][0]["level"],"Ensino Fundamental")
            self.assertEqual(academic_sync(root,store,None,dict(manifestSha=sha)),0)
            self.assertEqual(len(load_manifest(store,None)[3]["schoolDocs"]),1)
    def test_unmatched_event_preserved(self):
        with TemporaryDirectory() as tmp:
            root=Path(tmp);(root/"Formação acadêmica"/"Comprovantes escolares").mkdir(parents=True)
            store=FakeStore();p=root/"Unknown_2009_frente_e_verso.pdf";write(p,b"%PDF-1.4 test\n%%EOF")
            self.assertEqual(academic_sync(root,store,None,dict(manifestSha="initial")),1)
            self.assertTrue(p.exists())
            self.assertEqual(load_manifest(store,None)[3]["courses"],[])
