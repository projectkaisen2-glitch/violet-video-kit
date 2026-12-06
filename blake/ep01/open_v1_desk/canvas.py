#!/usr/bin/env python3
"""Design Canvas pages for the storyboard: one self-contained HTML per key frame + a phone check.

  ~/.violet-venv/bin/python shoot.py     # first: out/k*.png, out/k*_ui.png
  ~/.violet-venv/bin/python canvas.py    # -> /code/.plans/designs/*.html + design-plan.json

Each page embeds the rendered PNG 1:1 as a data: URI (no repo or network references). The Russian caption
under every frame is taken verbatim from the director's brief (section 7).
"""
import base64, html, json, re, subprocess, sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
OUT = HERE / 'out'
DST = Path('/code/.plans/designs')
BRIEF = Path('/code/.plans/blake-ep01-open-brief.md')
SCOPE = 'blake-open'
W, H, STRIP = 1080, 1920, 360
FONT = 'Inter,"Segoe UI",Roboto,"Helvetica Neue",Arial,sans-serif'
MONO = '"IBM Plex Mono","SFMono-Regular",Menlo,Consolas,monospace'

caps = {}
for line in BRIEF.read_text(encoding='utf-8').splitlines():
    m = re.match(r'^- (K(\d)) · ', line)
    if m:
        caps[int(m.group(2))] = line[2:].strip()
assert sorted(caps) == list(range(1, 9)), 'captions K1..K8 not found in the brief'

SHORT = {1: 'the marker writes', 2: 'the period is punched', 3: 'key transition, middle', 4: 'the red A+',
         5: 'two more sheets land', 6: 'exam books, PASSED', 7: 'the I slides out', 8: 'dragged through every one'}
ALT = {1: 'Low-angle macro of a bubble answer sheet: a black marker has written a big I and is writing H.',
       2: 'The whole scrawl I HATE STUDYING. across the answer sheet, a pencil lying on its corner.',
       3: 'The camera rises above the sheet; a yellow caption plate starts with the words But I.',
       4: 'Top view of the sheet: a red circled A+ in the GRADE box above the black scrawl. Caption: But I got good grades.',
       5: 'Two more answer sheets lie over the first one, graded A and A-. Caption: I did well on my final exams.',
       6: 'Two blue examination books lie on the sheets, each with a red PASSED stamp. Caption: I passed my college exams, too.',
       7: 'The hand-written I slides down out of its sentence onto the next sheet, leaving a marker smear. Caption: I just had to drag myself',
       8: 'The I lies slumped on the front exam book; its black smear leads back through every graded paper. Caption: through every damn one.'}


def b64(p):
    return base64.b64encode(Path(p).read_bytes()).decode()


def page(title, desc, w, h, body, css):
    return (f'<!doctype html>\n<html lang="ru">\n<head>\n<meta charset="utf-8">\n<title>{html.escape(title)}</title>\n'
            f'<meta name="description" content="{html.escape(desc, quote=True)}">\n<style>\n'
            f'html,body{{margin:0;padding:0;background:#141210}}\n'
            f'#frame{{position:relative;width:{w}px;height:{h}px;overflow:hidden;background:#141210;color:#EDE7DA;font-family:{FONT}}}\n'
            f'{css}</style>\n</head>\n<body>\n<div id="frame" data-component-id="{SCOPE}-frame">\n{body}\n</div>\n</body>\n</html>\n')


