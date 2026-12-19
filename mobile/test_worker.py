import unittest
from pathlib import Path
from tempfile import TemporaryDirectory
from unittest.mock import Mock
from worker import execute,Grant

class Contract(unittest.TestCase):
    def setUp(self):
        temp=TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        root=Path(temp.name)
        self.folder=root/'sequence'
        self.folder.mkdir()
        for path in [root/'demo.py',root/'weights.pt',self.folder/'1.jpg',self.folder/'2.jpg']:
            path.touch()
        self.registry={'seq':Grant('a','north',self.folder,True,True)}
        self.runtime=dict(root=root,model=root/'weights.pt',cuda=True,licenses=True,offline=True,isolated=True)
        self.runner=Mock()
        self.runner.return_value.poll.return_value=None

    def job(self,scope=('a','north')):
        return execute(scope,'seq',self.registry,self.runtime,self.runner)

    def test_contract(self):
        self.assertFalse(self.job()['metric'])
        args=self.runner.call_args.args[0]
        self.assertEqual(args[1:],['demo.py','--model_path',str(self.runtime['model']),
                                    '--image_folder',str(self.folder)])
        self.runner.return_value.poll.return_value=1
        self.assertEqual(self.job()['status'],'error')

    def test_permission(self):
        for scope in [('b','north'),('a','south')]:
            with self.assertRaises(PermissionError):
                self.job(scope)
        self.registry['seq']=Grant('a','north',self.folder,False,True)
        with self.assertRaises(PermissionError):
            self.job()
        self.runner.assert_not_called()

    def test_runtime(self):
        self.runtime['cuda']=False
        with self.assertRaises(RuntimeError):
            self.job()
        self.runtime['cuda']=True
        (self.folder/'1.jpg').unlink()
        with self.assertRaises(ValueError):
            self.job()
        self.runner.assert_not_called()
