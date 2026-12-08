import hashlib
from pathlib import Path
from tempfile import TemporaryDirectory
import unittest
from local_library import eligible,plan,apply_plan,write_download,filename_year,sync_preview

class LibraryTest(unittest.TestCase):
    def test_organization_and_ignored_folders(self):
        with TemporaryDirectory() as tmp:
            root=Path(tmp)
            old=root/"cert 2025-01-10.pdf";old.write_bytes(b"original")
            (root/"Anexos").mkdir();(root/"Anexos"/"ignore.pdf").write_bytes(b"x")
            (root/"2024").mkdir();(root/"2024"/"inside.pdf").write_bytes(b"old")
            h=hashlib.sha256(b"original").hexdigest()
            state={"courses":[{"id":"x","completedOn":"2026-01-02"}],"docs":[{"id":h,"courseId":"x","year":"2025"}]}
            rows=plan(root,state)
            self.assertEqual(len(list(eligible(root))),2)
            self.assertTrue(old.exists());self.assertFalse((root/"2026").exists())
            move=next(r for r in rows if r["action"]=="mover")
            self.assertEqual(Path(move["target"]).parent.name,"2026")
            apply_plan(root,rows)
            self.assertFalse(old.exists());self.assertEqual((root/"2026"/old.name).read_bytes(),b"original")
            self.assertTrue((root/"Anexos"/"ignore.pdf").exists())
    def test_duplicate_and_conflict(self):
        with TemporaryDirectory() as tmp:
            root=Path(tmp);h=hashlib.sha256(b"test").hexdigest()
            p,created=write_download(root,"2026","../../CON.pdf","application/pdf",h,b"test")
            self.assertTrue(created);self.assertEqual(p.parent,root/"2026")
            self.assertFalse(write_download(root,"2026","../../CON.pdf","application/pdf",h,b"test")[1])
            with self.assertRaises(ValueError):write_download(root,"2026","x.pdf","application/pdf",h,b"changed")
            self.assertEqual(filename_year("2025-01-01 a 2026-01-01.pdf"),"")
    def test_partial_dates(self):
        self.assertEqual(filename_year("curso 2025-06.png"),"2025")
        self.assertEqual(filename_year("curso 06-2025.pdf"),"2025")
        self.assertEqual(filename_year("curso 2025.pdf"),"2025")
        self.assertEqual(filename_year("curso 2025 e 2026.pdf"),"")
        self.assertEqual(filename_year("curso 2025-13.pdf"),"")
        self.assertEqual(filename_year("curso 2025-06 e 2026-01.pdf"),"")
        self.assertEqual(filename_year("trilha 2025 - 2026-04-17.pdf"),"2026")
        with TemporaryDirectory() as tmp:
            root=Path(tmp);(root/"2025").mkdir()
            (root/"2025"/"curso 2025-06.png").write_bytes(b"local")
            self.assertEqual(plan(root,{}),[])
            h=hashlib.sha256(b"local").hexdigest()
            self.assertEqual(sync_preview(root,{"docs":[{"id":h,"path":"stored"}]}),[])
            rows=sync_preview(root,{"docs":[{"id":"remote","name":"outro.pdf","path":"stored"}]})
            self.assertEqual({r["action"] for r in rows},{"revisar novo arquivo","receber"})
            self.assertEqual((root/"2025"/"curso 2025-06.png").read_bytes(),b"local")
    def test_taught_and_confirmed_only(self):
        with TemporaryDirectory() as tmp:
            root=Path(tmp);(root/"Ministrados Thassio").mkdir()
            p=root/"PMV 2026-08-31.pdf";p.write_bytes(b"taught")
            q=root/"Ministrados Thassio"/"outro 2025-01-01.pdf";q.write_bytes(b"new")
            (root/"Ministrados Thassio"/"Lista de Presença.pdf").write_bytes(b"skip")
            h=hashlib.sha256(b"taught").hexdigest()
            self.assertEqual(set(eligible(root)),{p,q})
            self.assertEqual(plan(root,{},confirmed_only=True),[])
            state={"courses":[{"id":"t","kind":"Ministrado","completedOn":"2026-08-31"}],"docs":[{"id":h,"courseId":"t","path":"stored","year":"2026"}]}
            rows=plan(root,state,confirmed_only=True)
            self.assertEqual(len(rows),1)
            self.assertEqual(Path(rows[0]["target"]).parent.name,"Ministrados Thassio")
            self.assertEqual(apply_plan(root,rows)[0]["result"],"movido")
            self.assertFalse(p.exists())
            self.assertEqual(plan(root,state,confirmed_only=True),[])
            data=b"download";dh=hashlib.sha256(data).hexdigest()
            dest,created=write_download(root,None,"ministrado.pdf","application/pdf",dh,data,ministrado=True)
            self.assertTrue(created)
            self.assertEqual(dest.parent.name,"Ministrados Thassio")
    def test_no_overwrite(self):
        with TemporaryDirectory() as tmp:
            root=Path(tmp);(root/"2026").mkdir()
            name="curso 2026-01-01.pdf";(root/name).write_bytes(b"source");(root/"2026"/name).write_bytes(b"destination")
            rows=plan(root,{})
            self.assertFalse(any(r["action"]=="mover" for r in rows))
            self.assertEqual((root/name).read_bytes(),b"source")
if __name__=="__main__":unittest.main()