DST.mkdir(parents=True, exist_ok=True)
sections = []
CSS_K = f'''#shot{{display:block;position:absolute;left:0;top:0;width:{W}px;height:{H}px}}
#cap{{position:absolute;left:0;top:{H}px;width:{W}px;height:{STRIP}px;box-sizing:border-box;padding:26px 40px 0;border-top:2px solid #FFE83A}}
#cap .id{{font:600 22px/30px {MONO};letter-spacing:.04em;color:#FFE83A;margin:0 0 10px}}
#cap p{{margin:0 0 8px;font-size:23px;line-height:31px;color:#EDE7DA}}
#cap p.voice{{font-weight:600;color:#fff}}
'''
for n in range(1, 9):
    parts = caps[n].split(' · ')
    head, rest = ' · '.join(parts[:2]), parts[2:]
    ps = ''.join(f'<p class="{"voice" if p.startswith("Голос") else "note"}" data-component-id="k{n}-caption-{i + 1}">{html.escape(p)}</p>' for i, p in enumerate(rest))
    body = (f'<img id="shot" data-component-id="k{n}-picture" width="{W}" height="{H}" alt="{html.escape(ALT[n], quote=True)}" src="data:image/png;base64,{b64(OUT / f"k{n}.png")}">\n'
            f'<div id="cap" data-component-id="k{n}-caption" aria-label="Подпись к кадру K{n}"><div class="id" data-component-id="k{n}-caption-id">{html.escape(head)}</div>{ps}</div>')
    key, var = f'{SCOPE}-k{n}', 'desk-scene'
    name = f'{key}-{var}.html'
    (DST / name).write_text(page(f'Blake EP01 opening · K{n} · {SHORT[n]}', f'Key frame K{n} of the Blake EP01 opening storyboard, 1080x1920, with the caption under the frame. {ALT[n]}', W, H + STRIP, body, CSS_K), encoding='utf-8')
    sections.append({'title': f'K{n} · {parts[1]} · {SHORT[n]}', 'key': key, 'description': f'Key frame K{n} at 9:16 (1080x1920), exact render of the scene, caption under the frame.',
                     'variations': [{'title': 'Desk scene, render 1:1', 'key': var, 'html_link': name, 'is_recommended': True}]})

# phone check: the 8 interface frames at phone size (360x640), 4 x 2
PW, PH, G, PAD, TOP, LAB = 360, 640, 40, 40, 96, 44
cells = ''
for n in range(1, 9):
    small = OUT / f'_k{n}_ui_360.png'
    subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', str(OUT / f'k{n}_ui.png'), '-vf', f'scale={PW}:{PH}:flags=lanczos', '-update', '1', str(small)], check=True)
    c, r = (n - 1) % 4, (n - 1) // 4
    x, y = PAD + c * (PW + G), TOP + r * (PH + LAB + G)
    cells += (f'<figure style="left:{x}px;top:{y}px" data-component-id="phone-k{n}"><img width="{PW}" height="{PH}" alt="K{n} under the TikTok interface at phone size. {html.escape(ALT[n], quote=True)}" src="data:image/png;base64,{b64(small)}">'
              f'<figcaption>{html.escape(" · ".join(caps[n].split(" · ")[:2]))}</figcaption></figure>\n')
    small.unlink()
FW, FH = PAD * 2 + 4 * PW + 3 * G, TOP + 2 * (PH + LAB) + G + PAD
CSS_P = f'''h1{{position:absolute;left:{PAD}px;top:30px;margin:0;font:600 24px/36px {MONO};letter-spacing:.03em;color:#FFE83A}}
figure{{position:absolute;margin:0;width:{PW}px}}
figure img{{display:block}}
figcaption{{font:500 18px/{LAB}px {MONO};color:#CFC8BA}}
'''
key, var = f'{SCOPE}-phone-check', 'tiktok-ui-360'
name = f'{key}-{var}.html'
(DST / name).write_text(page('Blake EP01 opening · phone check', 'The 8 key frames of the Blake EP01 opening at phone size (360x640 each) under a TikTok interface mock with safe-zone guides.', FW, FH,
                             f'<h1 data-component-id="phone-check-title">Проверка на телефоне · 360 px · интерфейс TikTok и безопасная зона</h1>\n{cells}', CSS_P), encoding='utf-8')
sections.append({'title': 'Phone check · 8 frames under the TikTok interface', 'key': key, 'description': 'All 8 key frames at phone size (360x640) with the TikTok interface mock and safe-zone guides.',
                 'variations': [{'title': 'TikTok interface, 360 px', 'key': var, 'html_link': name, 'is_recommended': True}]})

plan = {
    'title': 'Blake EP01 · opening 0–11 s · storyboard (8 key frames, 9:16)',
    'summary': ('One continuous authored scene, rendered from a single deterministic HTML source (R(t)): a desk under a lamp, a black marker scrawls '
                '"I HATE STUDYING." across a bubble answer sheet, a red pen grades it A+, more graded papers and stamped exam books land toward the viewer, '
                'and the hand-written "I" is dragged through every one of them. Each screen is the exact 1080x1920 Playwright render of one key time '
                '(0.00, 1.50, 2.30, 3.55, 5.40, 7.30, 8.90, 10.80 s) with the director\'s Russian caption under it; the last screen checks all frames at phone size '
                'under a TikTok interface. One direction, one theme (the product has no light/dark variants); every section has a single recommended variation.'),
    'sections': sections,
}
(DST / 'design-plan.json').write_text(json.dumps(plan, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
print('written', len(sections), 'pages +', DST / 'design-plan.json')
