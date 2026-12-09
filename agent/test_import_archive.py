import unittest, hashlib
from import_archive import plan_archive, totals
class ArchiveTest(unittest.TestCase):
    def row(self,group="novo",name="Example training",date="2011, 2º semestre",unit="",hours=""):
        data=b"%PDF-test%%EOF";h=hashlib.sha256(data).hexdigest()
        return (dict(grupo=group,titulo=name,instituicao="Example",periodo_conclusao=date,carga_declarada=hours,unidade=unit,observacao="",emissao="",sha256=h,caminho="group/a.pdf"),data,"a.pdf")
    def state(self):return dict(courses=[],docs=[],profile={},schema=1)
    def test_partial_and_repeat(self):
        s=self.state();row=self.row();a,ops,pending,_=plan_archive(s,[row]);self.assertEqual(totals(a),(1,0,1,0,0));self.assertEqual(a["courses"][0]["completedOn"],"2011");self.assertEqual(s["courses"],[])
        b,ops,pending,_=plan_archive(a,[row]);self.assertEqual(a,b);self.assertEqual(ops[0]["action"],"já arquivado")
    def test_ha_and_missing_replacement(self):
        s=self.state();a,_,_,_=plan_archive(s,[self.row(unit="ha",hours="120")]);self.assertEqual(a["courses"][0]["minutes"],0);self.assertEqual(a["courses"][0]["declaredHours"],120)
        a,ops,pending,_=plan_archive(s,[self.row(group="sub")]);self.assertFalse(ops);self.assertEqual(len(pending),1)
    def test_school_replacement_preserves_history(self):
        s=self.state();s["schoolDocs"]=[dict(id="old",level="Ensino Médio",name="Ensino Medio.pdf"),dict(id="history",level="Ensino Médio",name="Histórico Escolar Ensino Médio.pdf")]
        a,ops,pending,_=plan_archive(s,[self.row(group="school",name="Certificado Ensino Médio",date="2003")]);self.assertFalse(pending);self.assertEqual(len(a["schoolDocs"]),2);self.assertEqual(a["archivedSchoolDocs"][0]["id"],"old");self.assertEqual(a["schoolDocs"][0]["id"],"history")
