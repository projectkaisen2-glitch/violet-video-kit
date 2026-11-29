#!/usr/bin/env bash
# All output is produced by real commands. No fabricated terminal output.
set -euo pipefail
here=$(cd "$(dirname "$0")" && pwd)
project=$(cd "$here/../.." && pwd)
out=${1:?Give a NEW absolute output directory}
mkdir "$out"
cp "$here/example/unittest_example.py" "$out/test_average.py"
cat > "$out/session.sh" <<SCRIPT
set -euo pipefail
cd '$out'
cp '$here/example/before.py' average.py
printf '\\$ python -m unittest -v\\n'
set +e
python -m unittest -v
status=\$?
set -e
[ "\$status" -eq 1 ]
sleep .3
cp '$here/example/after.py' average.py
printf '\\n\\$ cat average.py\\n'
cat average.py
sleep .3
printf '\\n\\$ python -m unittest -v\\n'
python -m unittest -v
SCRIPT
ASCIINEMA_CONFIG_HOME="$out/config" "$project/.venv-violet/bin/asciinema" rec --quiet --overwrite --cols 80 --rows 20 --command "bash '$out/session.sh'" "$out/session.cast"
"$project/.venv-violet/bin/python" "$project/tools/cast_prepare.py" "$out/session.cast" "$out/terminal.json"
