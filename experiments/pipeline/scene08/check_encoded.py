"""Check actual encoded glyph onsets, equal decoded voice, transition frames and holds."""
import argparse,asyncio,hashlib,json,subprocess,sys
from pathlib import Path
import cv2,numpy as np
ROOT=Path(__file__).resolve().parents[3];H=Path(__file__).resolve().parent;sys.path.insert(0,str(ROOT/'tools'))
from violet_env import ARGS,settle
from playwright.async_api import async_playwright

async def geometry(html):
 result={}
 async with async_playwright() as p:
  b=await p.chromium.launch(args=ARGS)
  for fmt in ('h','v'):
   pg=await b.new_page(viewport={'width':1920,'height':1080} if fmt=='h' else {'width':1080,'height':1920},device_scale_factor=4/3 if fmt=='h' else 1)
   await pg.goto(html.as_uri()+f'?fmt={fmt}&tech=improved');await pg.wait_for_function('READY===true');await pg.evaluate('R(7.3)');await settle(pg)
   result[fmt]=await pg.evaluate('''() => {
    const lines=[...document.querySelectorAll('#source .line')];
    function rect(line,a,z){const w=document.createTreeWalker(line,NodeFilter.SHOW_TEXT);let n,o=0,r=document.createRange(),started=false;while(n=w.nextNode()){const end=o+n.length;if(!started&&a<=end){r.setStart(n,Math.max(0,a-o));started=true}if(started&&z<=end){r.setEnd(n,Math.max(0,z-o));return r.getBoundingClientRect().toJSON()}o=end}}
    return {guard:rect(lines[1],4,5),case:rect(lines[1],17,18),return:rect(lines[2],8,9),zero:rect(lines[2],15,16)};
   }''')
   await pg.close()
  await b.close()
 return result

def main():
 ap=argparse.ArgumentParser();ap.add_argument('html',type=Path);ap.add_argument('directory',type=Path);a=ap.parse_args()
 coords=asyncio.run(geometry(a.html.resolve()));cfg=json.loads((H/'out/build-v1/config.json').read_text());cues=cfg['cues'];result={};audio_hash=None
 for fmt in ('h','v'):
  dpr=4/3 if fmt=='h' else 1
  for tech in ('legacy','improved'):
   name=tech+'_'+fmt;path=a.directory/(name+'.mp4');cap=cv2.VideoCapture(str(path))
   if int(cap.get(cv2.CAP_PROP_FRAME_COUNT))!=252:raise ValueError('Expected 252 frames')
   # Retain only frames needed for timing, transitions and final hold (~25% of the clip).
   needed=set(range(125,138))|set(range(6,20))|set(range(49,64))|{219,251}
   for key in cues:
    if key in ('guard','case','return','zero'):
     needed.add(round((cues[key]-.17)*30))
     needed.update(range(max(0,int((cues[key]-.12)*30)),min(252,int((cues[key]+.18)*30)+1)))
   frame_data={};frame_index=0
   while True:
    ok,im=cap.read()
    if not ok:break
    if frame_index in needed:frame_data[frame_index]=im
    frame_index+=1
   cap.release()
   table=[]
   for key,rect in coords[fmt].items():
    x0=max(0,int(np.floor(rect['x']*dpr))-2);x1=int(np.ceil(rect['right']*dpr))+2
    y0=max(0,int(np.floor(rect['y']*dpr))-2);y1=int(np.ceil(rect['bottom']*dpr))+2
    def patch(k):
     # Shiki changes token color while an identifier becomes a keyword; compare glyph shape.
     crop=frame_data[k][y0:y1,x0:x1]
     gray=cv2.cvtColor(crop,cv2.COLOR_BGR2GRAY)[:,3:-3]
     return (gray>70).astype(np.float32)*255
    ref=patch(219);before_frame=round((cues[key]-.17)*30);baseline=float(np.mean(np.abs(patch(before_frame)-ref)))
    candidates=[]
    for k in range(max(0,int((cues[key]-.12)*30)),min(252,int((cues[key]+.18)*30)+1)):
     error=float(np.mean(np.abs(patch(k)-ref)));candidates.append([k,error])
    hits=[k for k,error in candidates if error<=max(2.5,baseline*.3)]
    if not hits:raise AssertionError((name,key,'No matching encoded glyph',baseline,candidates))
    first=min(hits);word=next(w for w in cfg['words'] if w['word'].lower().strip('.')==({'guard':'guard','case':'case','return':'return','zero':'zero'}[key]))
    delta=first/30-word['start']
    if not -.08<=delta<=.04:raise AssertionError((name,key,'Encoded onset outside tolerance',delta,candidates))
    table.append({'word':key,'voice_seconds':word['start'],'first_matching_frame':first,'screen_seconds':first/30,'delta_ms':round(delta*1000,3),'baseline_patch_mae':baseline,'matching_mae_threshold':max(2.5,baseline*.3),'measure':'decoded glyph foreground shape vs completed glyph; crop excludes caret; >=70% approach to reference'})
   pcm=subprocess.check_output(['ffmpeg','-v','error','-i',str(path),'-map','0:a:0','-ac','1','-ar','48000','-f','s16le','-'])
   digest=hashlib.sha256(pcm).hexdigest()
   if audio_hash is None:audio_hash=digest
   if digest!=audio_hash:raise AssertionError('Different audio '+name)
   # Exact decoded ROI changes during the main cursor transition, excluding resting endpoints.
   changes=[]
   for k in range(126,137):changes.append(int(np.count_nonzero(np.any(frame_data[k]!=frame_data[k-1],axis=2))))
   if any(n==0 for n in changes):raise AssertionError('Frozen frame inside cursor transition '+name)
   intro_changes=[int(np.count_nonzero(np.any(frame_data[k]!=frame_data[k-1],axis=2))) for k in range(7,20)]
   cause_changes=[int(np.count_nonzero(np.any(frame_data[k]!=frame_data[k-1],axis=2))) for k in range(50,62)]
   if any(n==0 for n in intro_changes+cause_changes):raise AssertionError('Frozen frame in opening/cause cursor movement '+name)
   hold=np.abs(frame_data[219].astype(float)-frame_data[251].astype(float))
   cv2.imwrite(str(a.directory/(name+'-phone.png')),cv2.resize(frame_data[219],(640,360) if fmt=='h' else (360,640)))
   result[name]={'frame_count':frame_index,'decoded_audio_sha256':digest,'decoded_audio_identical':True,'glyph_sync':table,'cursor_transition_changed_pixels':changes,'opening_changed_pixels':intro_changes,'cause_changed_pixels':cause_changes,'last_hold_mae_8bit':float(hold.mean()),'geometry':coords[fmt]}
   del frame_data
 (H/'evidence/encoded-checks.json').write_text(json.dumps(result,indent=2));print(json.dumps({n:{'sync_ms':[e['delta_ms'] for e in r['glyph_sync']],'equal_audio':r['decoded_audio_identical'],'hold_mae':r['last_hold_mae_8bit']} for n,r in result.items()},indent=2))
if __name__=='__main__':main()
