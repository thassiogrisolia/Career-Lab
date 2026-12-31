import unittest, tempfile, pathlib
from classify_credentials import detect,plan
from local_library import digest

class CredentialClassificationTests(unittest.TestCase):
    def test_completion_and_language(self):
        self.assertEqual(detect("Certificado de Conclusão de Treinamento. Idioma do curso: Português"),{"kind":"certificate","language":"pt-BR"})
        self.assertEqual(detect("Academia certifica que Maria concluiu o curso"),{"kind":"certificate","language":None})
        self.assertEqual(detect("Certificate of completion. Course language: English"),{"kind":"certificate","language":"en"})
    def test_no_unsubstantiated_assertions(self):
        self.assertEqual(detect("Certificado de participação")["kind"],"participation")
        self.assertTrue(detect("Certificado de conclusão. Certificado de participação")["conflict"])
        for value in ["Course about professional certification", "Selo digital"]:
            self.assertIsNone(detect(value)["kind"])
        self.assertIsNone(detect("Certificado de conclusão. Conteúdo em inglês")["language"])
        self.assertIsNone(detect("Idioma: Português; curso. Idioma: Inglês")["language"])
    def test_preserves_existing_and_uses_matching_hash(self):
        with tempfile.TemporaryDirectory() as tmp:
            p=pathlib.Path(tmp)/"cert.pdf";p.write_bytes(b"test")
            h=digest(p)
            s={"courses":[{"id":"a","title":"A","status":"Concluído","kind":"Individual","credential":{"kind":"badge","shareProof":True}},{"id":"b","title":"B","status":"Concluído","kind":"Individual"}],"docs":[{"courseId":"a","id":h,"name":"cert.pdf","path":"private"},{"courseId":"b","id":"wrong","name":"other.pdf","path":"private"}]}
            proposals,pending=plan(s,{h:p,"wrong":p},lambda x:"Conquistou selo digital. Idioma: Português")
            self.assertEqual(proposals[0]["patch"],{"language":"pt-BR"})
            self.assertEqual(len(proposals),1)
            self.assertEqual(s["courses"][0]["credential"],{"kind":"badge","shareProof":True})
            self.assertEqual(pending[0]["title"],"B")

if __name__=="__main__":unittest.main()
