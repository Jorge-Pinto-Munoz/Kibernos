#!/usr/bin/env python3
"""Video 30 s con motion graphics (HTML->frames con Playwright) + audios ElevenLabs. Uso: python3 build_motion.py [--fps 30] [--preview]"""
import json, subprocess, os, re, sys
H=os.path.dirname(os.path.abspath(__file__)); os.chdir(H)
FPS=30; PREVIEW='--preview' in sys.argv
M=json.load(open('mapping_motion.json')); os.makedirs('_tmp',exist_ok=True)
def dur(p): return float(subprocess.check_output(['ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0',p]).strip())
def silences(p,d=0.2):
    o=subprocess.run(['ffmpeg','-i',p,'-af',f'silencedetect=n=-35dB:d={d}','-f','null','-'],capture_output=True,text=True).stderr
    s=[float(x) for x in re.findall(r'silence_start: ([\d.]+)',o)]; e=[float(x) for x in re.findall(r'silence_end: ([\d.]+)',o)]
    return list(zip(s,e+[None]*(len(s)-len(e))))
def syl(w):
    w=re.sub(r'[^a-záéíóúüñ]','',w.lower()); return max(1,len(re.findall(r'[aeiouáéíóú]+',w)))
def words_timing(text,audio,t0):
    D=dur(audio); sil=silences(audio); end=D
    inner=[]
    for s,e in sil:
        if e is None or e>=D-0.05: end=min(end,s)   # silencio final
        else: inner.append((s,e))
    ws=text.split(); w_syl=[syl(w) for w in ws]; tot=sum(w_syl)
    # eje de habla: sin los silencios internos
    speech=end-sum(e-s for s,e in inner)
    def real(x):  # x en eje de habla -> tiempo real
        t=x
        for s,e in inner:
            if t>=s: t+=e-s
        return t
    out=[];acc=0
    for w,n in zip(ws,w_syl):
        a=acc/tot*speech; b=(acc+n)/tot*speech; acc+=n
        out.append({'w':w,'t0':t0+real(a),'t1':t0+real(b)})
    return out,t0+end
cur=0.2; scenes=[]; caps=[]; audio=[]
for it in M['items']:
    st=cur
    if it.get('audio'):
        D=dur(it['audio']); words,send=words_timing(it['texto'],it['audio'],st+0.1)
        audio.append({'file':it['audio'],'start':st+0.1})
        caps.append({'start':st+0.05,'end':send+0.15,'words':words})
        cur=st+0.1+D+M['gap']
    else: cur=st+it['beat']
    scenes.append({'id':it['scene'],'start':st,'end':cur})
cur+=M['hold_final']; scenes[-1]['end']=cur
TL={'scenes':scenes,'caps':caps,'total':cur,'audio':audio}
json.dump(TL,open('_tmp/timeline.json','w'),ensure_ascii=False,indent=1)
print('duración total',round(cur,2))
# --- frames
from playwright.sync_api import sync_playwright
N=int(cur*FPS)
if PREVIEW: pts=[0.8,3,6,8,10,13,15,19,22,26,28.5]
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=next(iter(__import__('glob').glob('/opt/pw-browsers/chromium*/chrome-linux*/chrome')+['/opt/pw-browsers/chromium']))); pg=b.new_page(viewport={'width':1080,'height':1920})
    pg.goto('file://'+H+'/motion/index.html'); pg.evaluate('document.fonts.ready'); pg.wait_for_timeout(400)
    pg.evaluate('t=>setTimeline(t)',TL)
    if PREVIEW:
        os.makedirs('_tmp/prev',exist_ok=True)
        for i,t in enumerate(pts):
            pg.evaluate('t=>setT(t)',t); pg.screenshot(path=f'_tmp/prev/p{i:02d}_{t}.png')
        sys.exit()
    ff=subprocess.Popen(['ffmpeg','-y','-v','error','-f','image2pipe','-framerate',str(FPS),'-c:v','mjpeg','-i','-','-c:v','libx264','-crf','17','-pix_fmt','yuv420p','_tmp/mv.mp4'],stdin=subprocess.PIPE)
    for i in range(N):
        pg.evaluate('t=>setT(t)',i/FPS); ff.stdin.write(pg.screenshot(type='jpeg',quality=92))
    ff.stdin.close(); ff.wait(); b.close()
# --- audio
ins=[];fl=[]
for i,a in enumerate(audio):
    ins+=['-i',a['file']]; ms=int(a['start']*1000); fl.append(f'[{i}:a]adelay={ms}|{ms},apad[a{i}]')
mix=''.join(f'[a{i}]' for i in range(len(audio)))
fl.append(f'{mix}amix=inputs={len(audio)}:duration=longest:normalize=0,atrim=0:{cur:.3f},loudnorm=I=-16:TP=-1.5:LRA=11[aout]')
subprocess.check_call(['ffmpeg','-y','-v','error']+ins+['-filter_complex',';'.join(fl),'-map','[aout]','-c:a','aac','-b:a','160k','_tmp/mix.m4a'])
subprocess.check_call(['ffmpeg','-y','-v','error','-i','_tmp/mv.mp4','-i','_tmp/mix.m4a','-c:v','copy','-c:a','copy','-shortest','-movflags','+faststart','Kibernum-30s_vertical_v2.mp4'])
print('OK',dur('Kibernum-30s_vertical_v2.mp4'))
