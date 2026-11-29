"""Mix independently timed recorded cues/music underneath an unchanged voice.
Manifest paths are relative to the manifest. --dry gives the same voice with no bed/cues.
Every nonvoice asset must declare source, license, creator and recorded=True for effects.
"""
import argparse,json,subprocess
from pathlib import Path
from audio_quality import normalize,measure,digest

def main():
    ap=argparse.ArgumentParser();ap.add_argument('manifest',type=Path);ap.add_argument('out',type=Path)
    ap.add_argument('--dry',action='store_true');a=ap.parse_args()
    m=json.loads(a.manifest.read_text());base=a.manifest.resolve().parent
    if a.out.exists():raise SystemExit('New output required')
    a.out.mkdir(parents=True)
    voice=(base/m['voice']).resolve();duration=float(m['duration']);lead=float(m.get('lead',0))
    if duration<=0 or lead<0:raise ValueError('Invalid duration/lead')
    tracks=[] if a.dry else m.get('tracks',[])
    inputs=['-i',str(voice)];filters=[f'[0:a]aresample=48000,adelay={round(lead*48000)}S,apad,atrim=duration={duration}[voice]']
    sources=[];music=[];effects=[]
    for i,tr in enumerate(tracks,1):
        if not all(tr.get(k) for k in ('source','license','creator')):raise ValueError('Missing provenance')
        kind=tr['kind']
        if kind not in ('music','effect'):raise ValueError('Unknown track kind')
        if kind=='effect' and tr.get('recorded') is not True:raise ValueError('Effects must be real recordings')
        start=float(tr['start']);length=float(tr['duration']);gain=float(tr['gain_db']);offset=float(tr.get('offset',0))
        if start<0 or length<=0 or offset<0:raise ValueError('Invalid cue range')
        p=(base/tr['file']).resolve();inputs+=['-i',str(p)]
        fade=min(.02,length/4) if kind=='effect' else min(.5,length/4)
        filters.append(f'[{i}:a]aresample=48000,atrim=start={offset}:duration={length},asetpts=PTS-STARTPTS,volume={gain}dB,afade=t=in:d={fade},afade=t=out:st={length-fade}:d={fade},adelay={round(start*48000)}S,apad,atrim=duration={duration}[t{i}]')
        (music if kind=='music' else effects).append(f'[t{i}]')
        sources.append({**tr,'sha256':digest(p)})
    # Duck only the music; recorded effects remain independently controlled.
    if music:
        filters.append(''.join(music)+f'amix=inputs={len(music)}:normalize=0[bed]')
        filters.append('[voice]asplit=2[vmain][vkey]')
        filters.append('[bed][vkey]sidechaincompress=threshold=0.02:ratio=8:attack=10:release=250[ducked]')
        parts=['[vmain]','[ducked]',*effects]
    else:parts=['[voice]',*effects]
    filters.append(''.join(parts)+f'amix=inputs={len(parts)}:normalize=0,apad,atrim=duration={duration}[mix]')
    raw=a.out/'mix-raw.wav'
    subprocess.run(['ffmpeg','-nostdin','-n','-loglevel','error',*inputs,'-filter_complex',';'.join(filters),'-map','[mix]','-ar','48000','-ac','1','-c:a','pcm_s16le',str(raw)],check=True)
    result=normalize(raw,a.out/'mix.wav',target=-14,rate=48000,peak=-1.5)
    (a.out/'mix-report.json').write_text(json.dumps({'dry':a.dry,'voice_sha256':digest(voice),'duration':duration,'sources':sources,'normalization':result},indent=2))
    print(a.out/'mix.wav')
if __name__=='__main__':main()
