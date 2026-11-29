#!/usr/bin/env bash
# Render one EP04 piece on this machine, with voice.
# usage: bash ep04/ed/run.sh 01            -> out/EP04_b01_h.mp4 (long) + out/EP04_b01_v.mp4 (short)
#        bash ep04/ed/run.sh 00 h          (intro and finale 99 are long-video only)
#        bash ep04/ed/run.sh t1 v 05       (Short tail t1 drawn in block 05's style -> out/EP04_bt1_v_05.mp4)
#        bash ep04/ed/run.sh assemble      (long video + 8 Shorts -> out/final/, then everything for the owner -> ~/VIOLET_READY/EP04)
#        bash ep04/ed/run.sh deliver       (only the copy into ~/VIOLET_READY/EP04)
set -e
cd "$(dirname "$0")"
PY=${PY:-python3}
if [ "$1" = assemble ]; then bash assemble.sh && exec bash deliver.sh; fi
if [ "$1" = deliver ]; then exec bash deliver.sh; fi
B=$1; FMTS=${2:-"v h"}; TOOL=${3:-}
SUF=""; if [ -n "$TOOL" ]; then export VQ="&tool=$TOOL"; SUF="_$TOOL"; fi
$PY build.py $B
END=$($PY get_end.py $B)
for f in $FMTS; do
  m=long; [ $f = v ] && m=short
  FRAME_MODE=${VIOLET_FRAMES:-jpeg}
  HS=$($PY render.py $B 0 $END key.mp4 --fmt $f --mode $m --frames "$FRAME_MODE" --print-key)
  echo "piece $B $f END=$END render $HS"
  R=raw_${B}_${f}${SUF}_$HS.mp4
  $PY render.py $B 0 $END $R --fmt $f --mode $m --frames "$FRAME_MODE"
  $PY ../../tools/mux_voice.py "out/$R" "out/EP04_b${B}_${f}${SUF}.mp4" --voice "../voice_in/$B.wav" --start .35
done
# small preview sheet so the result can be checked remotely
for f in $FMTS; do
  ffmpeg -y -loglevel error -i out/EP04_b${B}_${f}${SUF}.mp4 -vf "fps=12/$END,scale=$([ $f = h ] && echo 480:270 || echo 216:384),tile=$([ $f = h ] && echo 4x3 || echo 6x2)" -frames:v 1 -q:v 4 out/sheet_b${B}_${f}${SUF}.jpg
done
echo "DONE $B$SUF"
