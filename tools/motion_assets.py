"""Optional, fully offline runtime injection for editorial build.py.
VIOLET_MOTION=1 enables GSAP + Lottie + VioletMotion. Source scenes retain R(t).
"""
import os
from pathlib import Path

def runtime_scripts(root):
    if os.environ.get('VIOLET_MOTION')!='1':return ''
    root=Path(root)
    paths=['node_modules/gsap/dist/gsap.min.js','node_modules/lottie-web/build/player/lottie_svg.min.js','motion/runtime.js']
    for path in paths:
        if not (root/path).is_file():raise FileNotFoundError('Run npm ci --ignore-scripts: '+str(root/path))
    return ''.join('<script>'+ (root/path).read_text().replace('</script','<\\/script')+'</script>' for path in paths)
