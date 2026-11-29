"""Run command and sample sum of RSS for its process tree (shared pages may double-count).
Usage: python tools/measure_run.py metrics.json COMMAND [ARGS...]
"""
import json, os, subprocess, sys, time
from pathlib import Path

def tree_rss(pid):
    seen=set();total=0;pending=[pid]
    while pending:
        p=pending.pop()
        if p in seen:continue
        seen.add(p)
        try:
            status=Path(f'/proc/{p}/status').read_text()
            for line in status.splitlines():
                if line.startswith('VmRSS:'):total+=int(line.split()[1])*1024
            pending.extend(map(int,Path(f'/proc/{p}/task/{p}/children').read_text().split()))
        except (FileNotFoundError,ProcessLookupError,PermissionError):pass
    return total

def main():
    out=Path(sys.argv[1]);cmd=sys.argv[2:]
    if out.exists():raise SystemExit('Refusing to overwrite metrics')
    start=time.monotonic();p=subprocess.Popen(cmd);peak=0
    while p.poll() is None:
        peak=max(peak,tree_rss(p.pid));time.sleep(.05)
    result={'command':cmd,'seconds':time.monotonic()-start,'peak_tree_rss_sampled_bytes':peak,
            'memory_method':'sum /proc tree VmRSS at 50ms; includes shared-page double counting; sampled lower bound for short peaks',
            'exit_code':p.returncode}
    out.write_text(json.dumps(result,indent=2));print(json.dumps(result))
    raise SystemExit(p.returncode)
if __name__=='__main__':main()
