"""Compare identical JPEG/PNG intermediate frames, save lossless review crops."""
import argparse,json,math,shutil
from pathlib import Path
import cv2,numpy as np
ap=argparse.ArgumentParser();ap.add_argument('directory',type=Path);ap.add_argument('out',type=Path);a=ap.parse_args()
a.out.mkdir(parents=True,exist_ok=False);reports={k:json.loads((a.directory/f'{k}.render.json').read_text()) for k in ('jpeg','png')}
k=15;j=2
jpeg=cv2.imread(str(Path(reports['jpeg']['cache'])/f'f{k:05}_{j}.jpg'))
png=cv2.imread(str(Path(reports['png']['cache'])/f'f{k:05}_{j}.png'))
d=np.abs(jpeg.astype(float)-png);mse=float(np.mean(d*d))
edge=cv2.Canny(cv2.cvtColor(png,cv2.COLOR_BGR2GRAY),50,150)>0
result={'frame':k,'subframe':j,'mae_8bit':float(d.mean()),'psnr_db':10*math.log10(255**2/mse),
        'edge_mae_8bit':float(d[edge].mean()),'changed_pixels_fraction':float(np.any(d>0,axis=2).mean()),
        'note':'PNG reference is lossless screenshot; metrics compare JPEG93 decode to PNG before final H264. One technical fixture, not a production-quality verdict.'}
for name,im in [('jpeg93',jpeg),('png',png)]:
 cv2.imwrite(str(a.out/f'{name}.png'),im)
 # Native 1:1 text crop plus 2x nearest enlargement for inspecting artifacts.
 crop=im[110:370,70:1100]
 cv2.imwrite(str(a.out/f'{name}-crop.png'),crop)
 cv2.imwrite(str(a.out/f'{name}-crop-2x.png'),cv2.resize(crop,None,fx=2,fy=2,interpolation=cv2.INTER_NEAREST))
# Compare encoded output to the same lossless five-subframe mean, at the same frame.
reference=np.zeros(png.shape,np.float32)
for subframe in range(5):
 reference+=cv2.imread(str(Path(reports['png']['cache'])/f'f{k:05}_{subframe}.png'))
reference=np.clip(reference/5+.5,0,255).astype(np.uint8)
encoded={}
for name in ('jpeg','png'):
 cap=cv2.VideoCapture(str(a.directory/(name+'.mp4')));cap.set(cv2.CAP_PROP_POS_FRAMES,k)
 ok,frame=cap.read();cap.release()
 if not ok:raise ValueError('Cannot decode comparison frame')
 diff=frame.astype(float)-reference.astype(float);err=float(np.mean(diff*diff))
 encoded[name]={'mae_to_lossless_mean':float(np.abs(diff).mean()),'psnr_to_lossless_mean_db':10*math.log10(255**2/err)}
 cv2.imwrite(str(a.out/(name+'-encoded-crop-2x.png')),cv2.resize(frame[110:370,70:1100],None,fx=2,fy=2,interpolation=cv2.INTER_NEAREST))
result['encoded_frame']=encoded
for name in ('jpeg','png'):
 result[name]={'render':{k:v for k,v in reports[name].items() if k not in ('score','cache')},
              'process':json.loads((a.directory/f'{name}-metrics.json').read_text()),
              'mp4_bytes':(a.directory/f'{name}.mp4').stat().st_size}
(a.out/'comparison.json').write_text(json.dumps(result,indent=2));print(json.dumps({k:v for k,v in result.items() if k not in ('jpeg','png')},indent=2))
