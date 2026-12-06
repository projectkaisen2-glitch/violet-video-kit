#!/usr/bin/env python3
"""Storyboard shooter for blake/ep01/open.

  ~/.violet-venv/bin/python build.py     # head.html + letters.js + builders.js + scene.js -> scene.html
  ~/.violet-venv/bin/python shoot.py     # -> out/k1..k8.png, out/k1_ui..k8_ui.png, out/sheet.jpg, out/sheet_ui_phone.jpg
  ~/.violet-venv/bin/python shoot.py --master   # same frames at 1440x2560 (device scale 4/3) -> out/master/

The key-frame times are read from the scene itself (KEYS in scene.js).
k*.png      clean frame, 1080x1920
k*_ui.png   the same frame under a TikTok interface mock with thin safe-zone guides
sheet.jpg            the 8 clean frames in one row
sheet_ui_phone.jpg   the 8 interface frames in one row, 360 px wide each (how it looks on a phone)
"""
import sys as _s;from pathlib import Path as _P;_s.path.insert(0,str(next(p for p in _P(__file__).resolve().parents if (p/'tools'/'violet_env.py').exists())/'tools'));from violet_env import settle,ARGS
import asyncio, subprocess, sys
from pathlib import Path
from playwright.async_api import async_playwright

HERE = Path(__file__).resolve().parent
MASTER = '--master' in sys.argv
OUT = HERE / 'out' / 'master' if MASTER else HERE / 'out'
W, H = 1080, 1920


async def stable_shot(pg, path=None, **kw):
    """Screenshot until two shots in a row are identical: the big paper layers are rastered in tiles,
    and a shot taken too early can miss some of them."""
    prev = None
    for _ in range(14):
        cur = await pg.screenshot(**kw)
        if cur == prev:
            break
        prev = cur
    if path:
        Path(path).write_bytes(cur)
    return cur


async def main():
    subprocess.run([sys.executable, str(HERE / 'build.py')], check=True)
    OUT.mkdir(parents=True, exist_ok=True)
    async with async_playwright() as pw:
        b = await pw.chromium.launch(args=ARGS)
        pg = await b.new_page(viewport={'width': W, 'height': H}, device_scale_factor=4 / 3 if MASTER else 1)
        pg.on('pageerror', lambda e: print('PAGEERROR', e))
        url = (HERE / 'scene.html').as_uri()
        await pg.goto(url + '?t=0')
        await pg.wait_for_function('window.READY===true', timeout=60000)
        keys = await pg.evaluate('KEYS')
        for name, t in keys:
            # every key frame is shot from a fresh load of scene.html?t=..., so a frame never depends on the
            # frame shot before it (the browser may keep tiles rastered for the previous camera position)
            await pg.goto(f'{url}?t={t}')
            await pg.wait_for_function('window.READY===true', timeout=60000)
            await pg.evaluate('document.fonts.ready')
            for ui in (False, True):
                await pg.evaluate(f'setUI({"true" if ui else "false"})')
                await settle(pg)
                await stable_shot(pg, OUT / f'{name}{"_ui" if ui else ""}.png')
            print(f'{name}  t={t:5.2f}s')

        # contact sheets: the PNGs laid out by the browser, no extra image library needed
        async def sheet(dst, suffix, fw, label):
            fh = round(fw * H / W)
            cells = ''.join(
                f'<figure><img src="{(OUT / (n + suffix + ".png")).as_uri()}" width="{fw}" height="{fh}">'
                f'<figcaption>{n.upper()} · {t:.2f} s</figcaption></figure>' for n, t in keys)
            html = (f'<!doctype html><meta charset="utf-8"><style>html,body{{margin:0;background:#141210}}'
                    f'#s{{display:flex;gap:{label}px;padding:{label}px;width:max-content}}figure{{margin:0}}img{{display:block}}'
                    f'figcaption{{font:500 {max(13, fw // 22)}px "IBM Plex Mono",monospace;color:#cfc8ba;padding:8px 0 0}}</style><div id="s">{cells}</div>')
            tmp = OUT / '_sheet.html'
            tmp.write_text(html, encoding='utf-8')
            p2 = await b.new_page(viewport={'width': 1200, 'height': 800})
            await p2.goto(tmp.as_uri())
            await p2.evaluate('Promise.all([...document.images].map(i=>i.decode()))')
            await settle(p2)
            await p2.locator('#s').screenshot(path=str(dst), type='jpeg', quality=90)
            await p2.close()
            tmp.unlink()

        await sheet(OUT / 'sheet.jpg', '', 540, 16)
        await sheet(OUT / 'sheet_ui_phone.jpg', '_ui', 360, 12)
        await b.close()
    print('written to', OUT)


asyncio.run(main())
