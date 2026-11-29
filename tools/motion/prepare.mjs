// Highlight once during build. Never import Shiki in a per-frame callback.
import {codeToHtml} from 'shiki';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {resolve,dirname} from 'node:path';
const [source, out, lang='python'] = process.argv.slice(2);
if (!source || !out) throw new Error('Usage: node tools/motion/prepare.mjs SOURCE OUT [LANG]');
await mkdir(dirname(resolve(out)),{recursive:true});
await writeFile(out,await codeToHtml(await readFile(source,'utf8'),{lang,theme:'dark-plus'}),{flag:'wx'});
