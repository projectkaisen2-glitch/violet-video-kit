"""Build both editorial entry points in a temporary copy with/without optional runtime."""
import json,os,shutil,subprocess,sys,tempfile,unittest,wave
from pathlib import Path
ROOT=Path(__file__).resolve().parents[2]
class Build(unittest.TestCase):
    def test_editorial_builds(self):
        with tempfile.TemporaryDirectory(prefix='violet-build-') as td:
            dst=Path(td);shutil.copytree(ROOT/'tools',dst/'tools',ignore=shutil.ignore_patterns('__pycache__'))
            shutil.copytree(ROOT/'motion',dst/'motion');(dst/'node_modules').symlink_to(ROOT/'node_modules',target_is_directory=True)
            # Silent WAV container only for build-duration metadata, never rendered/used as sound.
            wav=dst/'fixture.wav';words=dst/'fixture.json'
            with wave.open(str(wav),'w') as f:
                f.setparams((1,2,24000,0,'NONE','not compressed'));f.writeframes(b'\x00\x00'*24000)
            words.write_text(json.dumps([{'word':'test','start':0,'end':.5}]))
            for ep in ('ep04','ep05'):
                ed=dst/ep/'ed';shutil.copytree(ROOT/ep/'ed',ed,ignore=shutil.ignore_patterns('out','__pycache__','*.jpg'))
                voice=dst/ep/'voice_in';voice.mkdir()
                for key in ('01','l1','t2'):
                    shutil.copyfile(wav,voice/(key+'.wav'));shutil.copyfile(words,voice/(key+'.json'))
                script=ed/'build.py'
                for enabled in ('0','1'):
                    r=subprocess.run([sys.executable,str(script),'01'],env={**os.environ,'VIOLET_MOTION':enabled},capture_output=True,text=True)
                    self.assertEqual(r.returncode,0,r.stderr)
                    html=(ed/'out/b01.html').read_text()
                    self.assertEqual('global.VioletMotion =' in html,enabled=='1')
                    self.assertIn('window.VIOLET_RESOURCES',html)
                    self.assertIn('window.R=R',html)
if __name__=='__main__':unittest.main(verbosity=2)
