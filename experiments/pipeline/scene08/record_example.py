"""Record a real failing unittest, code replacement and passing unittest locally.
New workspace only; the saved scene will hold the failure snapshot until a rerun.
"""
import argparse,json,os,shutil,subprocess,sys
from pathlib import Path
ROOT=Path(__file__).resolve().parents[3]
def main():
 ap=argparse.ArgumentParser();ap.add_argument('workspace',type=Path);a=ap.parse_args();out=a.workspace.resolve();out.mkdir(parents=True,exist_ok=False)
 before=ROOT/'experiments/pipeline/example/before.py';after=before.with_name('after.py')
 shutil.copyfile(before,out/'average.py');shutil.copyfile(before.with_name('unittest_example.py'),out/'test_average.py')
 # The trace uses this neutral example path; the owner's username never appears in the scene.
 script=out/'session.sh'
 script.write_text('''set -eu
cd "$(dirname "$0")"
printf '$ python -m unittest -v\\n'
set +e
PYTHON_COLORS=1 python -m unittest -v > before.log 2>&1
status=$?
set -e
[ "$status" -eq 1 ]
cat before.log
printf '\\n$ '
sleep 1
cp after.py average.py
printf 'python -m unittest -v\\n'
PYTHON_COLORS=1 python -m unittest -v > after.log 2>&1
cat after.log
printf '\\n$ '
''')
 shutil.copyfile(after,out/'after.py')
 env={**os.environ,'ASCIINEMA_CONFIG_HOME':str(out/'config'),'TERM':'xterm-256color'}
 subprocess.run([str(ROOT/'.venv-violet/bin/asciinema'),'rec','--quiet','--cols','84','--rows','24','--command',f'bash {script}',str(out/'session.cast')],env=env,check=True)
 subprocess.run([sys.executable,str(ROOT/'tools/cast_prepare.py'),str(out/'session.cast'),str(out/'terminal.json')],check=True)
 # Actual computed values used by the small inline inspector.
 result=subprocess.check_output([sys.executable,'-c','import json; values=[]; print(json.dumps({"values": values, "sum(values)": sum(values), "len(values)":len(values)}))'],text=True)
 (out/'values.json').write_text(result)
if __name__=='__main__':main()
