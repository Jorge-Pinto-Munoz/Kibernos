#!/usr/bin/env python3
"""Video de 1 minuto: UN audio de ElevenLabs (alineado con tools/alinear_pausas.py) + música + escenas con celular.
Uso: python3 build_motion.py [--preview]   ->  Kibernum-60s_vertical.mp4"""
import json, subprocess, os, re, sys, glob
H=os.path.dirname(os.path.abspath(__file__)); os.chdir(H)
FPS=30; PREVIEW='--preview' in sys.argv; OUTNAME='Kibernum-60s_vertical.mp4'
M=json.load(open('mapping_motion.json')); os.makedirs('_tmp',exist_ok=True)
AL=json.load(open('alineacion_completo.json')); AO=M.get('audio_offset',0.3); TOTAL=M.get('total',60.0)
def dur(p): return float(subprocess.check_output(['ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0',p]).strip())
LINES={l['linea']:l for l in AL['lineas']}
def clean(w): return re.sub(r'[¡¿,.…!?:;]','',w.lower())
def cue(line,pref,k='t0'):
    for w in LINES[line]['palabras']:
        if clean(w['w'])==pref: return AO+w[k]
    raise SystemExit(f'no encuentro "{pref}" en la frase {line}')
# escenas = rangos de frases; los cortes caen en mitad de cada pausa
SCENES=[('hero',[1]),('expl',[2]),('filt',[3]),('sel',[4]),('dwn',[5]),('age',[6,7]),('squad',[8]),('dis',[9]),('end',[10])]
CUEDEF={'hero':{'talento':(1,'talento','t0'),'min':(1,'minutos','t0'),'sem':(1,'semanas','t0')},
 'expl':{'val':(2,'validados','t0'),'proy':(2,'proyectos','t0')},
 'filt':{'tec':(3,'tecnología','t0'),'tval':(3,'tecnologías','t0'),'proy':(3,'proyectos','t0'),'disp':(3,'disponibilidad','t0')},
 'sel':{'tag':(4,'etiqueta','t1'),'fav':(4,'favoritos','t1')},
 'dwn':{'desc':(5,'descarga','t0'),'res':(5,'resumen','t0'),'cv':(5,'cv','t0'),'comp':(5,'compartir','t0')},
 'age':{'ag':(6,'agenda','t0'),'mn':(6,'minutos','t1'),'fa':(6,'fácil','t1'),'sn':(6,'sin','t0'),'cf':(7,'te','t0'),'hr':(7,'horarios','t1'),'iv':(7,'invitación','t0'),'tm':(7,'teams','t0')},
 'squad':{'mas':(8,'necesitas','t0'),'arma':(8,'arma','t0'),'perf':(8,'perfiles','t0')},
 'dis':{'lanz':(9,'lanzamiento','t0'),'set':(9,'setenta','t0'),'prim':(9,'primer','t0'),'segun':(9,'según','t0'),'seis':(9,'seis','t0')},
 'end':{'ya':(10,'ya','t0'),'res':(10,'resultados','t0'),'kib':(10,'kibernum','t0'),'t1':(10,'el','t0'),'t2':(10,'sigue','t0')}}
scenes=[]; prev_end=None
for i,(sid,ls) in enumerate(SCENES):
    first=LINES[ls[0]]; last=LINES[ls[-1]]
    start=0.0 if i==0 else (AO+LINES[SCENES[i-1][1][-1]]['t1']+AO+first['t0'])/2
    scenes.append({'id':sid,'start':start})
for i,s in enumerate(scenes): s['end']=scenes[i+1]['start'] if i+1<len(scenes) else TOTAL
cues={}
for s in scenes:
    c={k:cue(*v)-s['start'] for k,v in CUEDEF.get(s['id'],{}).items()}; c['dur']=s['end']-s['start']; cues[s['id']]=c
