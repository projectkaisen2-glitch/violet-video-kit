"""Atomically mux editorial voice blocks, measured two-pass norm, no source overwrites.
Usage: mux_voice.py raw.mp4 output.mp4 --voice 01.wav --start .35 [--voice ... --start ...]
"""
import argparse,hashlib,json,subprocess,tempfile,wave
from pathlib import Path
from audio_quality import normalize,measure,digest
from media_probe import probe

def main():
    ap=argparse.ArgumentParser();ap.add_argument('video',type=Path);ap.add_argument('out',type=Path)
    ap.add_argument('--voice',type=Path,action='append',required=True);ap.add_argument('--start',type=float,action='append',required=True)
    a=ap.parse_args()
    if len(a.voice)!=len(a.start) or any(x<0 for x in a.start):ap.error('Each voice needs a nonnegative start')
    info=json.loads(subprocess.check_output(['ffprobe','-v','error','-count_frames','-show_streams','-show_format','-of','json',str(a.video)]))
    v=next(x for x in info['streams'] if x['codec_type']=='video');duration=float(v['duration'])
    key=hashlib.sha256(json.dumps({'video':digest(a.video),'voices':[digest(x) for x in a.voice],
        'starts':a.start,'implementation':[digest(Path(__file__)),digest(Path(__file__).with_name('audio_quality.py'))],
        'ffmpeg':subprocess.check_output(['ffmpeg','-version']).decode().splitlines()[0]},sort_keys=True).encode()).hexdigest()
    side=a.out.with_suffix('.audio.json')
    if a.out.exists():
        if side.exists() and json.loads(side.read_text()).get('key')==key:
            probe(a.out,int(v['nb_read_frames']),v['width'],v['height']);m=measure(a.out,-14,-1.5)
            if abs(float(m['input_i'])+14)<=.2 and float(m['input_tp'])<=-1:
                print('CACHED',a.out);return
        raise SystemExit('Refusing to overwrite existing final video: '+str(a.out))
    a.out.parent.mkdir(parents=True,exist_ok=True)
    with tempfile.TemporaryDirectory(prefix='violet-audio-',dir=a.out.parent) as td:
        tmp=Path(td);inputs=[];filters=[]
        for i,(voice,start) in enumerate(zip(a.voice,a.start)):
            inputs+=['-i',str(voice)];filters.append(f'[{i}:a]aresample=48000,adelay={round(start*48000)}S[a{i}]')
        filters.append(''.join(f'[a{i}]' for i in range(len(a.voice)))+f'amix=inputs={len(a.voice)}:normalize=0,apad,atrim=duration={duration}[mix]')
        raw=tmp/'raw.wav'
        subprocess.run(['ffmpeg','-nostdin','-n','-loglevel','error',*inputs,'-filter_complex',';'.join(filters),'-map','[mix]','-ar','48000','-ac','1','-c:a','pcm_s16le',str(raw)],check=True)
        norm=normalize(raw,tmp/'normal.wav',target=-14,rate=48000,peak=-1.5)
        part=tmp/'mux.mp4'
        subprocess.run(['ffmpeg','-nostdin','-n','-loglevel','error','-i',str(a.video),'-i',str(tmp/'normal.wav'),'-map','0:v:0','-map','1:a:0','-c:v','copy','-c:a','aac','-b:a','192k','-movflags','+faststart',str(part)],check=True)
        probe(part,int(v['nb_read_frames']),v['width'],v['height']);m=measure(part,-14,-1.5)
        if abs(float(m['input_i'])+14)>.2 or float(m['input_tp'])>-1:raise ValueError('Final AAC misses targets: '+str(m))
        report={'key':key,'duration':duration,'voice_starts':a.start,'normalization':norm,'encoded_measurement':m}
        p=side.with_suffix('.json.part');p.write_text(json.dumps(report,indent=2));p.replace(side);part.replace(a.out)
    print(a.out)
if __name__=='__main__':main()
