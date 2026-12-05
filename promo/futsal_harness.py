"""Build the agent walkthrough from the archived futsal run and its published render."""
import json
import subprocess
import sys
from pathlib import Path
from PIL import Image, ImageDraw, ImageOps
from make_cut import SITE, FF, W, H, RATE, video, font, ease

run = SITE.parents[1] / 'Programmable_VideoGen/output/showcase31_live_20261205/proxy/night_futsal'
def record(path):
    return json.loads((run/path).read_text())
ground=record('00_intent/grounding.json')
stage=record('01_storyboard/stage.json')
routes=record('01_ir/motion_routes.json')['segments']
sys.path.insert(0, str(SITE.parents[1] / 'Programmable_VideoGen'))
from cwm import rig
clips = [json.loads(p.read_text()) for p in sorted((run/'03_code/current/motion_prior').glob('A1_*.json'))]
attacker = next(e for e in record('04_dailies/r2/scene.json')['entities'] if e['id']=='A1')
plan=record('03_code/current/ir_plan.json')
obs={o['id']:o for o in ground['observations']}
board=Image.open(SITE/'capability-previews/night_futsal-reference-0.jpg').convert('RGB')
tint={'A1':'#ffab62','A2':'#6ccaff','ball':'#fff3bf','camera':'#95d78f'}
ink='#0d191d'; white='#f8f3e6'; muted='#a8c2bc'
def text(im,xy,value,size=25,face='sans',color=white):
    ImageDraw.Draw(im).text(xy,value,font=font(size,face),fill=color)
def sheet(agent,title):
    im=Image.new('RGB',(W,H),ink)
    text(im,(40,24),agent,22,'mono','#ffab62')
    text(im,(38,59),title,46,'serif')
    ImageDraw.Draw(im).line((40,128,1240,128),fill='#455452',width=2)
    return im
def panel(im,img,box):
    x,y,w,h=box
    im.paste(ImageOps.fit(img,(w,h)),(x,y))
def parser():
    for n in range(120):
        im=sheet('Parser','Read the marks on the court')
        x,y,w,h=40,159,800,450
        im.paste(board.resize((w,h)),(x,y))
        ids=[('O_start','Start'),('O_lbl46','Pass through'),('O_cam','Camera')]
        d=ImageDraw.Draw(im)
        for i,(key,label) in enumerate(ids):
            if n<i*27:continue
            u,v,U,V=obs[key]['evidence']['region_px']
            bounds=(x+u*w/2048,y+v*h/1152,x+U*w/2048,y+V*h/1152)
            d.rectangle(bounds,outline=list(tint.values())[i],width=3)
            text(im,(865,169+i*71),label,29,'sans',list(tint.values())[i])
        design=Image.open(SITE/'capability-previews/night_futsal-reference-1.jpg') if n==0 else design
        panel(im,design,(864,411,373,198))
        text(im,(865,627),'Appearance reference',20,'mono',muted)
        text(im,(40,627),'Route, timing marks and camera rail',23)
        yield im
def director():
    paths={e['id']:[k['pos'] for k in e['track']] for e in plan['entities'] if e['id'] in tint}
    paths['camera']=[k['pos'] for k in plan['camera']['keys']]
    def project(v):return round(83+(v[0]+6.5)*56),round(196-v[1]*42)
    for n in range(144):
        im=sheet('Director','Split the ball path from the outside run')
        d=ImageDraw.Draw(im);i=round(n*239/143)
        for x in range(55,765,56):d.line((x,154,x,617),fill='#263b3d')
        for y in range(154,618,42):d.line((49,y,763,y),fill='#263b3d')
        for k,vs in paths.items():
            pts=[project(v) for v in vs];d.line(pts,fill='#475a5b',width=2)
            if i:d.line(pts[:i+1],fill=tint[k],width=4)
            x,y=pts[i];d.ellipse((x-6,y-6,x+6,y+6),fill=tint[k])
        for i2,(k,label) in enumerate(zip(tint,['Attacker','Defender','Ball','Camera'])):
            text(im,(48+i2*184,640),label,21,'mono',tint[k])
        text(im,(807,171),'PLANNED CONTACTS',20,'mono',muted)
        for j,(sec,label) in enumerate([(3.3,'Inside-foot push'),(4.6,'Between the feet'),(6.5,'Regain the ball')]):
            text(im,(807,225+88*j),f'{sec:.1f} s',22,'mono',tint['A1'] if i/24>=sec else muted)
            text(im,(807,250+88*j),label,28)
        text(im,(807,532),'28 mm  /  low tracking shot',21,'mono',muted)
        text(im,(807,587),f'Court time   {i/24:04.1f} s',24)
        yield im
