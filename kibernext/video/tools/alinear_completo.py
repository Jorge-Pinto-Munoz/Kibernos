#!/usr/bin/env python3
"""Alinea UN audio con todo el guion (DTW MFCC contra voz sintética de referencia) y estima el tiempo de cada palabra.
Uso (desde video/): python3 tools/alinear_completo.py audio/guion_completo_60s.mp3 guion_lineas_60.json  ->  alineacion_completo.json"""
import sys,os,json,numpy as np,librosa
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__))); from tts_ref import synth
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)),'..'))
AUD,GUI=sys.argv[1],sys.argv[2]; L=json.load(open(GUI)); HOP=320; SR=16000; H=HOP/SR
def load(y,sr): return librosa.resample(y,orig_sr=sr,target_sr=SR)
def mf(y):
    m=librosa.feature.mfcc(y=y,sr=SR,n_mfcc=20,n_fft=512,hop_length=HOP)[1:]
    return (m-m.mean(1,keepdims=True))/(m.std(1,keepdims=True)+1e-6)
ya=load(*librosa.load(AUD,sr=None)); fa=mf(ya)
words=[];line_of=[]
for i,l in enumerate(L):
    for w in l['tts'].split(): words.append(w); line_of.append(i)
full=' '.join(words); yt=load(*synth(full)); ft=mf(yt)
D,wp=librosa.sequence.dtw(fa,ft,metric='cosine'); wp=wp[::-1]; print('distancia media',round(D[-1,-1]/len(wp),3))
ends=[]
for k in range(1,len(words)+1):
    y=load(*synth(' '.join(words[:k]))); yy,idx=librosa.effects.trim(y,top_db=35); ends.append(idx[1]/SR if k<len(words) else len(yt)/SR)
def to_audio(tsec):
    f=int(round(tsec/H)); f=max(0,min(f,int(wp[:,1].max())))
    a=wp[wp[:,1]==f][:,0]; return float(np.median(a))*H
T=[to_audio(e) for e in ends]; T=list(np.maximum.accumulate(T)); S=[0.0]+T[:-1]
# inicio de la primera palabra: primer instante con voz
yy,idx=librosa.effects.trim(ya,top_db=35); S[0]=idx[0]/SR
out=[];k=0
for i,l in enumerate(L):
    ws=l['texto'].split(); n=len(l['tts'].split())
    # texto de pantalla puede tener distinto nº de tokens: se reparte por proporción
    seg=[(S[k+j],T[k+j]) for j in range(n)]
    pal=[]
    for j,w in enumerate(ws):
        a=seg[min(n-1,int(j*n/len(ws)))][0]; b=seg[min(n-1,int((j+1)*n/len(ws)-1e-9))][1]; pal.append({'w':w,'t0':round(a,3),'t1':round(max(b,a+.05),3)})
    out.append({'linea':i+1,'texto':l['texto'],'t0':pal[0]['t0'],'t1':pal[-1]['t1'],'palabras':pal}); k+=n
json.dump({'audio':AUD,'dur':len(ya)/SR,'lineas':out},open('alineacion_completo.json','w'),ensure_ascii=False,indent=1)
for o in out: print(o['linea'],o['t0'],o['t1'],o['texto'][:40])
