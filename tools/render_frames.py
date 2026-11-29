"""Resumable R(t) renderer shared by editorial scenes and isolated diagnostics.
JPEG 93 remains the default. PNG changes only the intermediate screenshots.
"""
import argparse, asyncio, fcntl, hashlib, importlib.metadata, json, math, os, platform, re
import subprocess, time
from pathlib import Path
import cv2
import numpy as np
from playwright.async_api import async_playwright
from violet_env import ARGS, settle

ROOT=Path(__file__).resolve().parents[1]
EXCLUDE={'.git','node_modules','.venv-violet','__pycache__','VIOLET_READY','cache',
         'chk','work','out','result','log','.motion-cache'}
SUFFIX={'.py','.js','.mjs','.html','.css','.json','.svg','.png','.jpg','.jpeg',
        '.woff','.woff2','.ttf','.otf','.wav','.mp3','.m4a','.cast','.txt','.sh'}
def fingerprint(html, options, extra=()):
    """Conservative source/resource hash; include built siblings and explicit external roots.
    Output media/caches are excluded. Dependencies outside these roots must be declared.
    """
    files={html.resolve(),Path(__file__).resolve()}
    for base in [ROOT,html.parent,*map(Path,extra)]:
        if base.is_file(): files.add(base.resolve());continue
        for parent,dirs,names in os.walk(base):
            dirs[:]=sorted(d for d in dirs if d not in EXCLUDE and not d.startswith('tmp_'))
            for name in names:
                p=Path(parent)/name
                if p.suffix.lower() in SUFFIX or name in {'package-lock.json','requirements-render.lock'}:
                    files.add(p.resolve())
    # Follow local HTML/CSS/JS references, including resources in excluded build dirs.
    pending=list(files);seen=set()
    while pending:
        p=pending.pop()
        if p in seen or p.suffix not in {'.html','.css','.js','.mjs'}:continue
        seen.add(p)
        text=p.read_text(errors='replace')
        refs=re.findall(r"(?:src|href)=[\"']([^\"']+)|url\([\"']?([^\"')]+)|fetch\([\"']([^\"']+)",text)
        for groups in refs:
            ref=next((x for x in groups if x),'').split('?')[0].split('#')[0]
            if not ref or ':' in ref:continue
            child=(p.parent/ref).resolve()
            if child.is_file() and child not in files:files.add(child);pending.append(child)
    h=hashlib.sha256(json.dumps(options,sort_keys=True).encode())
    for p in sorted(files):
        h.update(str(p).encode());h.update(p.read_bytes())
    h.update(json.dumps({n:importlib.metadata.version(n) for n in
        ('playwright','numpy','opencv-python-headless')},sort_keys=True).encode())
    h.update(subprocess.check_output(['ffmpeg','-version']).splitlines()[0])
    h.update(platform.platform().encode())
    # Browser executable bytes identify patched builds too.
    from playwright.sync_api import sync_playwright
    with sync_playwright() as pw:
        executable=Path(pw.chromium.executable_path)
    candidates=[executable,Path(str(executable).replace('/chromium-','/chromium_headless_shell-').replace('/chrome-linux/chrome','/chrome-linux/headless_shell'))]
    for browser in candidates:
        if browser.exists():
            # Hash executable content, not mtime: copied projects retain cache identity.
            with browser.open('rb') as f:
                for block in iter(lambda:f.read(1024*1024),b''):h.update(block)
    return h.hexdigest()

from media_probe import probe

