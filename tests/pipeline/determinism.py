"""Pixel assertions after forward/back/random seeks, idle wall time and fresh pages."""
import asyncio, hashlib, json, os, random, sys
import cv2, numpy as np
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[2]/'tools'))
from violet_env import ARGS,settle
from playwright.async_api import async_playwright
async def main():
    path=Path(sys.argv[1]).resolve();report={}
    async with async_playwright() as pw:
        browser=await pw.chromium.launch(args=ARGS)
        for fmt in ('h','v'):
            errors=[]
            async def new():
                pg=await browser.new_page(viewport={'width':1920,'height':1080} if fmt=='h' else {'width':1080,'height':1920})
                pg.on('pageerror',lambda e:errors.append(str(e)))
                await pg.goto(path.as_uri()+'?fmt='+fmt)
                await pg.wait_for_function('window.READY===true',timeout=30000)
                return pg
            pg=await new();times=[0,.1,.15,.2,.3,.45,.55,.8,1,1.2];base={}
            async def shot(pg,t):
                await pg.evaluate('(t)=>R(t)',t);await settle(pg)
                return hashlib.sha256(await pg.screenshot()).hexdigest()
            vector_hashes=[]
            for t in times:
                base[t]=await shot(pg,t)
                pixels=cv2.imdecode(np.frombuffer(await pg.locator('#vector').screenshot(),np.uint8),cv2.IMREAD_COLOR)
                green=(pixels[:,:,1].astype(int)>pixels[:,:,0].astype(int)+60)&(pixels[:,:,1].astype(int)>pixels[:,:,2].astype(int)+60)
                if t>=.55: assert green.sum()>100,f'Lottie must be visible at {t}: '+await pg.locator('#vector').inner_html()
                if .55<=t<=1:vector_hashes.append(hashlib.sha256(pixels.tobytes()).hexdigest())
            assert len(set(vector_hashes))>=3,'Lottie geometry must change with time'
            order=times[::-1]+times*2;random.Random(17).shuffle(order)
            for t in order:
                assert await shot(pg,t)==base[t],f'History-dependent frame: {fmt} {t}'
            # Let wall time pass; screenshot must not change without R(t).
            await pg.evaluate('R(.45)');await settle(pg);a=await pg.screenshot()
            await pg.wait_for_timeout(250);assert await pg.screenshot()==a,'Autoplay detected'
            await pg.close();fresh=await new()
            for t in reversed(times):assert await shot(fresh,t)==base[t],f'Fresh-page mismatch {t}'
            assert not errors,errors
            report[fmt]={'times':times,'random_checks':len(order),'fresh_page_checks':len(times),'idle_pass':True,'hashes':base}
            await fresh.close()
        await browser.close()
    print(json.dumps(report,indent=2))
asyncio.run(main())
