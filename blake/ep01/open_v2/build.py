#!/usr/bin/env python3
"""Packs the two candidate display fonts from fontpack/fonts/ into fonts.js (base64), so scene.js can read
the real glyph outlines without any network or file fetch. Run by shoot.py; rerun after changing fonts."""
import base64
from pathlib import Path
HERE = Path(__file__).resolve().parent
FONTS = next(p for p in HERE.parents if (p / 'fontpack' / 'fonts').is_dir()) / 'fontpack' / 'fonts'
SRC = {'InterDisplayBlack': 'InterDisplay-Black.otf', 'ArchivoBlack': 'ArchivoBlack-Regular.ttf'}
js = 'window.FONTS_B64={' + ','.join(f'{k}:"{base64.b64encode((FONTS / f).read_bytes()).decode()}"' for k, f in SRC.items()) + '};\n'
(HERE / 'fonts.js').write_text(js)
print('fonts.js', len(js) // 1024, 'KB')
