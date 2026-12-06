"""build.py — assembles the editable sources into one page: scene.html
   head.html (CSS, fonts, ink filters) + letters.js (stroke lettering) + builders.js (documents, props)
   + scene.js (timing table, layout, camera, R(t)).
   Run:  python build.py      Then open scene.html?t=<seconds>  (add &ui=1 for the TikTok overlay)."""
from pathlib import Path
H = Path(__file__).resolve().parent
parts = [(H / 'head.html').read_text(encoding='utf-8'), '<div id="stage" data-component-id="blake-ep01-open-stage" aria-label="Blake EP01 opening scene"></div>\n']
for js in ('letters.js', 'builders.js', 'scene.js'):
    parts.append(f'<script>\n/* ---- {js} ---- */\n{(H / js).read_text(encoding="utf-8")}\n</script>\n')
parts.append('</body>\n</html>\n')
(H / 'scene.html').write_text(''.join(parts), encoding='utf-8')
print('built', H / 'scene.html')
