"""End-to-end failure/restart and cache tests in a disposable project copy."""
import asyncio,json,os,shutil,signal,subprocess,sys,tempfile,time,unittest
from pathlib import Path
ROOT=Path(__file__).resolve().parents[2]
class Reliability(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.temp=tempfile.TemporaryDirectory(prefix='violet-reliability-');cls.root=Path(cls.temp.name)
        for name in ('tools','fontpack'):
            shutil.copytree(ROOT/name,cls.root/name,ignore=shutil.ignore_patterns('__pycache__','cache'))
        shutil.copytree(ROOT/'experiments/pipeline/out/diagnostic',cls.root/'fixture')
        for name in ('package-lock.json','requirements-render.lock'):
            shutil.copyfile(ROOT/name,cls.root/name)
        cls.out=cls.root/'out';cls.out.mkdir()
        cls.cmd=[sys.executable,str(cls.root/'tools/render_frames.py'),str(cls.root/'fixture/fixture.html'),'0','0.2']
    @classmethod
    def tearDownClass(cls):cls.temp.cleanup()
    def command(self,name,*args,env=None):
        return subprocess.run([*self.cmd,str(self.out/name),'--full','--keep-frames',*args],env=env,capture_output=True,text=True)
    def test_01_interrupt_resume_corrupt_cache(self):
        target=self.out/'resume.mp4'
        p=subprocess.Popen([*self.cmd,str(target),'--full','--keep-frames'],stdout=subprocess.PIPE,stderr=subprocess.PIPE,start_new_session=True)
        deadline=time.monotonic()+20;frames=[]
        while time.monotonic()<deadline and p.poll() is None:
            frames=list(self.out.glob('.motion-cache/*/f*.jpg'))
            if frames:break
            time.sleep(.02)
        self.assertTrue(frames,'Need at least one cached frame before interruption')
        os.killpg(p.pid,signal.SIGTERM);p.communicate(timeout=10)
        self.assertFalse(target.exists())
        kept=frames[0];stamp=kept.stat().st_mtime_ns
        r=self.command('resume.mp4');self.assertEqual(r.returncode,0,r.stderr)
        self.assertEqual(kept.stat().st_mtime_ns,stamp,'Resume must reuse valid frame')
        report=json.loads(target.with_suffix('.render.json').read_text())
        # Remove only this test's published output to test repairing a damaged cached frame.
        target.unlink();target.with_suffix('.render.json').unlink();kept.write_bytes(b'broken')
        r=self.command('resume.mp4');self.assertEqual(r.returncode,0,r.stderr)
        self.assertGreater(kept.stat().st_size,1000)
        r=self.command('resume.mp4');self.assertEqual(r.returncode,0,r.stderr);self.assertIn('CACHED',r.stdout)
    def test_02_failed_encode_not_published(self):
        wrappers=self.root/'wrappers';wrappers.mkdir();real=shutil.which('ffmpeg')
        fake=wrappers/'ffmpeg';fake.write_text(f'#!/bin/sh\nif [ "$1" = "-version" ]; then exec {real} "$@"; fi\nexit 42\n');fake.chmod(0o755)
        env={**os.environ,'PATH':str(wrappers)+os.pathsep+os.environ['PATH']}
        r=self.command('failed.mp4',env=env)
        self.assertNotEqual(r.returncode,0);self.assertFalse((self.out/'failed.mp4').exists());self.assertFalse((self.out/'failed.render.json').exists())
        self.assertTrue(list(self.out.glob('.motion-cache/*/f*.jpg')))
    def test_03_unknown_output_preserved(self):
        p=self.out/'unknown.mp4';p.write_bytes(b'original bytes')
        r=self.command('unknown.mp4');self.assertNotEqual(r.returncode,0);self.assertEqual(p.read_bytes(),b'original bytes')
    def test_04_source_resource_options_invalidate(self):
        def key(*extra):
            r=self.command('key.mp4','--print-key',*extra);self.assertEqual(r.returncode,0,r.stderr);return r.stdout.strip()
        old=key();self.assertNotEqual(old,key('--frames','png'))
        resource=self.root/'fixture/local.svg';resource.write_text('<svg/>')
        changed=key();self.assertNotEqual(old,changed)
        resource.write_text('<svg><path/></svg>');self.assertNotEqual(changed,key())
        resource.unlink();self.assertEqual(old,key())
    def test_05_queue_isolated_success_fail_duplicates(self):
        project=self.root/'queue-project';project.mkdir();scene=project/'smoke';scene.mkdir();(scene/'out').mkdir()
        script=scene/'run.sh';script.write_text('#!/bin/sh\necho run >> count\nexit 0\n')
        queue=self.root/'test-queue';queue.mkdir();state=self.root/'queue-state'
        for name in ('a','b'):(queue/(name+'.job')).write_text('smoke test\n')
        cmd=[sys.executable,str(ROOT/'tools/run_test_jobs.py'),str(project),str(queue),str(state)]
        r=subprocess.run(cmd,capture_output=True,text=True);self.assertEqual(r.returncode,0,r.stderr)
        self.assertEqual((project/'count').read_text(),'run\n')
        subprocess.run(cmd,check=True,capture_output=True);self.assertEqual((project/'count').read_text(),'run\n')
        script.write_text('#!/bin/sh\nexit 1\n');(queue/'c.job').write_text('smoke fail\n')
        r=subprocess.run(cmd,capture_output=True,text=True);self.assertEqual(r.returncode,1)
        self.assertNotIn('c',json.loads((state/'done.json').read_text()))
        self.assertTrue((state/'result/c/c.log').exists())
if __name__=='__main__':unittest.main(verbosity=2)
