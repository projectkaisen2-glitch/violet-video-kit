#!/usr/bin/env bash
# Project-only setup; leaves ~/.violet-venv and video-studio Kokoro untouched.
set -euo pipefail
cd "$(dirname "$0")/.."
python3 -m venv .venv-violet
.venv-violet/bin/python -m pip install -r requirements-render.lock
npm ci --ignore-scripts
.venv-violet/bin/python -m playwright install chromium
printf '%s\n' 'Ready: .venv-violet/bin/python tools/render_frames.py --help'
