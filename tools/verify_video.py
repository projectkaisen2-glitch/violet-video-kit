"""Validate encoded media, write contact sheet, report black/freeze intervals.
Intentional holds need human interpretation; --allow-silent for image-only diagnostics.
"""
import argparse,json,re,subprocess
from pathlib import Path
from audio_quality import measure

def main():
    ap=argparse.ArgumentParser();ap.add_argument('video',type=Path);ap.add_argument('out',type=Path)
    ap.add_argument('--fmt',choices=['h','v'],default='h');ap.add_argument('--duration',type=float,required=True)
    ap.add_argument('--allow-silent',action='store_true');a=ap.parse_args();a.out.mkdir(parents=True,exist_ok=False)
    info=json.loads(subprocess.check_output(['ffprobe','-v','error','-show_streams','-show_format','-of','json',str(a.video)]))
    errors=[];v=next(s for s in info['streams'] if s['codec_type']=='video');audio=[s for s in info['streams'] if s['codec_type']=='audio']
    expected=(2560,1440) if a.fmt=='h' else (1080,1920)
    if (v['width'],v['height'])!=expected:errors.append('resolution')
    if v['r_frame_rate']!='30/1':errors.append('fps')
    if abs(float(info['format']['duration'])-a.duration)>1/30+.01:errors.append('duration')
    if not audio and not a.allow_silent:errors.append('missing audio')
    loudness=measure(a.video,-14,-1.5) if audio else None
    if loudness and (abs(float(loudness['input_i'])+14)>.2 or float(loudness['input_tp'])>-1):errors.append('audio levels')
    check=subprocess.run(['ffmpeg','-hide_banner','-nostats','-i',str(a.video),'-vf',
        'blackdetect=d=0.04:pix_th=0.1,freezedetect=n=0.001:d=0.133333','-f','null','-'],capture_output=True,text=True)
    if check.returncode:errors.append('decode')
    events=[line for line in check.stderr.splitlines() if 'black_start:' in line or 'freeze_' in line]
    if any('black_start:' in line for line in events):errors.append('black interval')
    (a.out/'decode.log').write_text(check.stderr)
    subprocess.run(['ffmpeg','-nostdin','-n','-loglevel','error','-i',str(a.video),'-vf',
        f'fps=12/{a.duration},scale=480:-1,tile=4x3','-frames:v','1',str(a.out/'sheet.jpg')],check=True)
    result={'metadata':info,'loudness':loudness,'black_and_freeze_events':events,'errors':errors,
            'human_review_required':['contact sheet','intentional vs unintended freezes','readability','voice pronunciation','word-event sync']}
    (a.out/'checks.json').write_text(json.dumps(result,indent=2));print(json.dumps({'errors':errors,'events':events}))
    if errors:raise SystemExit(1)
if __name__=='__main__':main()
