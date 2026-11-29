"""Decode and validate encoded video without importing browser/font state."""
import json, subprocess

def probe(path,n,width,height,fps=30):
    r=subprocess.run(['ffprobe','-v','error','-count_frames','-select_streams','v:0',
        '-show_entries','stream=width,height,nb_read_frames,r_frame_rate,duration',
        '-of','json',str(path)],capture_output=True,text=True,check=True)
    stream=json.loads(r.stdout)['streams'][0]
    num,den=map(int,stream['r_frame_rate'].split('/'))
    if (stream['width'],stream['height'],int(stream['nb_read_frames']))!=(width,height,n) or abs(num/den-fps)>1e-8:
        raise ValueError('Invalid encoded video: '+r.stdout)
    subprocess.run(['ffmpeg','-v','error','-i',str(path),'-f','null','-'],check=True,capture_output=True)
    return stream
