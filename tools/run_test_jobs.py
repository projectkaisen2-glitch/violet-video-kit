"""One isolated queue pass. No git/push, production queue, or ~/.violet-jobs-done access.
Usage: run_test_jobs.py PROJECT_COPY QUEUE_DIR STATE_DIR
Same job contract as watch_jobs.sh: relative directory followed by simple run.sh args.
Failed/interrupted jobs remain resumable. Completed names include command hash.
"""
import argparse,hashlib,json,os,re,shlex,shutil,subprocess
from pathlib import Path

def main():
    ap=argparse.ArgumentParser();ap.add_argument('project',type=Path);ap.add_argument('queue',type=Path);ap.add_argument('state',type=Path);a=ap.parse_args()
    root=a.project.resolve();queue=a.queue.resolve();state=a.state.resolve()
    if queue==root/'jobs' or state==Path.home()/'.violet-jobs-done' or queue==state:
        ap.error('Explicit separate test queue/state required')
    state.mkdir(parents=True,exist_ok=True);done=state/'done.json'
    complete=json.loads(done.read_text()) if done.exists() else {};failed=False
    commands={}
    for job in sorted(queue.glob('*.job')):
        lines=job.read_text().splitlines()
        if len(lines)!=1 or not re.fullmatch(r'[A-Za-z0-9_/]+(?: [A-Za-z0-9_. -]+)?',lines[0]):raise ValueError('Bad job '+str(job))
        args=shlex.split(lines[0]);target=(root/args[0]).resolve()
        if not target.is_relative_to(root) or not (target/'run.sh').is_file():raise ValueError('Bad job path')
        commands.setdefault(lines[0],[]).append((job,args,target))
    for command,group in commands.items():
        key=hashlib.sha256(command.encode()).hexdigest();names=[x[0].stem for x in group]
        if all(complete.get(n)==key for n in names):continue
        job,args,target=group[0];result=state/'result'/job.stem;result.mkdir(parents=True,exist_ok=True)
        log=result/(job.stem+'.log')
        with log.open('w') as f:
            run=subprocess.run(['bash',str(target/'run.sh'),*args[1:]],cwd=root,stdout=f,stderr=subprocess.STDOUT)
            f.write('\n'+('OK' if run.returncode==0 else 'FAIL')+'\n')
        for p in (target/'out').glob('*.jpg'):shutil.copyfile(p,result/p.name)
        (result/'status.json').write_text(json.dumps({'status':'OK' if run.returncode==0 else 'FAIL','command':command,'exit_code':run.returncode,'duplicates':names}))
        if run.returncode==0:
            complete.update({n:key for n in names});temp=done.with_suffix('.part');temp.write_text(json.dumps(complete));temp.replace(done)
        else:failed=True
        print(job.stem,'OK' if run.returncode==0 else 'FAIL')
    if failed:raise SystemExit(1)
if __name__=='__main__':main()
