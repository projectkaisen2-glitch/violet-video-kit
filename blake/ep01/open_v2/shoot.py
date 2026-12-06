#!/usr/bin/env python3
"""Shooter for blake/ep01/open_v2 (concept "The A inside HATE").

  ~/.violet-venv/bin/python shoot.py             # -> out/k1.png, out/k2.png (1080x1920), out/pair.jpg, out/pair_phone_ui.jpg
  ~/.violet-venv/bin/python shoot.py --master    # the same frames at 1440x2560 -> out/master/
  options: --n 24 (samples per frame, default from params.js)   --only k2   --dsf 0.5 (quick half-size look)   --project (print screen boxes, no render)

The scene is real 3D (three.js, vendored) in headless Chromium on software GL; no network is used.
Key times are read from the scene itself (KEYS in params.js).
"""
import sys as _s;from pathlib import Path as _P;_s.path.insert(0,str(next(p for p in _P(__file__).resolve().parents if (p/'tools'/'violet_env.py').exists())/'tools'));from violet_env import settle,ARGS
import asyncio, json, subprocess, sys, time
from pathlib import Path
from playwright.async_api import async_playwright

HERE = Path(__file__).resolve().parent
A = sys.argv[1:]
opt = lambda k, d=None: (A[A.index(k) + 1] if k in A else d)
MASTER = '--master' in A
DSF = float(opt('--dsf', 4 / 3 if MASTER else 1))
N = int(opt('--n', 0))
ONLY = opt('--only')
OUT = HERE / 'out' / 'master' if MASTER else (HERE / 'out' if DSF == 1 else HERE / 'out' / 'quick')
W, H = 1080, 1920
# software WebGL2 in headless Chromium
GL = ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--enable-webgl']


async def main():
    subprocess.run([sys.executable, str(HERE / 'build.py')], check=True)
    OUT.mkdir(parents=True, exist_ok=True)
    async with async_playwright() as pw:
        b = await pw.chromium.launch(args=ARGS + GL)
        pg = await b.new_page(viewport={'width': W, 'height': H}, device_scale_factor=DSF)
        pg.on('pageerror', lambda e: print('PAGEERROR', e))
        pg.on('console', lambda m: print('CONSOLE', m.type, m.text) if m.type in ('error', 'warning') else None)
        await pg.goto((HERE / 'scene.html').as_uri())
        await pg.wait_for_function('window.READY===true', timeout=120000)
        keys = await pg.evaluate('KEYS')
        if '--project' in A:
            for name, t in keys:
                print(name, json.dumps(await pg.evaluate(f'PROJECT({t})')))
            await b.close(); return
        for name, t in keys:
            if ONLY and name != ONLY:
                continue
            t0 = time.time()
            await pg.evaluate(f'R({t},{N})')
            await settle(pg)
            await pg.screenshot(path=str(OUT / f'{name}.png'), clip={'x': 0, 'y': 0, 'width': W, 'height': H})
            print(f'{name}  t={t:.2f}s  {time.time() - t0:.1f}s  -> {OUT / (name + ".png")}')
        if DSF == 1 and not ONLY:
            await sheets(b, keys)
        await b.close()


async def sheets(b, keys):
    """pair.jpg: both frames side by side. pair_phone_ui.jpg: both at 360 px width under a simple TikTok interface mock (internal check)."""
    cap = {'k1': 'K1 · “I hate studying.”', 'k2': 'K2 · “But I got good grades.”'}
    fig = ''.join(f'<figure><img src="{(OUT / (n + ".png")).as_uri()}" width="540" height="960"><figcaption>{cap.get(n, n)} · {t:.2f} s</figcaption></figure>' for n, t in keys)
    html = ('<!doctype html><meta charset="utf-8"><style>html,body{margin:0;background:#0b0d10}#s{display:flex;gap:20px;padding:20px;width:max-content}figure{margin:0}img{display:block}'
            'figcaption{font:500 20px "Inter",sans-serif;color:#aeb6c0;padding:10px 0 0}</style><div id="s">' + fig + '</div>')
    await shot(b, html, OUT / 'pair.jpg')
    ui = ('<div class="ui"><div class="tabs"><span>Following</span><span class="on">For You</span></div>'
          '<div class="rail"><i class="av"></i><i></i><b>48.2K</b><i></i><b>1,204</b><i></i><b>9,871</b><i></i><b>Share</b><i class="disc"></i></div>'
          '<div class="cap"><strong>@blake</strong><p>I hate studying. But I got good grades. #study #college</p><p class="snd">♫ original sound - blake</p></div>'
          '<div class="nav"><span>Home</span><span>Friends</span><em>+</em><span>Inbox</span><span>Profile</span></div>'
          '<div class="safe"></div></div>')
    fig = ''.join(f'<figure><div class="ph"><img src="{(OUT / (n + ".png")).as_uri()}" width="360" height="640">{ui}</div><figcaption>{cap.get(n, n)} · 360 px</figcaption></figure>' for n, t in keys)
    css = ('html,body{margin:0;background:#0b0d10}#s{display:flex;gap:24px;padding:24px;width:max-content}figure{margin:0}img{display:block}'
           'figcaption{font:500 14px "Inter",sans-serif;color:#aeb6c0;padding:8px 0 0}.ph{position:relative;width:360px;height:640px;overflow:hidden}'
           '.ui{position:absolute;inset:0;font:600 12px "Inter",sans-serif;color:#fff}.tabs{position:absolute;top:44px;left:0;right:0;text-align:center;font-size:15px;opacity:.75}.tabs span{margin:0 9px}.tabs .on{opacity:1;border-bottom:2px solid #fff;padding-bottom:4px}'
           '.rail{position:absolute;right:8px;top:330px;width:44px;text-align:center}.rail i{display:block;width:34px;height:34px;margin:10px auto 3px;border-radius:50%;background:rgba(255,255,255,.92)}.rail i.av{width:42px;height:42px;background:#888;border:1.5px solid #fff}.rail i.disc{background:#333;border:6px solid #111}.rail b{display:block;font-size:10.5px;font-weight:600}'
           '.cap{position:absolute;left:12px;right:72px;bottom:66px;font-weight:400;font-size:13px;line-height:17px}.cap strong{font-size:14.5px}.cap p{margin:4px 0 0}'
           '.nav{position:absolute;left:0;right:0;bottom:0;height:52px;background:#000;display:flex;justify-content:space-around;align-items:center;font-size:10.5px}.nav em{font-style:normal;background:#fff;color:#000;border-radius:8px;padding:2px 13px;font-size:18px}'
           '.safe{position:absolute;left:20px;top:80px;width:280px;height:413.3px;border:1px dashed rgba(120,220,255,.55)}')
    await shot(b, f'<!doctype html><meta charset="utf-8"><style>{css}</style><div id="s">{fig}</div>', OUT / 'pair_phone_ui.jpg')


async def shot(b, html, dst):
    tmp = OUT / '_sheet.html'
    tmp.write_text(html, encoding='utf-8')
    p2 = await b.new_page(viewport={'width': 1200, 'height': 800})
    await p2.goto(tmp.as_uri())
    await p2.evaluate('Promise.all([...document.images].map(i=>i.decode()))')
    await settle(p2)
    await p2.locator('#s').screenshot(path=str(dst), type='jpeg', quality=92)
    await p2.close()
    tmp.unlink()


asyncio.run(main())
