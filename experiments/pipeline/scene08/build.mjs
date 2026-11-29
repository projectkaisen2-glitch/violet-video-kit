// Build all code states with Shiki before rendering. No highlighter in R(t).
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {resolve} from 'node:path';
import {codeToHtml} from 'shiki';
const base='experiments/pipeline/scene08',out=base+'/out/build-v1';
const cfg=JSON.parse(await readFile(out+'/config.json','utf8'));
const cast=JSON.parse(await readFile(base+'/work/recording/terminal.json','utf8'));
const failure=cast.frames.find(f=>f.html.includes('FAILED'));
if(!failure)throw new Error('Real failure not recorded');
const strip=s=>s.replace(/<[^>]*>/g,'').trim();
const lines=failure.html.split('\n');while(lines.length && !strip(lines.at(-1)))lines.pop();
const terminal=lines.slice(-10).map(line=>`<div class="term-line ${strip(line).includes('ZeroDivisionError')?'exception':''}">${line}</div>`).join('');
if(!terminal.includes('ZeroDivisionError'))throw new Error('Failure viewport misses error');
const before=await readFile('experiments/pipeline/example/before.py','utf8');
const originalLines=before.trimEnd().split('\n');
const guard='    if not values:\n';const ret='        return 0\n';
const states=[];const sources=[];
for(let n=0;n<=guard.length+ret.length;n++){
 const prefix=(guard+ret).slice(0,n);
 const source=originalLines[0]+'\n'+prefix+(prefix && !prefix.endsWith('\n')?'\n':'')+originalLines.slice(1).join('\n');
 sources.push(source);states.push(await codeToHtml(source,{lang:'python',theme:'dark-plus'}));
}
const assets={config:cfg,states,sources,guardLength:guard.length,returnLength:ret.length,
 actualValues:JSON.parse(await readFile(base+'/work/recording/values.json','utf8')),
 castFailureTime:failure.t};
const css=await readFile(base+'/style.css','utf8');const scene=await readFile(base+'/scene.js','utf8');
const gsap=await readFile('node_modules/gsap/dist/gsap.min.js','utf8');
const runtime=await readFile('motion/runtime.js','utf8');
const fontPaths=[['Inter','Inter-Regular.otf','400'],['Inter','Inter-SemiBold.otf','600'],['CodeMono','DejaVuSansMono.ttf','400']];
let fonts='';for(const [family,file,weight] of fontPaths){fonts+=`@font-face{font-family:'${family}';font-weight:${weight};src:url(data:font/ttf;base64,${(await readFile('fontpack/fonts/'+file)).toString('base64')})}`;}
const html=`<!doctype html><html><head><meta charset="utf-8"><title>VIOLET — empty-input guard</title><style>${fonts}${css}</style></head><body>
<div id="stage"><section class="editor" id="editor">
<div class="titlebar"><div class="menus"><span>File</span><span>Edit</span><span>View</span><span>Run</span><span>Terminal</span></div><span class="document-title">average.py — example — Code</span><span class="window-buttons">− □ ×</span></div>
<aside class="activity"><svg viewBox="0 0 24 24" fill="none" stroke="#ddd" stroke-width="1.4"><path d="M8 2h9l4 4v15H8z M8 2v4h13 M4 5H2v17h14"/></svg><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4"><circle cx="10" cy="10" r="7"/><path d="m15 15 7 7"/></svg><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4"><circle cx="6" cy="5" r="2"/><circle cx="18" cy="7" r="2"/><circle cx="6" cy="20" r="2"/><path d="M6 7v11 M6 14c10 0 12-1 12-5"/></svg></aside>
<aside class="explorer"><div class="explorer-title">EXPLORER</div><div class="folder">⌄ EXAMPLE</div><div class="file active"><span class="py">py</span>average.py</div><div class="file"><span class="py">py</span>test_average.py</div></aside>
<div class="main"><div class="tabs"><div class="tab active"><span class="py">py</span>average.py<span id="dirty" class="dirty"></span><span class="close">×</span></div><div class="tab"><span class="py">py</span>test_average.py</div></div><div class="breadcrumbs">example › average.py › average</div>
<div class="code-area" id="codeArea"><div class="source" id="source"></div><div id="caret" class="code-caret"></div><div class="inspect" id="inspect"><div>values <span class="value">= []</span></div><div>len(values) <span class="number">= 0</span></div></div><div class="peek"><div class="peek-label">test_average.py › test_empty</div><pre>self.assertEqual(<span class="call">average</span>(<span class="empty-arg" id="emptyArg">[]</span>), 0)</pre></div></div>
<div class="terminal" id="terminal"><div class="panel-tabs"><span>PROBLEMS</span><span>OUTPUT</span><span>DEBUG CONSOLE</span><span class="selected">TERMINAL</span><span class="panel-tools">＋ ⋯</span></div><div class="command">$ python -m unittest -v</div><div class="terminal-body" id="terminalBody">${terminal}</div></div></div>
<div class="status"><span>Python 3.14</span><span class="saved-icon" id="saved">Saved</span><span class="right"><span id="position">Ln 2, Col 5</span><span>Spaces: 4</span><span>UTF-8</span><span>Python</span></span></div>
<div class="outline" id="denomOutline"></div><div class="outline empty-mark" id="emptyOutline"></div><div class="outline exception-mark" id="errorOutline"></div>
</section><div class="cursor" id="cursor"><svg viewBox="0 0 28 38"><path d="M3 2L23 22L14 23L19 34L14 36L9 25L3 32Z" fill="white" stroke="#111" stroke-width="2" stroke-linejoin="round"/></svg></div></div>
<script>${gsap}</script><script>${runtime}</script><script>window.SCENE_DATA=${JSON.stringify(assets).replaceAll('</script','<\\/script')};</script><script>${scene}</script></body></html>`;
await writeFile(out+'/scene.html',html);await writeFile(out+'/source-states.json',JSON.stringify(sources,null,2));
console.log(out+'/scene.html');
