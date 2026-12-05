"""Rebuild the CodeV exhibition trailer with Pillow, NumPy, ffmpeg and ffprobe.
Run: python promo/make_cut.py (from the project-page tree). FFMPEG may override ffmpeg.
The edit uses records in film-program.json and published proxy/render pairs. See cut.json.
"""
import functools
import json
import math
import os
import shutil
import subprocess
import tempfile
import wave
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageOps

OUT = Path(__file__).resolve().parent
SITE = OUT.parent
FF = os.environ.get('FFMPEG') or shutil.which('ffmpeg') or '/fsx/group/jilongbin/code_world_model/bin/ffmpeg'
W, H, RATE = 1280, 720, 24
PAPER, INK, ORANGE, GREEN, BLUE = '#F6F4E9', '#0B151B', '#FF9D38', '#9CE94F', '#52CFFF'
LIB = {row['id']: row for row in json.loads((SITE / 'film-program.json').read_text())}

@functools.lru_cache(maxsize=None)
def font(size, face):
    fonts = {'sans':'DejaVuSans-Bold','serif':'DejaVuSerif','mono':'DejaVuSansMono'}
    return ImageFont.truetype(str(Path('/usr/share/fonts/truetype/dejavu')/(fonts[face]+'.ttf')), size)

def label(im, x, y, string, size=19, face='sans', color=PAPER):
    ImageDraw.Draw(im).text((x,y), string, font=font(size,face), fill=color)

def ease(v):
    v=max(0,min(1,v))
    return v*v*(3-2*v)

def video(path, start, count):
    vf=f'fps={RATE},scale={W}:{H}:force_original_aspect_ratio=decrease,pad={W}:{H}:(ow-iw)/2:(oh-ih)/2'
    p=subprocess.Popen([FF,'-nostdin','-v','error','-threads','2','-ss',str(start),'-i',str(SITE/path),
        '-an','-vf',vf,'-frames:v',str(count),'-threads','1','-pix_fmt','rgb24','-f','rawvideo','-'], stdout=subprocess.PIPE)
    try:
        for _ in range(count):
            data=p.stdout.read(W*H*3)
            if len(data)!=W*H*3:raise RuntimeError(f'Short clip {path} at {start} for {count} frames')
            yield Image.frombytes('RGB',(W,H),data)
    finally:
        p.stdout.close()
        p.wait()

def gradient(im):
    # Film stays legible through the centre; only the lower typography band is shaded.
    return Image.composite(Image.new('RGB',im.size,INK),im,SHADE)

SHADE=Image.fromarray(np.broadcast_to(np.clip(np.linspace(-330,210,H),0,210).astype(np.uint8)[:,None],(H,W)).copy())
def filmtype(im,title,credit,color,headline=False):
    im=gradient(im);d=ImageDraw.Draw(im);d.rectangle((54,556,117,560),fill=color)
    label(im,51,563,title,88 if headline else 54,'sans' if headline else 'serif')
    label(im,55,664,credit,21 if headline else 18,'mono')
    return im

def wipe(im,proxy,share,color):
    if share<=0:return im
    n=int(W*share);im.paste(proxy.crop((0,0,n,H)),(0,0))
    if n<W: ImageDraw.Draw(im).line(((n,0),(n,H)),fill=color,width=3)
    return im

def source_pair(stem):
    return f'renderer-films/{stem}-proxy.mp4', f'renderer-films/{stem}-d1.mp4'

def paired(stem,start,seconds,title,credit,color,opening=False):
    p,f=source_pair(stem);count=int(RATE*seconds)
    for n,(pim,fim) in enumerate(zip(video(p,start,count),video(f,start,count))):
        t=n/RATE
        share=.80*(1-ease((t-.50)/1.35))
        im=wipe(fim,pim,share,color)
        yield filmtype(im,title,credit,color,opening)

