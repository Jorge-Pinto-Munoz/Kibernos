#!/usr/bin/env python3
"""Identifica qué frase del guion dice cada audio y estima el tiempo de cada palabra.
Método: compara (DTW sobre MFCC) cada mp3 contra una voz sintética de referencia (espeak-ng) de cada frase.
No es transcripción: la coincidencia es la de menor distancia. Requiere: pip install librosa soundfile espeakng-loader
Uso (desde video/):  python3 tools/alinear.py   ->  escribe alineacion.json"""
import sys,os,glob,json,numpy as np,librosa
sys.path.insert(0,os.path.dirname(__file__)); from tts_ref import synth
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)),'..'))
L=json.load(open('guion_lineas.json'))
HOP=160; SR=16000
def load(y,sr):
    y=librosa.resample(y,orig_sr=sr,target_sr=SR); return y
def mf(y):
    yt,idx=librosa.effects.trim(y,top_db=30)
    m=librosa.feature.mfcc(y=yt,sr=SR,n_mfcc=20,n_fft=512,hop_length=HOP)[1:]
    return (m-m.mean(1,keepdims=True))/(m.std(1,keepdims=True)+1e-6), idx[0]/SR
A=sorted(glob.glob('audio/audio_*.mp3')); au=[load(*librosa.load(a,sr=None)) for a in A]; fa=[mf(y) for y in au]
tt=[load(*synth(t['tts'])) for t in L]; ft=[mf(y) for y in tt]
M=np.zeros((len(A),len(L))); paths={}
for i in range(len(A)):
    for j in range(len(L)):
        D,wp=librosa.sequence.dtw(fa[i][0],ft[j][0],metric='cosine'); M[i,j]=D[-1,-1]/len(wp); paths[i,j]=wp[::-1]
np.set_printoptions(precision=3,suppress=True); print('distancias (filas=audios, columnas=frases)\n',M)
# asignación óptima 1-1 (húngaro) para no repetir frases
from scipy.optimize import linear_sum_assignment
r,c=linear_sum_assignment(M); out=[]
for i,j in zip(r,c):
    words=L[j]['texto'].split(); tw=L[j]['tts'].split()
    ends=[]
    for k in range(1,len(tw)+1):
        y=load(*synth(' '.join(tw[:k]))); yt,idx=librosa.effects.trim(y,top_db=35); ends.append(idx[1]/SR)
    wp=paths[i,j]; t0a=fa[i][1]; t0t=ft[j][1]
    def to_audio(tt_sec):
        f=int(round((tt_sec-t0t)/ (HOP/SR))); f=max(0,min(f,wp[:,1].max()))
        a=wp[wp[:,1]==f][:,0]; return t0a+float(np.median(a))*HOP/SR
    T=[to_audio(e) for e in ends]; T=list(np.maximum.accumulate(T))
    st=[to_audio(0.0)]+T[:-1] if False else [t0a]+T[:-1]
    out.append({'audio':A[i],'linea':int(j)+1,'texto':L[j]['texto'],'dur':len(au[i])/SR,'dist':float(M[i,j]),'segunda':float(np.sort(M[i])[1]),
      'palabras':[{'w':w,'t0':round(s,3),'t1':round(e,3)} for w,s,e in zip(words,st,T)]})
    print(A[i][-12:],'-> frase',j+1,round(M[i,j],3),'(siguiente mejor',round(np.sort(M[i])[1],3),')')
json.dump(out,open('alineacion.json','w'),ensure_ascii=False,indent=1)
