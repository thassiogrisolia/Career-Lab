from tempfile import TemporaryDirectory
from pathlib import Path
import unittest
from local_library import attendance,eligible
class AttendanceTest(unittest.TestCase):
    def test_skip_attendance(self):
        self.assertTrue(attendance('Lista de Presença.pdf'))
        with TemporaryDirectory() as tmp:
            root=Path(tmp)
            (root/'Lista de Presença.pdf').write_bytes(b'x')
            (root/'curso.pdf').write_bytes(b'y')
            self.assertEqual([p.name for p in eligible(root)],['curso.pdf'])
