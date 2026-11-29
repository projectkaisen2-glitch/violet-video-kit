"""Cold frame-cache comparison, serial forward/reverse order, equal PNG/subframe/codec.
No production queue access. Every output goes into a disposable project copy.
"""
import argparse,hashlib,json,os,signal,statistics,subprocess,sys,time
from pathlib import Path
import cv2
ROOT=Path(__file__).resolve().parents[3];sys.path.insert(0,str(ROOT/'tools'))
from measure_run import tree_rss

def meminfo():
 d={}
 for line in Path('/proc/meminfo').read_text().splitlines():
  k,rest=line.split(':',1)
  if k in ('MemAvailable','SwapFree','SwapTotal'):d[k]=int(rest.split()[0])*1024
 return d

def pids(root):
 result=[];todo=[root]
 while todo:
  pid=todo.pop()
  if pid in result:continue
  result.append(pid)
  try:todo+=list(map(int,Path(f'/proc/{pid}/task/{pid}/children').read_text().split()))
  except (OSError,ValueError):pass
 return result

def pss(root):
 total=0
 for pid in pids(root):
  try:
   for line in Path(f'/proc/{pid}/smaps_rollup').read_text().splitlines():
    if line.startswith('Pss:'):total+=int(line.split()[1])*1024
  except OSError:pass
 return total

def frames(cache):
 result={}
 for p in sorted(Path(cache).glob('f*.png')):
  frame=cv2.imread(str(p));result[p.name]=hashlib.sha256(frame.tobytes()).hexdigest()
 return result

def main():
 ap=argparse.ArgumentParser();ap.add_argument('project',type=Path);ap.add_argument('evidence',type=Path);a=ap.parse_args()
 project=a.project.resolve();out=project/'out/benchmark';out.mkdir(parents=True,exist_ok=False)
 evidence=a.evidence.resolve();evidence.mkdir(parents=True,exist_ok=True)
 source=project/'scene/scene.html';runs=[];reference=None;reference_video=None
 for repeat,order in [(1,[2,4,6,10]),(2,[10,6,4,2])]:
  for workers in order:
   run=out/f'w{workers}-r{repeat}';run.mkdir();video=run/'clip.mp4';log=run/'render.log'
   cmd=[sys.executable,str(project/'tools/render_frames.py'),str(source),'4.3','6.6',str(video),'--frames','png','--full','--keep-frames','--workers',str(workers)]
   before=meminfo();peak_rss=peak_pss=peak_processes=0;min_available=before['MemAvailable'];max_swap=before['SwapTotal']-before['SwapFree'];start=time.monotonic();next_pss=0
   with log.open('w') as output:
    process=subprocess.Popen(cmd,env={**os.environ,'VQ':'&tech=improved'},stdout=output,stderr=subprocess.STDOUT,start_new_session=True)
    while process.poll() is None:
     now=time.monotonic();peak_rss=max(peak_rss,tree_rss(process.pid));peak_processes=max(peak_processes,len(pids(process.pid)))
     m=meminfo();min_available=min(min_available,m['MemAvailable']);max_swap=max(max_swap,m['SwapTotal']-m['SwapFree'])
     if now>=next_pss:peak_pss=max(peak_pss,pss(process.pid));next_pss=now+.5
     if now-start>300:
      os.killpg(process.pid,signal.SIGTERM);process.wait();raise RuntimeError('Benchmark timeout; see '+str(log))
     time.sleep(.05)
   elapsed=time.monotonic()-start
   result={'workers':workers,'repeat':repeat,'seconds':elapsed,'peak_tree_rss_bytes':peak_rss,'peak_tree_pss_bytes':peak_pss,'peak_processes':peak_processes,'min_system_available_bytes':min_available,'max_system_swap_used_bytes':max_swap,'exit_code':process.returncode,'log':str(log)}
   if process.returncode:raise RuntimeError('Renderer failed: '+str(result))
   report=json.loads(video.with_suffix('.render.json').read_text());pixels=frames(report['cache'])
   if reference is None:reference=pixels;reference_video=hashlib.sha256(video.read_bytes()).hexdigest()
   changed=[name for name,value in pixels.items() if reference.get(name)!=value]
   result.update({'cached_frame_count':len(pixels),'different_frames':changed,'pixel_identity':pixels==reference,'mp4_sha256':hashlib.sha256(video.read_bytes()).hexdigest(),'mp4_identity':hashlib.sha256(video.read_bytes()).hexdigest()==reference_video,'render':report})
   if changed:raise RuntimeError('Worker-dependent pixel state: '+str(changed[:5]))
   (run/'metrics.json').write_text(json.dumps(result,indent=2));runs.append(result)
   (evidence/'workers-runs.json').write_text(json.dumps(runs,indent=2));print(json.dumps({k:result[k] for k in ('workers','repeat','seconds','peak_tree_rss_bytes','peak_tree_pss_bytes','pixel_identity','mp4_identity')}),flush=True)
 summary=[]
 for workers in (2,4,6,10):
  rows=[r for r in runs if r['workers']==workers]
  summary.append({'workers':workers,'median_seconds':statistics.median(r['seconds'] for r in rows),'range_seconds':[min(r['seconds'] for r in rows),max(r['seconds'] for r in rows)],'peak_rss_bytes':max(r['peak_tree_rss_bytes'] for r in rows),'peak_pss_bytes':max(r['peak_tree_pss_bytes'] for r in rows),'min_available_bytes':min(r['min_system_available_bytes'] for r in rows),'max_swap_used_bytes':max(r['max_system_swap_used_bytes'] for r in rows),'stable':all(r['pixel_identity'] and r['mp4_identity'] and r['exit_code']==0 for r in rows)})
 winner=min((r for r in summary if r['stable']),key=lambda r:r['median_seconds'])
 result={'span':[4.3,6.6],'format':'h','intermediate':'png','full_subframes':5,'runs':2,'summary':summary,'fastest_measured_workers':winner['workers'],'method':'serial orders 2,4,6,10 then 10,6,4,2; 50ms RSS, 500ms PSS; system memory/swap monitored; per-output cold frame cache; PNG pixels and MP4 SHA compared'}
 (evidence/'workers-summary.json').write_text(json.dumps(result,indent=2));print(json.dumps(result,indent=2))
if __name__=='__main__':main()
