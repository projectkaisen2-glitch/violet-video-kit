// Technical fixture only: not an approved artistic scene.
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {codeToHtml} from 'shiki';
const [castPath='experiments/pipeline/work/record-02/terminal.json',out='experiments/pipeline/out/diagnostic'] = process.argv.slice(2);
await mkdir(out,{recursive:true});
const gsap=await readFile('node_modules/gsap/dist/gsap.min.js','utf8');
const lottie=await readFile('node_modules/lottie-web/build/player/lottie_svg.min.js','utf8');
const runtime=await readFile('motion/runtime.js','utf8');
const code=await codeToHtml(await readFile('experiments/pipeline/example/after.py','utf8'),{lang:'python',theme:'dark-plus'});
// Original vector animation; no third-party animation assets.
const vector={v:'5.12.2',fr:30,ip:0,op:31,w:200,h:100,nm:'VIOLET authored progress',ddd:0,assets:[],layers:[{ddd:0,ind:1,ty:4,nm:'bar',sr:1,ks:{o:{a:0,k:100},r:{a:0,k:0},p:{a:1,k:[{i:{x:.667,y:1},o:{x:.333,y:0},t:0,s:[20,50,0],e:[180,50,0],to:[0,0,0],ti:[0,0,0]},{t:30,s:[180,50,0]}]},a:{a:0,k:[0,0,0]},s:{a:0,k:[100,100,100]}},ao:0,shapes:[{ty:'rc',d:1,s:{a:0,k:[20,20]},p:{a:0,k:[0,0]},r:{a:0,k:4},nm:'square'},{ty:'fl',c:{a:0,k:[.1,.8,.4,1]},o:{a:0,k:100},r:1,nm:'fill'}],ip:0,op:31,st:0,bm:0}]};
await writeFile('experiments/pipeline/authored-lottie.json',JSON.stringify(vector,null,2));
const cast=JSON.parse(await readFile(castPath,'utf8'));
const page=`<!doctype html><meta charset="utf-8"><style>
*{box-sizing:border-box}body{margin:0;background:#20232a;color:#eee;font-family:'DejaVu Sans';overflow:hidden}main{padding:48px;width:100%;height:100vh;background:#252526}article{position:relative;padding:30px;background:#1e1e1e;border:1px solid #666;box-shadow:0 12px 30px #1118}pre{margin:0;font-size:30px;line-height:1.5;font-family:'DejaVu Sans Mono'}#term{font-size:16px;height:340px;overflow:hidden}#vector{width:200px;height:100px}#cursor{position:absolute;top:80px;left:20px;width:14px;height:24px;background:#ffe600}#highlight{position:absolute;left:30px;top:75px;width:700px;height:45px;border:2px solid #ffe600;pointer-events:none}.thin{height:1px;background:#9ac;margin-top:8px;width:80%}.small{font-size:18px;color:#aab}#typed{height:30px}
</style><main><article id="win">${code}<div id="highlight"></div><div id="cursor"></div><div id="typed"></div><div class="small">technical fixture · 0123456789 · thin lines</div><div class="thin"></div><div id="vector"></div><pre id="term"></pre></article></main>
<script>${gsap}</script><script>${lottie}</script><script>${runtime}</script><script>
(async()=>{const s=VioletMotion.scene();const $=id=>document.getElementById(id);
s.window($('win'),{start:.1,duration:.45});s.cursor($('cursor'),{start:.2,duration:.6,from:[0,0],to:[600,100]});s.highlight($('highlight'),{start:.15});s.text($('typed'),'return 0',{start:.2,duration:.6});
s.layer(await VioletMotion.lottieLayer($('vector'),${JSON.stringify(vector)}));
s.layer(VioletMotion.terminalLayer($('term'),${JSON.stringify(cast)},[[0,0],[1,${cast.frames.at(-1).t}]]));
window.R=t=>s.render(t);await VioletMotion.ready(R);
})().catch(e=>{window.BOOT_ERROR=String(e);throw e});</script>`;
await writeFile(out+'/fixture.html',page);
