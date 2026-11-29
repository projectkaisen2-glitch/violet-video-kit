"""Strict word-event table. New scenes normalize both cue and lookup, never return 0 on miss.
Usage: check_sync.py voice.json events.json   events: [{word, occurrence?, offset?, event}]
"""
import json,sys
from audio_quality import token
words=json.load(open(sys.argv[1]));events=json.load(open(sys.argv[2]));bad=False
print('word | voice time | event time | delta ms')
for e in events:
    hits=[w for w in words if token(w['word'])==token(e['word'])]
    n=e.get('occurrence',1)
    if not 1<=n<=len(hits):raise ValueError('Missing/ambiguous cue occurrence '+str(e))
    voice=hits[n-1]['start']+e.get('offset',0);delta=e['event']-voice
    print(f"{e['word']} | {voice:.3f} | {e['event']:.3f} | {delta*1000:+.1f}")
    if not -.08-1e-9<=delta<=.04+1e-9:bad=True
if bad:raise SystemExit('FAIL: sync outside -80…+40 ms')
