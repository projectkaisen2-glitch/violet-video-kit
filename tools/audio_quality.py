"""Measured two-pass loudnorm and voice provenance checks. Never edits source WAV/JSON.
normalize SRC.wav SRC.json SCRIPT.txt NEW_DIRECTORY [--target -16]
check AUDIO [--target -14] [--peak -1]
"""
import argparse, hashlib, json, math, re, shutil, subprocess, wave
from pathlib import Path

def measure(path,target=-16,peak=-1.1):
    p=subprocess.run(['ffmpeg','-hide_banner','-nostats','-i',str(path),'-vn',
        '-af',f'loudnorm=I={target}:TP={peak}:LRA=11:print_format=json','-f','null','-'],capture_output=True,text=True,check=True)
    m=json.loads(p.stderr[p.stderr.rfind('{'):p.stderr.rfind('}')+1])
    if not all(math.isfinite(float(m[k])) for k in ['input_i','input_tp','input_lra','input_thresh','target_offset']):
        raise ValueError('Nonfinite loudness; silence or invalid audio')
    return m

def normalize(src,out,target=-16,rate=24000,peak=-1.1):
    if Path(out).exists():raise ValueError('Refusing to overwrite '+str(out))
    m=measure(src,target,peak)
    filt=(f'loudnorm=I={target}:TP={peak}:LRA=11:linear=true:measured_I={m["input_i"]}'
          f':measured_TP={m["input_tp"]}:measured_LRA={m["input_lra"]}'
          f':measured_thresh={m["input_thresh"]}:offset={m["target_offset"]}')
    attempts=[];previous=Path(src)
    for attempt in range(5):
        if attempt:
            gain=target-float(result['input_i'])
            filt=(f'volume={gain}dB,aresample=192000,'
                  f'alimiter=limit={10**(peak/20)}:level=false:latency=true:attack=5:release=50,'
                  f'aresample={rate}')
        candidate=Path(out).with_name(Path(out).stem+f'.attempt{attempt}.wav')
        subprocess.run(['ffmpeg','-nostdin','-n','-loglevel','error','-i',str(previous),'-vn','-af',filt,
            '-ar',str(rate),'-ac','1','-c:a','pcm_s16le',str(candidate)],check=True)
        result=measure(candidate,target,peak)
        attempts.append({'output':result,'filter':filt})
        with wave.open(str(src)) as original, wave.open(str(candidate)) as processed:
            expected=round(original.getnframes()*rate/original.getframerate())
            if processed.getnframes()!=expected:raise ValueError('Duration changed; candidate rejected')
        if abs(float(result['input_i'])-target)<=.2 and float(result['input_tp'])<=peak+.1:
            candidate.rename(out)
            return {'pass1':m,'attempts':attempts,'output':result}
        previous=candidate
    raise ValueError('Measured output misses targets; rejected attempts retained: '+str(attempts))

def digest(p):return hashlib.sha256(Path(p).read_bytes()).hexdigest()
def token(w):return re.sub(r'[^\w]','',w.lower().replace('’',"'"))
def validate_voice(wav,timing,script):
    with wave.open(str(wav)) as f:
        sr=f.getframerate();n=f.getnframes();channels=f.getnchannels();sample=f.getsampwidth()
        import array
        pcm=array.array('h',f.readframes(n))
    if (sr,channels,sample)!=(24000,1,2):raise ValueError('Expected mono PCM16 24kHz')
    words=json.loads(Path(timing).read_text());previous=-1
    for w in words:
        if not (0<=w['start']<=w['end']<=n/sr and w['start']>previous):
            raise ValueError('Invalid/nonmonotonic word: '+str(w))
        previous=w['start']
    expected=[token(w) for w in Path(script).read_text().split() if token(w)]
    actual=[token(w['word']) for w in words if token(w['word'])]
    exact=expected==actual
    # Report segmentation differences, never repair or hide JSON.
    active=[i for i,x in enumerate(pcm) if abs(x)>32768*10**(-50/20)]
    edge=[active[0]/sr,(n-1-active[-1])/sr] if active else [n/sr,n/sr]
    return {'duration':n/sr,'sample_count':n,'words':len(words),'expected_words':len(expected),
            'word_sequence_exact':exact,'expected':expected,'actual':actual,'edge_silence':edge,
            'silence_pass':max(edge)<=.05,'last_word_end':words[-1]['end']}

def main():
    ap=argparse.ArgumentParser();sp=ap.add_subparsers(dest='command',required=True)
    p=sp.add_parser('normalize');p.add_argument('wav',type=Path);p.add_argument('json',type=Path)
    p.add_argument('text',type=Path);p.add_argument('out',type=Path);p.add_argument('--target',type=float,default=-16)
    c=sp.add_parser('check');c.add_argument('audio');c.add_argument('--target',type=float,default=-14);c.add_argument('--peak',type=float,default=-1)
    a=ap.parse_args()
    if a.command=='check':
        m=measure(a.audio,a.target,a.peak);print(json.dumps(m,indent=2))
        if abs(float(m['input_i'])-a.target)>.2 or float(m['input_tp'])>a.peak:raise SystemExit(1)
        return
    a.out.mkdir(parents=True,exist_ok=False)
    validation=validate_voice(a.wav,a.json,a.text)
    result=normalize(a.wav,a.out/a.wav.name,a.target)
    with wave.open(str(a.out/a.wav.name)) as f:
        if f.getnframes()!=validation['sample_count']:
            raise ValueError('Duration changed: derived WAV rejected; do not reuse timings')
    shutil.copyfile(a.json,a.out/a.json.name)
    report={'source_wav_sha256':digest(a.wav),'source_json_sha256':digest(a.json),
            'output_wav_sha256':digest(a.out/a.wav.name),'output_json_sha256':digest(a.out/a.json.name),
            'text_sha256':digest(a.text),'validation':validate_voice(a.out/a.wav.name,a.out/a.json.name,a.text),
            'normalization':result,'duration_changed':False}
    (a.out/'provenance.json').write_text(json.dumps(report,indent=2))
    print(json.dumps(report,indent=2))
    if not report['validation']['word_sequence_exact'] or not report['validation']['silence_pass']:
        raise SystemExit('Voice validation failed; inspect report, do not silently rewrite timings')
if __name__=='__main__':main()