def motion_console(bound):
    cyan, amber = '#61eef0', '#ffba72'
    base = Image.new('RGB', (W,H), '#091317')
    d = ImageDraw.Draw(base)
    for x in range(20,W,22):
        for y in range(10,620,22):
            d.point((x,y), fill='#3a5055')
    for x in range(-760,1500,90):
        d.line((340+(x-340)*.11,353,x,589),fill='#20383e')
    for y in [374,390,411,439,475,523,588]:
        d.line((40,y,642,y),fill='#20383e')
    text(base,(39,24),'Coder' if bound else 'Choreographer',65,'serif')
    text(base,(43,110),'CONTACT BINDING' if bound else 'POSE RECONSTRUCTION',23,'mono',amber if bound else cyan)
    text(base,(673,168),'EXECUTED PROXY   /   ROUND 02',19,'mono',muted)
    d.rectangle((671,204,1239,527),outline='#5b777d',width=2)
    chains=[['pelvis','spine','chest','neck','head']]
    for side in ('l_', 'r_'):
        chains.extend([['chest']+[side+j for j in ('shoulder','elbow','wrist','hand')],
                       ['pelvis']+[side+j for j in ('hip','knee','ankle','toe')]])
    def skeleton(pose):
        joints=rig.fk(attacker['height'],[0,0,0],0,pose)
        return {j:(round(332+218*(.78*x-.63*y)), round(550-218*z+22*(.63*x+.78*y)))
                for j,(pos,_) in joints.items() for x,y,z in [pos]}
    def draw_pose(draw,points,color,width):
        for chain in chains:
            pts=[points[k] for k in chain if k in points]
            draw.line(pts,fill=color,width=width)
            for x,y in pts:
                r=width+1
                draw.ellipse((x-r,y-r,x+r,y+r),fill=color)
    names=['Approach','Sole stop','Shoulder feint','Inside-foot push','Outside run','Turn back','Regain the ball','Dribble out']
    history=[]
    for n,clay in enumerate(video(run/'04_dailies/r2/video.mp4',1,144)):
        idx=24+n
        t=idx/24
        i,clip=next((i,c) for i,c in enumerate(clips) if c['t0']<=t<c['t1'])
        raw=skeleton(clip['frames'][min(len(clip['frames'])-1,round((t-clip['t0'])*clip['fps']))])
        im=base.copy()
        draw=ImageDraw.Draw(im)
        for lag,color in [(8,'#1a353a'),(4,'#285158')]:
            if len(history)>=lag:draw_pose(draw,history[-lag],color,2)
        draw_pose(draw,raw,'#458a92' if bound else cyan,3 if bound else 5)
        if bound:
            draw_pose(draw,skeleton(attacker['track'][idx]['pose']),amber,4)
        history.append(raw)
        panel(im,clay,(674,207,563,317))
        text(im,(673,544),f'COURT TIME   {t:05.2f} s',19,'mono',muted)
        text(im,(43,603),clip['motion_id']+'   /   '+names[i],30)
        text(im,(44,654),'Cyan: prior    Amber: bound pose' if bound else 'HY-Motion   /   attacker joint track',21,'mono',amber if bound else cyan)
        note='Apply joint poses along the court route'
        if .62<=t<1.5:note='Leg IK brings the sole to the ball'
        elif 6.3<=t<6.62:note='Leg IK aligns the regain touch'
        text(im,(673,608),note if bound else 'Attacker: linked motion priors',23)
        text(im,(673,655),'Actor-local skeletons' if bound else 'Defender opening hold: default rig',19,'mono',muted)
        draw.line((40,697,1240,697),fill='#253a40',width=3)
        draw.line((40,697,40+1200*n/143,697),fill=amber if bound else cyan,width=3)
        yield im
def review(round_two):
    # Freeze on the reviewed contact, then let the same action continue in both takes.
    for n,(left,right) in enumerate(zip(*[video(run/f'04_dailies/r{r}/video.mp4',3.4,96) for r in (1,2)])):
        im=sheet('Verifier   /   '+('Round 2' if round_two else 'Round 1'),
                 'Recheck the gap at the same instant' if round_two else 'The ball passes the test, but disappears on screen')
        if round_two:
            for x,frame,label in [(40,left,'Round 1   /   side-on'),(660,right,'Round 2   /   revised')]:
                panel(im,frame,(x,199,580,326));text(im,(x,155),label,23,'mono',muted)
            text(im,(40,552),'Wider stance. Camera leads the ball and looks back across the gap.',27)
            text(im,(40,620),'Approved on review. Angle check: 24.5° against a 25° target.',23,'mono',tint['camera'])
        else:
            panel(im,left,(40,166,820,462))
            text(im,(885,183),'RETURN FOR REVISION',20,'mono',tint['A1'])
            for j,line in enumerate(['Both feet overlap','from this angle.','The near leg hides','the passing ball.']):
                text(im,(885,247+47*j),line,27)
            text(im,(40,640),'Round 1 proxy',21,'mono',muted)
        yield im
        if n==30:
            for _ in range(48):yield im
def sequence():
    yield from parser();yield from director();yield from motion_console(False);yield from motion_console(True)
    yield from review(False);yield from review(True)
    yield from video('program-films/night_futsal-d1.mp4',0,243)
if __name__=='__main__':
    out=SITE/'selections/futsal-agents.mp4'
    tmp=out.with_suffix('.tmp.mp4')
    enc=subprocess.Popen([FF,'-v','error','-y','-f','rawvideo','-pix_fmt','rgb24','-s',f'{W}x{H}','-r',str(RATE),'-i','-','-an','-c:v','libx264','-threads','4','-preset','veryfast','-crf','19','-pix_fmt','yuv420p','-movflags','+faststart',str(tmp)],stdin=subprocess.PIPE)
    for frame in sequence():enc.stdin.write(frame.tobytes())
    enc.stdin.close()
    if enc.wait():raise RuntimeError('Harness film encode failed')
    tmp.replace(out)