# subtítulos: por trozos (máx. 12 palabras)
caps=[[{'w':w['w'],'t0':AO+w['t0'],'t1':AO+w['t1']} for w in ln['palabras']] for ln in AL['lineas']]
caps_out=[]
for ws in caps:
    # separar por pausas audibles (>0.3 s) y volver a unir trozos cortos
    parts=[[ws[0]]]
    for i in range(1,len(ws)):
        (parts.append([ws[i]]) if ws[i]['t0']-ws[i-1]['t1']>0.3 else parts[-1].append(ws[i]))
    merged=[]
    for p in parts:
        if merged and (len(merged[-1])+len(p)<=12) and (len(merged[-1])<5 or len(p)<4): merged[-1]+=p
        else: merged.append(p)
    for p in merged: caps_out.append({'start':p[0]['t0']-0.05,'end':p[-1]['t1']+0.25,'words':p})
clips={}
for c in ('expl','filt','sel','dwn','age','squad','hero'):
    p=f'_tmp/fr30/{c}/marcas.json'
    if os.path.exists(p): clips[c]=json.load(open(p))
TL={'scenes':scenes,'caps':caps_out,'total':TOTAL,'audio':[{'file':AL['audio'],'start':AO}],'cues':cues,'clips':clips}
json.dump(TL,open('_tmp/timeline.json','w'),ensure_ascii=False,indent=1)
print('escenas',[(s['id'],round(s['start'],1),round(s['end'],1)) for s in scenes])
from playwright.sync_api import sync_playwright
N=int(TOTAL*FPS)
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=next(iter(glob.glob('/opt/pw-browsers/chromium*/chrome-linux*/chrome')+['/opt/pw-browsers/chromium']))); pg=b.new_page(viewport={'width':1080,'height':1920})
    pg.on('pageerror',lambda e:print('ERR',e))
    pg.goto('file://'+H+'/motion/index.html'); pg.evaluate('document.fonts.ready'); pg.wait_for_timeout(400)
    pg.evaluate('t=>setTimeline(t)',TL)
    if PREVIEW:
        pts=[float(x) for x in (sys.argv[sys.argv.index('--preview')+1].split(',') if len(sys.argv)>sys.argv.index('--preview')+1 else '5,9,14,20,26,34,38,43,48,52,56,59')]
        os.makedirs('_tmp/prev',exist_ok=True)
        for i,t in enumerate(pts):
            pg.evaluate('t=>setT(t)',t); pg.screenshot(path=f'_tmp/prev/p{i:02d}_{t}.png')
        sys.exit()
    ff=subprocess.Popen(['ffmpeg','-y','-v','error','-f','image2pipe','-framerate',str(FPS),'-c:v','mjpeg','-i','-','-c:v','libx264','-crf','17','-pix_fmt','yuv420p','_tmp/mv.mp4'],stdin=subprocess.PIPE)
    for i in range(N):
        pg.evaluate('t=>setT(t)',i/FPS); ff.stdin.write(pg.screenshot(type='jpeg',quality=92))
    ff.stdin.close(); ff.wait(); b.close()
# audio: voz (1 archivo) + música con ducking
ms=int(AO*1000); MUS=M.get('musica')
ins=['-i',AL['audio']]; fl=[f'[0:a]adelay={ms}|{ms},apad,atrim=0:{TOTAL:.3f},aformat=sample_rates=48000:channel_layouts=stereo,loudnorm=I=-16:TP=-2:LRA=7,asplit=2[vo][vsc]']
if MUS:
    ins+=['-i',MUS]
    fl.append(f'[1:a]atrim=0:{TOTAL:.3f},asetpts=PTS-STARTPTS,volume={M.get("musica_db",-9)}dB,afade=t=in:d=0.6,afade=t=out:st={TOTAL-2.6:.2f}:d=2.6[m]')
    fl.append('[m][vsc]sidechaincompress=threshold=0.02:ratio=8:attack=15:release=450:makeup=1[md]')
    fl.append(f'[vo][md]amix=inputs=2:duration=longest:normalize=0,alimiter=limit=0.89,apad,atrim=0:{TOTAL:.3f}[aout]')
else: fl.append('[vo]anull[aout]')
subprocess.check_call(['ffmpeg','-y','-v','error']+ins+['-filter_complex',';'.join(fl),'-map','[aout]','-c:a','aac','-b:a','192k','_tmp/mix.m4a'])
subprocess.check_call(['ffmpeg','-y','-v','error','-i','_tmp/mv.mp4','-i','_tmp/mix.m4a','-c:v','copy','-c:a','copy','-shortest','-movflags','+faststart',OUTNAME])
print('OK',dur(OUTNAME))
