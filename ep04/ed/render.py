"""Compatible editorial entry point; shared JPEG/PNG renderer (default JPEG 93)."""
import sys
from pathlib import Path
ROOT = next(p for p in Path(__file__).resolve().parents if (p/'tools/violet_env.py').exists())
sys.path.insert(0, str(ROOT/'tools'))
from render_frames import main
if __name__ == '__main__':
    main(scene_dir=Path(__file__).resolve().parent)
