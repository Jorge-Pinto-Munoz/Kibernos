#!/usr/bin/env python3
"""Pasa las capturas con marca de tiempo (_tmp/cel/<clip>) a 30 fps constantes (_tmp/fr30/<clip>/%04d.jpg) y guarda marcas.json"""
import json,os,subprocess,sys,glob
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)),'..'))
FPS=30
for d in sorted(glob.glob('_tmp/cel/*/')):
    name=os.path.basename(d.rstrip('/')); meta=json.load(open(d+'meta.json')); ts=meta['frames']; t0=ts[0]
    lst=[]
    for i,t in enumerate(ts):
        dur=(ts[i+1]-t) if i+1<len(ts) else 0.4
        lst.append(f"file '{os.path.abspath(d)}/{i+1:05d}.jpg'\nduration {max(dur,0.001):.4f}\n")
    lst.append(f"file '{os.path.abspath(d)}/{len(ts):05d}.jpg'\n")
    open(d+'list.txt','w').write(''.join(lst))
    out=f'_tmp/fr30/{name}'; os.makedirs(out,exist_ok=True)
    for f in glob.glob(out+'/*.jpg'): os.remove(f)
    subprocess.check_call(['ffmpeg','-y','-v','error','-f','concat','-safe','0','-i',d+'list.txt','-vf',f'fps={FPS},scale=780:1594','-q:v','3',out+'/%04d.jpg'])
    n=len(glob.glob(out+'/*.jpg'))
    marks={m['n']:{'t':round(m['t']-t0,3),'x':m['x'],'y':m['y']} for m in meta['marks']}
    json.dump({'n':n,'fps':FPS,'marks':marks},open(out+'/marcas.json','w'),indent=1)
    print(name,n,'cuadros',round(n/FPS,1),'s',{k:v['t'] for k,v in marks.items()})
