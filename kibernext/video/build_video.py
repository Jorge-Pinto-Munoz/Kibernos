#!/usr/bin/env python3
"""Arma Kibernum-30s_vertical.mp4 desde mapping.json (audios ElevenLabs + clips de pantalla)."""
import json, subprocess, os, sys
from PIL import Image, ImageDraw, ImageFont
H=os.path.dirname(os.path.abspath(__file__)); os.chdir(H)
M=json.load(open('mapping.json')); pad=M['pad']; W,Hh=1080,1920
os.makedirs('_tmp',exist_ok=True)
def dur(p): return float(subprocess.check_output(['ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0',p]).strip())
def wrap(d,t,f,mw):
    out=[];l=''
    for w in t.split():
        c=(l+' '+w).strip()
        if d.textlength(c,font=f)<=mw: l=c
        else: out.append(l); l=w
    if l: out.append(l)
    return out
def overlay(s):
    im=Image.new('RGBA',(W,Hh),(0,0,0,0)); d=ImageDraw.Draw(im)
    big=ImageFont.truetype('fuentes/Poppins-600.ttf',62); small=ImageFont.truetype('fuentes/Poppins-300.ttf',36 if s['n']!=5 else 30)
    tl=wrap(d,s['title'],big,900) if s['title'] else []; sl=wrap(d,s['sub'],small,900) if s['sub'] else []
    h=len(tl)*78+len(sl)*48+(24 if tl and sl else 0)
    if not h: return None
    y0=Hh-150-h-40
    d.rounded_rectangle((60,y0-30,W-60,y0+h+30),radius=6,fill=(255,255,255,235))
    y=y0
    for l in tl: d.text((90,y),l,font=big,fill=(44,44,43,255)); y+=78
    if tl and sl: y+=24
    for l in sl: d.text((90,y),l,font=small,fill=(44,44,43,255)); y+=48
    p=f'_tmp/ov{s["n"]}.png'; im.save(p); return p
segs=[]
for s in M['scenes']:
    n=s['n']; out=f'_tmp/s{n}.mp4'
    d=(dur(s['audio'])+pad) if s.get('audio') else s['dur']
    ov=overlay(s)
    cmd=['ffmpeg','-y','-v','error']
    if s.get('clip'): cmd+=['-stream_loop','-1','-i',s['clip']]
    else: cmd+=['-loop','1','-framerate','30','-i',s['still']]
    cmd+=['-i',s['audio']] if s.get('audio') else ['-f','lavfi','-i','anullsrc=r=44100:cl=mono']
    if ov: cmd+=['-loop','1','-framerate','30','-i',ov]
    # clip más largo que el audio: se acelera suavemente (máx 1.6x); si no, se recorta
    sp=1.0
    if s.get('clip'):
        cd=dur(s['clip']); sp=min(max(cd/d,1.0),1.6)
    vf=f'[0:v]setpts=PTS/{sp},scale={W}:{Hh},fps=30,format=yuv420p[v]'
    if ov: vf+=f';[v][2:v]overlay=0:0:format=auto,format=yuv420p[v]'
    fade=f'afade=t=in:d=0.02,apad,atrim=0:{d:.3f}'
    cmd+=['-filter_complex',vf+f';[1:a]{fade}[a]','-map','[v]','-map','[a]','-t',f'{d:.3f}',
          '-c:v','libx264','-crf','18','-preset','medium','-c:a','aac','-ar','44100','-ac','1','-b:a','160k',out]
    subprocess.check_call(cmd); segs.append(out)
open('_tmp/list.txt','w').write(''.join(f"file '{os.path.abspath(p)}'\n" for p in segs))
subprocess.check_call(['ffmpeg','-y','-v','error','-f','concat','-safe','0','-i','_tmp/list.txt','-c','copy','_tmp/all.mp4'])
subprocess.check_call(['ffmpeg','-y','-v','error','-i','_tmp/all.mp4','-c:v','copy','-af','loudnorm=I=-16:TP=-1.5:LRA=11','-c:a','aac','-b:a','160k','-movflags','+faststart','Kibernum-30s_vertical.mp4'])
print('OK',dur('Kibernum-30s_vertical.mp4'),'s')