def main(argv=None, scene_dir=None):
    ap=argparse.ArgumentParser()
    if scene_dir:
        ap.add_argument('bid')
    else: ap.add_argument('html',type=Path)
    ap.add_argument('t0',type=float);ap.add_argument('t1',type=float);ap.add_argument('out')
    ap.add_argument('--fmt',choices=['h','v'],default='h');ap.add_argument('--mode',default='long')
    ap.add_argument('--full',action='store_true');ap.add_argument('--thr',type=float,default=1.5)
    ap.add_argument('--frames',choices=['jpeg','png'],default='jpeg')
    ap.add_argument('--workers',type=int,default=int(os.environ.get('VIOLET_WORKERS',str(min(10,max(3,os.cpu_count() or 2))))))
    ap.add_argument('--keep-frames',action='store_true');ap.add_argument('--dependency',action='append',default=[])
    ap.add_argument('--print-key',action='store_true')
    a=ap.parse_args(argv)
    if not all(map(math.isfinite,(a.t0,a.t1,a.thr))) or a.t1<=a.t0 or a.workers<1:
        ap.error('Finite positive time range and a positive worker count required')
    html=(scene_dir/'out'/f'b{a.bid}.html') if scene_dir else a.html.resolve()
    out=scene_dir/'out'/a.out if scene_dir else Path(a.out).resolve()
    if out.suffix!='.mp4': ap.error('Output must end in .mp4')
    fps=30;sub=5;n=round((a.t1-a.t0)*fps)
    if n<1: ap.error('Empty frame range')
    w,h=(2560,1440) if a.fmt=='h' else (1080,1920)
    opts={'t0':a.t0,'t1':a.t1,'fmt':a.fmt,'mode':a.mode,'full':a.full,'thr':a.thr,
          'frames':a.frames,'jpeg_quality':93,'fps':fps,'sub':sub,'size':[w,h],
          'query':os.environ.get('VQ',''),'crf':16,'preset':'medium','flags':ARGS}
    key=fingerprint(html,opts,a.dependency)
    if a.print_key: print(key);return
    out.parent.mkdir(parents=True,exist_ok=True)
    lock=(out.parent/(out.name+'.lock')).open('a')
    try:fcntl.flock(lock,fcntl.LOCK_EX|fcntl.LOCK_NB)
    except BlockingIOError:raise SystemExit('Another renderer owns '+str(out))
    manifest=out.with_suffix('.render.json')
    if out.exists():
        if manifest.exists() and json.loads(manifest.read_text()).get('key')==key:
            probe(out,n,w,h);print('CACHED',out);return
        raise SystemExit('Refusing to overwrite existing video with unknown/different provenance: '+str(out))
    tmp=out.parent/'.motion-cache'/key;tmp.mkdir(parents=True,exist_ok=True)
    ext='jpg' if a.frames=='jpeg' else 'png'
    def fn(k,j):return tmp/f'f{k:05d}_{j}.{ext}'
    def valid(p):
        if not p.exists():return False
        im=cv2.imread(str(p));return im is not None and im.shape[:2]==(h,w)
    errors=[]
    async def worker(pw,jobs):
        if not jobs:return
        browser=await pw.chromium.launch(args=ARGS)
        try:
            pg=await browser.new_page(viewport={'width':1920,'height':1080} if a.fmt=='h' else {'width':1080,'height':1920},device_scale_factor=4/3 if a.fmt=='h' else 1)
            pg.on('pageerror',lambda e:errors.append(str(e)))
            pg.on('requestfailed',lambda req:errors.append('Resource failed: '+req.url))
            async def offline(route):
                errors.append('Network resource forbidden in offline render: '+route.request.url)
                await route.abort()
            await pg.route(re.compile(r'^https?://'),offline)
            await pg.goto(html.as_uri()+f'?fmt={a.fmt}&mode={a.mode}'+opts['query'])
            await pg.wait_for_function('window.READY===true',timeout=120000)
            await pg.evaluate('document.fonts.ready')
            await pg.evaluate('Promise.all(Array.from(document.images, i=>i.decode()))')
            for k,j in jobs:
                p=fn(k,j)
                if valid(p):continue
                await pg.evaluate('(t)=>window.R(t)',round(a.t0+(k*sub+j)/(fps*sub),6));await settle(pg)
                if errors:raise RuntimeError('\n'.join(errors))
                args={'type':'jpeg','quality':93} if ext=='jpg' else {'type':'png'}
                part=p.with_suffix(p.suffix+'.part')
                await pg.screenshot(path=str(part),**args);part.replace(p)
        finally: await browser.close()
    async def shoot(jobs):
        async with async_playwright() as pw:
            await asyncio.gather(*(worker(pw,jobs[i::a.workers]) for i in range(a.workers)))
    start=time.monotonic();asyncio.run(shoot([(k,2) for k in range(n)]));t1=time.monotonic()
    score=[0.0]*n
    def small(k):
        return cv2.resize(cv2.imread(str(fn(k,2)),0),(640,360) if a.fmt=='h' else (360,640),interpolation=cv2.INTER_AREA).astype(np.float32)
    if a.full:moving=np.ones(n,bool)
    else:
        prev=small(0)
        for k in range(1,n):
            cur=small(k);d=cv2.absdiff(cur,prev)
            score[k]=float(d.reshape(d.shape[0]//40,40,d.shape[1]//40,40).mean(axis=(1,3)).max());prev=cur
        m=np.array(score)>a.thr;moving=m.copy();moving[:-1]|=m[1:];moving[1:]|=m[:-1]
    asyncio.run(shoot([(k,j) for k in range(n) if moving[k] for j in (0,1,3,4)]));t2=time.monotonic()
    part=out.with_name(out.stem+'.part.mp4')
    ff=subprocess.Popen(['ffmpeg','-nostdin','-y','-loglevel','error','-threads','2','-f','rawvideo',
        '-pix_fmt','bgr24','-s',f'{w}x{h}','-r',str(fps),'-i','-','-vf','format=yuv420p',
        '-c:v','libx264','-threads','2','-preset','medium','-crf','16','-profile:v','high',str(part)],stdin=subprocess.PIPE)
    try:
        for k in range(n):
            if moving[k]:
                acc=np.zeros((h,w,3),np.float32)
                for j in range(sub):acc+=cv2.imread(str(fn(k,j)))
                frame=np.clip(acc/sub+.5,0,255).astype(np.uint8)
            else:frame=cv2.imread(str(fn(k,2)))
            ff.stdin.write(frame.tobytes())
        ff.stdin.close()
        if ff.wait()!=0:raise RuntimeError('ffmpeg encoding failed; frame cache retained')
        stream=probe(part,n,w,h)
        report={'key':key,'options':opts,'stream':stream,'frames':n,'moving':int(moving.sum()),
            'score':score,'pass1_seconds':t1-start,'pass2_seconds':t2-t1,
            'seconds':time.monotonic()-start,'cache_bytes':sum(p.stat().st_size for p in tmp.glob('f*.'+ext)),
            'cache':str(tmp),'workers':a.workers,'page_errors':errors}
        # MP4 is published only after decode and exact frame-count validation.
        mp=manifest.with_suffix('.json.part');mp.write_text(json.dumps(report,indent=2));mp.replace(manifest)
        part.replace(out)
        if not a.keep_frames:
            import shutil
            shutil.rmtree(tmp)
        print(json.dumps({k:v for k,v in report.items() if k not in ('score','options')}),flush=True)
    finally:
        if ff.poll() is None:ff.kill();ff.wait()

if __name__=='__main__':main()
