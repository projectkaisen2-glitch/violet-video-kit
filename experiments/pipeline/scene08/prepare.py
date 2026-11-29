"""Build immutable cues from the approved first two sentences and original Kokoro JSON."""
import hashlib,json,shutil,sys
from pathlib import Path
H=Path(__file__).resolve().parent;ROOT=H.parents[2]
sys.path.insert(0,str(ROOT/'tools'))
from audio_quality import token

def main():
 work=H/'work';out=H/'out/build-v1';out.mkdir(parents=True,exist_ok=False)
 words=[];origins=[]
 for key,off in [('01',.6),('02',4.6)]:
  p=work/f'voice-norm-{key}'/f'{key}.json'
  block=json.loads(p.read_text());words += [{**w,'start':w['start']+off,'end':w['end']+off,'block':key} for w in block]
  origins.append({'block':key,'offset':off,'json_sha256':hashlib.sha256(p.read_bytes()).hexdigest()})
 def at(word):
  hits=[w for w in words if token(w['word'])==token(word)]
  if len(hits)!=1:raise ValueError('Explicit occurrence required '+word)
  return hits[0]['start']-.04
 cues={name:at(word) for name,word in [('empty','list'),('crash','crashes'),('cause','average'),('guard','guard'),('case','case'),('return','return'),('zero','zero')]}
 cues.update({'cursor_start':4.15,'cursor_end':4.56,'save':7.0,'hold':7.15,'end':8.4})
 events=[{'word':w,'occurrence':n,'offset':off,'event':cues[k]} for w,n,off,k in [('list',1,.6,'empty'),('crashes',1,.6,'crash'),('average',1,.6,'cause'),('guard',1,4.6,'guard'),('case',1,4.6,'case'),('return',1,4.6,'return'),('zero',1,4.6,'zero')]]
 config={'duration':8.4,'voice_offsets':[.6,4.6],'words':words,'origins':origins,'cues':cues,'events':events,'status':'experimental; approved plan, awaiting video acceptance'}
 (out/'config.json').write_text(json.dumps(config,indent=2));(H/'evidence/timing.json').write_text(json.dumps(config,indent=2))
 shutil.copytree('/tmp/violet-average-example-20261129',work/'recording',ignore=shutil.ignore_patterns('__pycache__'))
 for key in ('01','02'):
  shutil.copyfile(work/f'voice-norm-{key}'/'provenance.json',H/f'evidence/voice-{key}-provenance.json')
 print(out)
if __name__=='__main__':main()
