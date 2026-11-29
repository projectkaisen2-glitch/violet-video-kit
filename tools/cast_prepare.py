"""Convert asciicast v2 output into seekable HTML snapshots using pyte.
Usage: python tools/cast_prepare.py session.cast terminal.json
ANSI controls, cursor movement and erasure are interpreted, not stripped.
"""
import argparse, html, json
from pathlib import Path
import pyte

COLORS={'black':'#000000','red':'#cd3131','green':'#0dbc79','brown':'#e5e510',
        'blue':'#2472c8','magenta':'#bc3fbc','cyan':'#11a8cd','white':'#e5e5e5',
        'default':'inherit'}
def color(c):
    return COLORS.get(c, '#'+c if len(c)==6 and all(x in '0123456789abcdef' for x in c.lower()) else 'inherit')
def snapshot(screen):
    lines=[]
    for y in range(screen.lines):
        chunks=[]; previous=None; text=''
        for x in range(screen.columns):
            c=screen.buffer[y][x]
            style=(c.fg,c.bg,c.bold,c.italics,c.underscore,c.reverse)
            if style!=previous and text:
                chunks.append(span(previous,text));text=''
            previous=style;text+=c.data
        if text: chunks.append(span(previous,text))
        lines.append(''.join(chunks))
    return '\n'.join(lines)
def span(style,text):
    fg,bg,bold,italics,under,reverse=style
    if reverse: fg,bg=bg,fg
    css=f'color:{color(fg)};background-color:{color(bg)};'
    if bold: css+='font-weight:bold;'
    if italics: css+='font-style:italic;'
    if under: css+='text-decoration:underline;'
    return f'<span style="{css}">{html.escape(text)}</span>'
def prepare(src):
    rows=[json.loads(s) for s in Path(src).read_text().splitlines() if s.strip()]
    header=rows.pop(0)
    if header.get('version')!=2: raise ValueError('Expected asciicast v2')
    screen=pyte.Screen(header['width'],header['height']);stream=pyte.Stream(screen)
    frames=[{'t':0,'html':snapshot(screen)}];prev=0
    for t,kind,data in rows:
        if t<prev: raise ValueError('Nonmonotonic cast');
        prev=t
        if kind=='o':
            stream.feed(data);frames.append({'t':t,'html':snapshot(screen)})
    return {'width':header['width'],'height':header['height'],'frames':frames}
if __name__=='__main__':
    ap=argparse.ArgumentParser();ap.add_argument('source');ap.add_argument('out');a=ap.parse_args()
    p=Path(a.out)
    if p.exists(): raise SystemExit('Refusing to overwrite '+str(p))
    p.write_text(json.dumps(prepare(a.source)))
