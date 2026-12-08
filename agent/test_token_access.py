import unittest,json,os
try:
    from sync import load_manifest,seal,b64,key_for,MANIFEST,ACCESS_KEY
except ModuleNotFoundError:
    load_manifest=None
@unittest.skipIf(load_manifest is None,"crypto dependencies unavailable")
class TokenOnlyTest(unittest.TestCase):
    def test_same_legacy_key(self):
        salt=os.urandom(16);key=key_for("synthetic-password-1234",salt)
        cipher=seal(key,b'{"schema":1}',MANIFEST)
        env=dict(version=1,salt=b64(salt),iv=b64(cipher[:12]),data=b64(cipher[12:]))
        record=dict(version=1,salt=b64(salt),key=b64(key))
        class Store:
            def read(self,path):return "fake-sha",json.dumps(env if path==MANIFEST else record).encode()
        self.assertEqual(load_manifest(Store(),None)[3],{"schema":1})
