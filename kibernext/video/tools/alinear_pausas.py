#!/usr/bin/env python3
"""Alinea UN audio con el guion usando las pausas como anclas: cada tramo de voz entre silencios es un trozo de texto del guion
(guion_trozos_60.json). Dentro de cada tramo las palabras se reparten por sílabas.
Uso (desde video/): python3 tools/alinear_pausas.py audio/guion_completo_60s.mp3 guion_trozos_60.json -> alineacion_completo.json"""
import sys,os,re,json,subprocess
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)),'..'))
AUD,GUI=sys.argv[1],sys.argv[2]; LINES=json.load(open(GUI))
dur=float(subprocess.check_output(['ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0',AUD]).strip())
o=subprocess.run(['ffmpeg','-i',AUD,'-af','silencedetect=n=-38dB:d=0.35','-f','null','-'],capture_output=True,text=True).stderr
ss=[float(x) for x in re.findall(r'silence_start: ([\d.]+)',o)]; se=[float(x) for x in re.findall(r'silence_end: ([\d.]+)',o)]
runs=[];t=0.0
for a,b in zip(ss,se): runs.append((t,a)); t=b
runs.append((t,dur))
chunks=[(i,c) for i,l in enumerate(LINES) for c in l['trozos']]
print('tramos de voz',len(runs),'trozos de guion',len(chunks))
if len(runs)!=len(chunks): raise SystemExit('No coinciden: ajusta guion_trozos o el umbral de silencio')
def syl(w):
    w=re.sub(r'[^a-záéíóúüñ]','',w.lower()); return max(1,len(re.findall(r'[aeiouáéíóú]+',w)))
out=[{'linea':i+1,'texto':l['texto'],'palabras':[]} for i,l in enumerate(LINES)]
for (i,c),(a,b) in zip(chunks,runs):
    ws=c.split(); w=[syl(x)+(1.2 if re.search(r'[,.:;…?!]$',x) else 0) for x in ws]; tot=sum(w); acc=0
    for x,n in zip(ws,w):
        out[i]['palabras'].append({'w':x,'t0':round(a+(b-a)*acc/tot,3),'t1':round(a+(b-a)*(acc+n)/tot,3)}); acc+=n
for o2 in out: o2['t0']=o2['palabras'][0]['t0']; o2['t1']=o2['palabras'][-1]['t1']
json.dump({'audio':AUD,'dur':dur,'lineas':out},open('alineacion_completo.json','w'),ensure_ascii=False,indent=1)
for o2 in out: print(o2['linea'],o2['t0'],o2['t1'],o2['texto'][:38])
