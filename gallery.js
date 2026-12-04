'use strict';
const el = id => document.getElementById(id);
const groups = {motion:'Body motion',camera:'Camera paths',state:'Persistent state'};
const compareText = {
  showcase_new2_02_fighting_game:['Fighting game','Check the orange health bar after the first hit, then the left bar after the second.', 'CodeV changes the health bars, although its second hit comes about half a second late and extra digits appear. Seedance also generates the kicks. Its orange bar stays close to full after the first hit.', ['Opening','First hit','Second hit','Final state']],
  showcase_p7_05_ballet_three_turns:['Ballet leap','Follow the transition from a leap to turns on the floor.', 'Watch the knees at landing and the movement of the torso between turns.', ['Leap','Turn','Finish']],
  showcase_p7_04_flip_combo:['Gymnastics sequence','Compare takeoff, tuck and landing against the clay proxy.', 'Watch how the gymnast regains balance between the two landings.', ['Bend','Tuck','Land']],
  showcase_pov_01_clocktower_aerial:['Clocktower flight','Use the tower and riverbank to follow the camera path.', 'The tower remains visible late in the shot. Open the input map to check the intended viewing direction.', ['Pass the tower','Face the river']],
  showcase_pov_02_cartoon_seatown_walk:['Seabed town','Find the middle house, then watch where the camera stops after turning back.', 'Compare the order in which the houses appear. The two videos can turn at different times.', ['Outbound','Turn','Endpoint']],
  showcase_p7_03_tiny_windowsill:['Miniature desk','Track the size of the girl relative to the pencil and notebooks.', 'The girl occupies a small area of the wide shot after she shrinks. The stationery gives a clear scale reference, while foot contact is harder to see.', ['Starting scale','On the desk','Later scale']],
  showcase_new2_01_petrify_corridor:['Petrification','Track the charging creatures after the spell freezes them.', 'Alongside the frozen state, check the number of creatures against the three in the prompt.', ['Charge','Frozen','Later state']]
};
const modelNames = {sd:'Seedance 2.5 · direct',h3:'MiniMax-H3 · direct',proxy:'CodeV clay proxy'};
function makeButton(text,action,pressed){
  const b=document.createElement('button');
  b.type='button'; b.textContent=text;
  if(pressed !== undefined) b.setAttribute('aria-pressed',String(pressed));
  b.addEventListener('click',action); return b;
}
function imageNode(src,alt){
  const img=document.createElement('img'); img.src=src; img.alt=alt; img.loading='lazy'; return img;
}
function makePair(a,b,play,seek,time,status){
  const clips=[a,b]; let startTime=0,request=0;
  function duration(){return Math.min(a.duration,b.duration);}
  function refresh(){
    const d=duration(), finite=Number.isFinite(d)&&d>0;
    play.disabled=!finite; seek.disabled=!finite;
    seek.max=finite?d:0; seek.value=b.currentTime||0;
    time.textContent=finite?b.currentTime.toFixed(1)+' / '+d.toFixed(1)+' s':'';
  }
  function pause(){request++;clips.forEach(v=>v.pause());play.textContent='Play both';}
  function jump(t){
    pause(); const d=duration();
    if(Number.isFinite(d)) clips.forEach(v=>{v.currentTime=Math.max(0,Math.min(t,d));});
    refresh();
  }
  clips.forEach(v=>{
    v.addEventListener('loadedmetadata',()=>{
      if(startTime>0 && v.duration>0) v.currentTime=Math.min(startTime,v.duration);
      refresh();
    });
    v.addEventListener('ended',pause);
    v.addEventListener('error',()=>{pause();status.textContent='This video could not load. Reopen the scene to retry.';});
  });
  b.addEventListener('timeupdate',()=>{
    if(!a.paused && !b.paused && !a.seeking && Math.abs(a.currentTime-b.currentTime)>.18) a.currentTime=b.currentTime;
    refresh();
  });
  play.onclick=async()=>{
    if(!b.paused) return pause();
    if(b.currentTime>=duration()-.05) jump(0);
    const version=++request;
    try{await Promise.all(clips.map(v=>v.play())); if(version===request) play.textContent='Pause';}
    catch{if(version===request){pause();status.textContent='Playback was interrupted. Press play to retry.';}}
  };
  seek.oninput=()=>jump(Number(seek.value));
  return {pause,jump,prepare(t=0){pause();startTime=t;status.textContent='';play.disabled=true;seek.disabled=true;time.textContent='';}};
}
const a=el('proxy'), b=el('final');
const compare=makePair(a,b,el('play'),el('seek'),el('clock'),el('status'));
function setCompareVideo(video,source){
  video.poster=source.replace(/\.mp4$/,'.jpg');
  video.preload='metadata';
  video.src=source;
}
function show(item,mode=item.sd?'sd':item.h3?'h3':'proxy',start=0){
  compare.prepare(start);
  const [title,desc,note,marks]=compareText[item.id];
  el('group-filters').replaceChildren(...Object.entries(groups).map(([key,name])=>makeButton(name,()=>show(cases.find(c=>c.group===key)),key===item.group)));
  document.querySelector('.choices').replaceChildren(...cases.filter(c=>c.group===item.group).map(c=>{
    const btn=makeButton(compareText[c.id][0],()=>show(c),c===item);
    btn.prepend(imageNode(c.final.replace(/\.mp4$/,'.jpg'),''));return btn;
  }));
  document.querySelector('.modes').replaceChildren(...Object.keys(modelNames).filter(k=>item[k]).map(k=>makeButton(modelNames[k],()=>show(item,k,b.currentTime),k===mode)));
  el('title').textContent=title;el('desc').textContent=desc;el('note').textContent=note;
  el('leftName').textContent=modelNames[mode];el('prompt').textContent=item.prompt;
  el('route').hidden=!item.map;el('request').open=false;el('route').open=false;
  if(item.map)el('map').src=item.map;
  document.querySelector('.marks').replaceChildren(...item.marks.map(([t],i)=>makeButton(marks[i]+' · '+t.toFixed(2)+' s',()=>compare.jump(t))));
  setCompareVideo(a,item[mode]);setCompareVideo(b,item.final);
}
// The comparison is below the fold. Load its first pair when a reader reaches it.
const observed=new IntersectionObserver(entries=>{
  if(entries.some(e=>e.isIntersecting)){observed.disconnect();show(cases[0]);}
},{rootMargin:'450px'});observed.observe(el('compare'));
function installWipe(stage, label) {
  const seam=document.createElement('span');
  seam.className='wipe-seam';
  const knob=document.createElement('span');
  knob.className='wipe-knob'; knob.textContent='‹ ›';
  const slider=document.createElement('input');
  slider.type='range'; slider.className='wipe-control';
  slider.min='0'; slider.max='100'; slider.step='1'; slider.value='45';
  slider.setAttribute('aria-label',label+' — reveal proxy');
  function update() {
    const n=Number(slider.value);
    stage.style.setProperty('--cut',n+'%');
    stage.style.setProperty('--tilt',Math.min(7,n,100-n)+'%');
    slider.setAttribute('aria-valuetext',n+' percent proxy');
  }
  slider.oninput=update;
  stage.append(seam,knob,slider);update();
  return () => {slider.value='45';update();};
}

const heroProxy=el('hero-proxy'), heroFinal=el('hero-final');
const heroPair=makePair(heroProxy,heroFinal,el('hero-play'),el('hero-seek'),el('hero-time'),el('hero-status'));
const resetHeroWipe=installWipe(el('hero-stage'),'Featured scene');
function showHero(index){
  const items=featured.slice(0,3), item=items[index];
  heroPair.prepare();
  resetHeroWipe();
  heroProxy.poster=item.proxyPoster; heroFinal.poster=item.poster;
  heroProxy.src=item.proxy; heroFinal.src=item.video;
  el('hero-title').textContent=item.title;
  el('hero-choices').replaceChildren(...items.map((c,i)=>{
    const btn=makeButton('',()=>showHero(i),i===index);btn.setAttribute('aria-label','Feature '+c.title);return btn;
  }));
}
showHero(0);
