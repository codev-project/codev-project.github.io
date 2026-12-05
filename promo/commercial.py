"""Build the 40-second project film at 24 fps with an original 120 BPM score."""
import subprocess
import tempfile
import wave
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageOps
from make_cut import FF, SITE, OUT, RATE, W, H, video, font, ease, wipe

# A beat is twelve frames. Every output shares these source in-points and cuts.
shots = [
    ('tower', 2, 13), ('scroll', .25, 8),
    ('ice-stop', .25, 11), ('rhino-duel', .75, 12),
    ('marble', 1, 12), ('club-shot', 3, 12),
    ('method', 2, 9), ('wordmark', 0, 3),
]
dimensions = [
    ('Complex instruction following', '#ff9829'),
    ('Complex body motion', '#86da30'),
    ('Scene and state consistency', '#31bbed'),
]
chapter = {'tower':0,'scroll':0,'ice-stop':1,'rhino-duel':1,'marble':2,'club-shot':2}
references = {
    'tower': ('chart-films/showcase_pov_01_clocktower_aerial.png','CAMERA PATH'),
    'ice-stop': ('program-films/night_ice-reference.jpg','INPUT REFERENCE'),
    'method': ('renderer-films/club-shot-rally-board.jpg','BALL PATH'),
}

def frames(key, start, count):
    if key=='wordmark':
        im=Image.new('RGB',(W,H),'#0a0e10')
        d=ImageDraw.Draw(im)
        d.text((W//2,H//2),'Codev-Render',anchor='mm',font=font(94,'sans'),fill='#f6f4e9')
        for i,(_,color) in enumerate(dimensions):
            x=W//2-48+32*i
            d.rectangle((x,H//2+75,x+28,H//2+78),fill=color)
        for _ in range(count): yield im,im,0
        return
    prefix={'tower':'program-films/showcase_pov_01_clocktower_aerial','marble':'program-films/night_marble'}.get(key, 'renderer-films/'+('club-shot' if key=='method' else key))
    section,color=dimensions[chapter.get(key,2)]
    ref=None
    if key in references:
        path,caption=references[key]
        ref=ImageOps.contain(Image.open(SITE/path).convert('RGB'),(310,174))
    for n,(proxy,film) in enumerate(zip(video(prefix+'-proxy.mp4',start,count),video('program-films/big-ben-proxy-seedance.mp4' if key=='tower' else prefix+'-d1.mp4',start,count))):
        t=n/RATE
        for im in [proxy,film]:
            draw=ImageDraw.Draw(im)
            if key in ('tower','ice-stop','marble') and t<3:
                bounds=draw.textbbox((0,0),section,font=font(32,'sans'))
                draw.rectangle((36,32,63+bounds[2],87),fill='#10171b')
                draw.rectangle((36,32,41,87),fill=color)
                draw.text((52,39),section,font=font(32,'sans'),fill='#ffffff')
            if ref and t<(2.3 if key=='method' else 2):
                x,y=W-ref.width-36,H-ref.height-62
                draw.rectangle((x-2,y-2,W-34,H-34),fill='#10171b',outline=color,width=2)
                im.paste(ref,(x,y))
                draw.text((x+6,H-59),caption,font=font(17,'mono'),fill='#ffffff')
        share=.75*(1-ease(t/(2.2 if key=='method' else 1.2)))
        yield proxy,film,share

def soundtrack(target):
    sr=48000; total=sum(b for _,_,b in shots)/2
    stereo=np.zeros((int(sr*total),2));rng=np.random.default_rng(79)
    def hit(start,tone,pan=0):
        i=round(sr*start);n=min(len(tone),len(stereo)-i)
        if n>0:stereo[i:i+n]+=tone[:n,None]*np.array([1-pan,1+pan])
    def t(d):return np.arange(int(sr*d))/sr
    for beat in range(round(total*2)):
        s=beat/2; a=t(.46); hz=[55,55,65.41,49][beat//8%4]
        if 33.5<=s<36:continue
        if s>=2 and beat%2==0:
            hit(s,.56*np.exp(-a*12)*np.sin(2*np.pi*(49*a+2.6*(1-np.exp(-a*28)))))
        if s>=4 and beat%2:
            z=t(.16);noise=rng.normal(size=len(z));hit(s,.16*np.exp(-z*28)*(noise+.35*np.sin(1194*z)))
        if s>=2:
            hit(s+.015,.17*np.tanh(2*np.sin(2*np.pi*hz*a))*np.exp(-a*7))
        if 7<s<34:
            for k in range(4 if 26<=s<33 else 2):
                z=t(.06);h=np.diff(rng.normal(size=len(z)+1))
                hit(s+k*(.125 if 26<=s<33 else .25),.045*h*np.exp(-z*65),(-1)**k*.4)
        if beat%4==0:
            z=t(1.6); chord=sum(np.sin(2*np.pi*hz*m*z) for m in [2,3,4.75])
            hit(s,chord*.035*np.exp(-z*2)*np.minimum(1,z*12),.18*(-1)**(beat//4))
    for s in [2,3,32,36.5]:
        z=t(.09);hit(s,.43*np.exp(-z*95)*(np.sin(z*14300)+.45*np.sin(z*4100)))
    for end in [4,14,26,34,38.5]:
        z=t(.62);hit(end-.62,.1*rng.normal(size=len(z))*(z/.62)**3,.25)
    stereo*=np.minimum(1,np.arange(len(stereo))[::-1]/(sr*.55))[:,None]
    with wave.open(str(target),'wb') as f:
        f.setparams((2,2,sr,0,'NONE','not compressed'))
        f.writeframes((np.tanh(stereo*1.65)*31000).astype('<i2').tobytes())

def main():
    with tempfile.TemporaryDirectory() as tmp:
        raw=Path(tmp)/'picture.mp4'; wav=Path(tmp)/'score.wav'
        tracks=['feature','render','proxy']
        with tempfile.TemporaryDirectory() as streams:
            dest=Path(streams)
            pipes=[subprocess.Popen([FF,'-loglevel','error','-f','rawvideo','-pix_fmt','rgb24','-s','1280x720','-r','24','-i','-','-c:v','libx264','-threads','3','-preset','veryfast','-crf','19','-pix_fmt','yuv420p','-movflags','+faststart',str(dest/(name+'.mp4'))],stdin=subprocess.PIPE) for name in tracks]
            for key,start,beats in shots:
                for n,(proxy,film,share) in enumerate(frames(key,start,12*beats)):
                    composite=wipe(film.copy(),proxy,share,dimensions[chapter.get(key,2)][1])
                    if key=='tower' and n==17:composite.save(dest/'poster.jpg',quality=90)
                    for enc,im in zip(pipes,[composite,film,proxy]):enc.stdin.write(im.tobytes())
            for enc in pipes:enc.stdin.close()
            if any(enc.wait() for enc in pipes):raise RuntimeError('Video encode failed')
            soundtrack(wav)
            for name in ['feature','render']:
                target='three-dimensions'+('' if name=='feature' else '-render')+'.mp4'
                subprocess.run([FF,'-loglevel','error','-y','-i',str(dest/(name+'.mp4')),'-i',str(wav),'-c:v','copy','-c:a','aac','-b:a','192k','-movflags','+faststart',str(OUT/target)],check=True)
            import shutil
            shutil.copyfile(dest/'proxy.mp4',OUT/'three-dimensions-proxy.mp4')
            shutil.copyfile(dest/'poster.jpg',OUT/'three-dimensions.jpg')
if __name__=='__main__':main()
