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
AL={a['linea']:a for a in json.load(open('alineacion.json'))}   # frase -> audio + tiempos por palabra (tools/alinear.py)
ORDER=[(1,'hero'),(2,'expl'),(3,'sel'),(4,'age'),(5,'dis'),(6,'end')]
HERO_SILENT=M.get('hero_sin_voz',3.4); OFF=0.15; TAIL=0.25; GAP=M.get('gap',0.05)
def cue(a,pref,k='t0'):
    for w in a['palabras']:
        if w['w'].lower().strip('¡¿,.…!?:;').startswith(pref): return OFF+w[k]
    raise SystemExit('no encuentro la palabra '+pref+' en la frase '+str(a['linea']))
CUEDEF={'expl':{'val':('validados','t0'),'proy':('proyectos','t0')},
 'sel':{'tag':('etiqueta','t1'),'fav':('favoritos','t1')},
 'age':{'entrev':('entrevista','t1'),'min':('minutos','t1'),'facil':('f\u00e1cil','t1')},
 'dis':{'set':('setenta','t0'),'prim':('primer','t0')},
 'end':{'ya':('ya','t0'),'res':('resultados','t0'),'kib':('kibernum','t0'),'t1':('el','t0'),'t2':('sigue','t0')}}
cur=0.2; scenes=[]; caps=[]; audio=[]; cues={}
for n,sid in ORDER:
    st=cur; a=AL.get(n)
    if a:
        audio.append({'file':a['audio'],'start':st+OFF})
        ws=[{'w':w['w'],'t0':st+OFF+w['t0'],'t1':st+OFF+w['t1']} for w in a['palabras']]
        caps.append({'start':st+0.05,'end':st+OFF+a['palabras'][-1]['t1']+0.2,'words':ws})
        cur=st+OFF+a['dur']+TAIL+GAP
        if sid in CUEDEF: cues[sid]={k:cue(a,*v) for k,v in CUEDEF[sid].items()}
    else:
        cur=st+(HERO_SILENT if sid=='hero' else 4.0)
    scenes.append({'id':sid,'start':st,'end':cur})
cur=cur+M.get('cierre',1.6); scenes[-1]['end']=cur
TL={'scenes':scenes,'caps':caps,'total':cur,'audio':audio,'cues':cues}
json.dump(TL,open('_tmp/timeline.json','w'),ensure_ascii=False,indent=1)
print('duración total',round(cur,2))
# --- fotogramas de las grabaciones de pantalla
for c,f in (('c02','c02_explorar'),('c04','c04_agenda'),('c03','c03_seleccion_comparar')):
    d=f'_tmp/fr15/{c}'
    if not os.path.isdir(d) or os.path.getsize(d+'/0001.jpg')<60000:
        os.makedirs(d,exist_ok=True); subprocess.check_call(['ffmpeg','-y','-v','error','-i',f'clips/{f}.mp4','-vf','fps=15,scale=720:-2','-q:v','3',f'{d}/%04d.jpg'])
# --- frames
from playwright.sync_api import sync_playwright
N=int(cur*FPS)
if PREVIEW: pts=[1.5,5,7,9.3,10.5,12,13.5,15,16.5,18,20,22,23.5,25,27,29.5]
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
# --- audio: voz + música de fondo con ducking
MUS=M.get('musica')
ins=[];fl=[]
for i,a in enumerate(audio):
    ins+=['-i',a['file']]; ms=int(a['start']*1000); fl.append(f'[{i}:a]adelay={ms}|{ms},apad[a{i}]')
n=len(audio); mix=''.join(f'[a{i}]' for i in range(n))
fl.append(f'{mix}amix=inputs={n}:duration=longest:normalize=0,atrim=0:{cur:.3f},aformat=sample_rates=48000:channel_layouts=stereo,loudnorm=I=-16:TP=-2:LRA=7,asplit=2[vo][vsc]')
if MUS:
    ins+=['-i',MUS]
    fl.append(f'[{n}:a]atrim=0:{cur:.3f},asetpts=PTS-STARTPTS,volume={M.get("musica_db",-9)}dB,afade=t=in:d=0.6,afade=t=out:st={cur-2.6:.2f}:d=2.6[m]')
    fl.append('[m][vsc]sidechaincompress=threshold=0.02:ratio=8:attack=15:release=450:makeup=1[md]')
    fl.append(f'[vo][md]amix=inputs=2:duration=longest:normalize=0,alimiter=limit=0.89,apad,atrim=0:{cur:.3f}[aout]')
else: fl.append('[vo]anull[aout]')
subprocess.check_call(['ffmpeg','-y','-v','error']+ins+['-filter_complex',';'.join(fl),'-map','[aout]','-c:a','aac','-b:a','192k','_tmp/mix.m4a'])
subprocess.check_call(['ffmpeg','-y','-v','error','-i','_tmp/mv.mp4','-i','_tmp/mix.m4a','-c:v','copy','-c:a','copy','-shortest','-movflags','+faststart','Kibernum-33s_vertical_v6.mp4'])
print('OK',dur('Kibernum-33s_vertical_v6.mp4'))
