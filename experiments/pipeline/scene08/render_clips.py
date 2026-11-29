"""Render only the accepted first 8.4 seconds: legacy/improved × h/v, PNG.
The full 15–20 second continuation is deliberately not implemented here.
"""
import argparse,json,os,shutil,subprocess,sys,time
from pathlib import Path
ROOT=Path(__file__).resolve().parents[3];H=Path(__file__).resolve().parent

def main():
 ap=argparse.ArgumentParser();ap.add_argument('project',type=Path);ap.add_argument('--workers',type=int,required=True);ap.add_argument('--review-dir',default='review-v1');a=ap.parse_args()
 project=a.project.resolve();out=project/'out/clips';out.mkdir(parents=True,exist_ok=True)
 final=H/'out'/a.review_dir;final.mkdir(parents=True,exist_ok=True);results=[]
 for fmt in ('h','v'):
  for tech in ('legacy','improved'):
   name=f'{tech}_{fmt}';raw=out/(name+'.mp4');metrics=out/(name+'-metrics.json');log=out/(name+'.log');env={**os.environ,'VQ':'&tech='+tech}
   render_command=[sys.executable,str(project/'tools/render_frames.py'),str(project/'scene/scene.html'),'0','8.4',str(raw),'--fmt',fmt,'--frames','png','--full','--workers',str(a.workers)]
   if metrics.exists() and not raw.exists():
    attempt=1
    while metrics.with_name(name+f'-metrics-retry{attempt}.json').exists():attempt+=1
    metrics=metrics.with_name(name+f'-metrics-retry{attempt}.json')
   command=render_command if raw.exists() else [sys.executable,str(project/'tools/measure_run.py'),str(metrics),*render_command]
   start=time.monotonic()
   with log.open('w') as output:subprocess.run(command,env=env,check=True,stdout=output,stderr=subprocess.STDOUT)
   video=final/(name+'.mp4')
   subprocess.run([sys.executable,str(ROOT/'tools/mux_voice.py'),str(raw),str(video),'--voice',str(H/'work/voice-norm-01/01.wav'),'--start','.6','--voice',str(H/'work/voice-norm-02/02.wav'),'--start','4.6'],check=True)
   check=final/(name+'-checks')
   if not (check/'checks.json').exists():
    if check.exists():check=final/(name+'-checks-resumed')
    subprocess.run([sys.executable,str(ROOT/'tools/verify_video.py'),str(video),str(check),'--fmt',fmt,'--duration','8.4'],check=True)
   fonts=ROOT/'fontpack/fonts/DejaVuSansMono.ttf';size='480:270' if fmt=='h' else '270:480'
   # Dense time-labelled sheets and decoded first/end/phone frames for actual encoded video.
   filt=f"fps=4,scale={size},drawtext=fontfile={fonts}:text='%{{pts\\:hms}}':fontsize=18:fontcolor=white:x=8:y=5:box=1:boxcolor=black@0.6,tile=6x6"
   if not (final/(name+'-sheet.png')).exists():
    subprocess.run(['ffmpeg','-nostdin','-n','-loglevel','error','-i',str(video),'-vf',filt,'-frames:v','1',str(final/(name+'-sheet.png'))],check=True)
   for stamp,label in [('0','first'),('3.2','cause'),('7.3','end')]:
    if not (final/(name+'-'+label+'.png')).exists():
     subprocess.run(['ffmpeg','-nostdin','-n','-loglevel','error','-ss',stamp,'-i',str(video),'-frames:v','1',str(final/(name+'-'+label+'.png'))],check=True)
   shutil.copyfile(raw.with_suffix('.render.json'),H/'evidence'/(name+'-render.json'));shutil.copyfile(metrics,H/'evidence'/(name+'-metrics.json'))
   shutil.copyfile(check/'checks.json',H/'evidence'/(name+'-checks.json'));shutil.copyfile(video.with_suffix('.audio.json'),H/'evidence'/(name+'-audio.json'))
   results.append({'name':name,'video':str(video),'render':json.loads(metrics.read_text()),'full_production_seconds':time.monotonic()-start})
   (H/'evidence/clip-runs.json').write_text(json.dumps(results,indent=2));print('FINISHED',name,flush=True)
if __name__=='__main__':main()