def study(key,start,seconds,heading,title,color,reference):
    data=LIB[key];count=int(RATE*seconds)
    ref=Image.open(SITE/reference).convert('RGB')
    for n,(pim,fim) in enumerate(zip(video(data['proxy'],start,count),video(data['film'],start,count))):
        t=n/RATE
        if t<2.15:
            # Full image framing on both sides preserves routes, feet and all HUD detail.
            im=Image.new('RGB',(W,H),INK)
            label(im,50,46,heading.upper(),25,'mono',color)
            label(im,47,88,title,67,'serif')
            left=ImageOps.contain(ref,(445,351))
            im.paste(left,(52+(445-left.width)//2,230+(351-left.height)//2))
            comp=wipe(fim.copy(),pim,.80*(1-ease((t-.28)/1.22)),color)
            im.paste(comp.resize((684,385),Image.Resampling.LANCZOS),(545,214))
            d=ImageDraw.Draw(im);d.line((520,213,520,599),fill='#4D6067')
            label(im,52,608,'INPUT REFERENCE',17,'mono',color)
            label(im,545,608,data['renderer'].upper(),17,'mono',color)
        else:
            im=filmtype(fim,title,data['renderer'].upper(),color)
        yield im

def site_extract(path,start,seconds,caption=None):
    for frame in video(path,start,round(seconds*RATE)):
        yield filmtype(frame,*caption) if caption else frame

def outro():
    p,f=source_pair('eye');count=72
    proxy=video(p,0,28)
    for n,fim in enumerate(video(f,0,count)):
        pim=next(proxy) if n<28 else fim
        dim=ease((n/RATE-1.0)/1.45)
        im=wipe(fim,pim,.7*(1-ease(n/28)),BLUE)
        im=Image.blend(im,Image.new('RGB',(W,H),INK),dim*.90)
        if dim>0:
            layer=im.copy()
            label(layer,52,384,'CodeV',129,'sans')
            label(layer,61,552,'Taming Video Generation via Agentic Coding',36,'serif')
            label(layer,63,633,'Online Video BU, Tencent',20,'mono',BLUE)
            im=Image.blend(im,layer,dim)
        else:
            im=filmtype(im,'Detailed surfaces','PROXY + D1  /  EYE',BLUE)
        yield im

cut=[
 ('The eight-ball shot',4.0,lambda:paired('club-shot',2.5,4,'CodeV','Taming Video Generation via Agentic Coding',ORANGE,True)),
 ('Ice pursuit',2.0,lambda:paired('ice-stop',1.2,2,'Ice pursuit','CODEV PROXY + D1',GREEN)),
 ('Street dance',2.0,lambda:paired('dance-glide',0,2,'Glide and turn','CODEV PROXY + D1   /   SOURCE 08 s',BLUE)),
 ('Complex instruction following',7.0,lambda:study('archive-showcase_pov_01_clocktower_aerial',2.5,7,'Complex instruction following','Orbit the clocktower',ORANGE,'chart-films/showcase_pov_01_clocktower_aerial.png')),
 ('Complex body motion',7.0,lambda:study('night_futsal',1,7,'Complex body motion','Through the legs',BLUE,'capability-previews/night_futsal-reference-0.jpg')),
 ('Scene and state consistency',7.0,lambda:study('billiards_third_person_bank_15s',6,7,'Scene & state consistency','The corner pocket',GREEN,'renderer-films/club-shot-club.jpg')),
 ('The studio: reference parser',2.0,lambda:site_extract('selections/studio-production.mp4',1.5,2)),
 ('The studio: director',2.0,lambda:site_extract('selections/studio-production.mp4',5.0,2)),
 ('The studio: executing scene code',3.5,lambda:site_extract('selections/studio-production.mp4',9.5,3.5)),
 ('Ballet: choreographer and joint trace',5.0,lambda:site_extract('selections/ballet-production.mp4',9.8,5)),
 ('Ballet: D1 film',2.5,lambda:site_extract('selections/ballet-production.mp4',30,2.5,('Ballet in one take','CODEV PROXY + D1',BLUE))),
 ('Renderer: clay blocking',3.0,lambda:paired('ice-stop',1.4,3,'Clay blocking','CODEV PROXY + D1',ORANGE)),
 ('Renderer: articulated figures',3.5,lambda:paired('red-room',1,3.5,'Articulated figures','CODEV PROXY + D1',GREEN)),
 ('Renderer: detailed surfaces / credits',3.0,outro),
]

def score(path,seconds,cuts):
    # Original synthesised score. No third-party recordings or music samples.
    sr=48000;n=int(sr*seconds);t=np.arange(n)/sr;mix=np.zeros(n);rng=np.random.default_rng(861)
    def event(start,sound):
        i=round(start*sr);k=min(len(sound),n-i)
        if k>0:mix[i:i+k]+=sound[:k]
    beat=.5
    for j,start in enumerate(np.arange(0,seconds,beat)):
        hz=[73.42,73.42,87.31,65.41][(j//8)%4]
        a=np.arange(round(sr*.46))/sr;env=(1-np.exp(-a*48))*np.exp(-a*7)
        event(start,np.sin(2*np.pi*hz*a)*env*.14)
        if j%2==0:
            a=np.arange(int(sr*.26))/sr
            event(start,np.sin(2*np.pi*(46*a+1.6*(1-np.exp(-a*28))))*np.exp(-a*16)*.19)
        if j%4 in [1,3]:
            a=np.arange(int(sr*.065))/sr
            event(start,rng.normal(size=len(a))*np.exp(-a*64)*.034)
        if j%4==0:
            a=np.arange(int(sr*1.35))/sr
            note=hz*[4,6,5,8][j//4%4]
            event(start,.055*np.sin(2*np.pi*note*a)*np.minimum(1,a*18)*np.exp(-a*3))
    for start in cuts[1:]:
        a=np.arange(int(sr*.28))/sr
        event(start,rng.normal(size=len(a))*np.exp(-a*18)*.043)
    mix*=np.minimum(1,t/.20)*np.minimum(1,(seconds-t)/1.3)
    stereo=np.stack([mix,mix],1)
    with wave.open(str(path),'wb') as f:
        f.setnchannels(2);f.setsampwidth(2);f.setframerate(sr);f.writeframes((stereo.clip(-1,1)*32767).astype('<i2').tobytes())

def main():
    with tempfile.TemporaryDirectory(prefix='codev-trailer-') as temp:
        raw=Path(temp)/'picture.mp4';audio=Path(temp)/'score.wav'
        enc=subprocess.Popen([FF,'-nostdin','-v','error','-y','-f','rawvideo','-pix_fmt','rgb24','-s','1280x720','-r','24','-i','-','-an','-c:v','libx264','-threads','5','-preset','veryfast','-crf','18','-pix_fmt','yuv420p',str(raw)],stdin=subprocess.PIPE)
        chapters=[];total=0
        for title,duration,produce in cut:
            print(total,title,flush=True)
            chapters.append({'start':total,'end':total+duration,'title':title})
            count=0
            for im in produce():
                if total==0 and count==60:im.save(OUT/'codev-trailer.jpg',quality=91)
                enc.stdin.write(im.tobytes());count+=1
            assert count==round(duration*RATE),(title,count)
            total+=duration
        enc.stdin.close()
        if enc.wait():raise RuntimeError('encoding failed')
        score(audio,total,[chapter['start'] for chapter in chapters])
        target=OUT/'codev-trailer.tmp.mp4'
        subprocess.run([FF,'-nostdin','-v','error','-y','-i',str(raw),'-i',str(audio),'-c:v','copy','-c:a','aac','-b:a','160k','-movflags','+faststart',str(target)],check=True)
        target.replace(OUT/'codev-trailer.mp4')
        (OUT/'cut.json').write_text(json.dumps(chapters,indent=2)+'\n')
if __name__=='__main__':main()
