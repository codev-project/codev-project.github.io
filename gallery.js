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

const cover=el('cover-film'), coverProxy=el('cover-proxy');
const reveal=el('cover-reveal'), toggle=el('cover-play');
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
const reel=[featured.find(f=>f.id==='showcase_p7_01_dragon_pov'),...[
  ['scroll','The unfolding scroll'],['colossus','The colossal flyby'],['red-room','Into the red room']
].map(([key,title])=>({title,video:'renderer-films/'+key+'-d1.mp4',proxy:'renderer-films/'+key+'-proxy.mp4',poster:'renderer-films/'+key+'-d1.jpg',proxyPoster:'renderer-films/'+key+'-proxy.jpg'}))];
let reelIndex=0, manual=false, dragging=false;
function mix(amount){
  reveal.value=amount;
  cover.parentElement.style.setProperty('--boundary',amount+'%');
  el('cover-proxy-label').hidden=amount<12;
  el('cover-final-label').hidden=amount>88;
}
function animateReveal(){
  if(!manual && !reduced){
    const progress=Math.max(0,Math.min(1,(cover.currentTime-1.8)/2));
    mix(66.7*(1-progress*progress*(3-2*progress)));
  }
  if(!cover.paused)requestAnimationFrame(animateReveal);
}
function playReel(){Promise.all([cover.play(),coverProxy.play()]).catch(()=>{if(cover.paused)coverProxy.pause();});}
function selectCover(i,play){
  reelIndex=i%reel.length;manual=false;mix(66.7);
  const film=reel[reelIndex];
  coverProxy.poster=film.proxyPoster;coverProxy.src=film.proxy;
  cover.poster=film.poster;cover.src=film.video;
  el('cover-name').textContent=film.title;
  if(play)playReel();
}
cover.addEventListener('timeupdate',()=>{
  if(!dragging && !coverProxy.seeking && coverProxy.readyState && Math.abs(coverProxy.currentTime-cover.currentTime)>.14)coverProxy.currentTime=cover.currentTime;

  if(!dragging && !cover.paused && cover.currentTime>=Math.min(8,coverProxy.duration,cover.duration)-.1)selectCover(reelIndex+1,true);
});
reveal.oninput=()=>{manual=true;mix(Number(reveal.value));};
reveal.onpointerdown=()=>{manual=true;dragging=true;};
window.addEventListener('pointerup',()=>{dragging=false;});
reveal.onpointercancel=()=>{dragging=false;};
cover.onplay=()=>{toggle.textContent='Pause film';requestAnimationFrame(animateReveal);};
cover.onpause=()=>{toggle.textContent='Play film';coverProxy.pause();};
toggle.onclick=()=>cover.paused?playReel():cover.pause();
el('cover-next').onclick=()=>selectCover(reelIndex+1,!cover.paused);
cover.onended=()=>selectCover(reelIndex+1,true);
selectCover(0,!reduced);
new IntersectionObserver(([entry])=>{if(!entry.isIntersecting)cover.pause();}).observe(cover);
const renderRows=document.querySelectorAll('.render-row');
for(const row of renderRows){
  const [proxy,film]=row.querySelectorAll('video'), button=row.querySelector('button');
  const pause=()=>{film.pause();proxy.pause();button.textContent='Play pair';};
  button.onclick=async()=>{
    if(!film.paused){pause();return;}
    for(const other of renderRows)if(other!==row && !other.querySelectorAll('video')[1].paused)other.querySelector('button').click();
    for(const v of [proxy,film])if(!v.src)v.src=v.dataset.src;
    if(film.currentTime>=Math.min(proxy.duration,film.duration)-.18)film.currentTime=proxy.currentTime=0;
    try{await Promise.all([film.play(),proxy.play()]);button.textContent='Pause';}catch{pause();}
  };
  film.ontimeupdate=()=>{if(!film.paused && proxy.readyState && Math.abs(proxy.currentTime-film.currentTime)>.15)proxy.currentTime=film.currentTime;};
  proxy.onended=film.onended=pause;
  new IntersectionObserver(([entry])=>{if(!entry.isIntersecting)pause();}).observe(row);
}
const filmDialog=el('film-dialog'), detail=el('dialog-film'), detailProxy=el('detail-proxy');
const detailPair=makePair(detailProxy,detail,el('detail-play'),el('detail-seek'),el('detail-time'),el('detail-status'));
const resetDetail=installWipe(el('detail-stage'),'Compare clay proxy and final film');
for(const card of document.querySelectorAll('[data-film]')){
  card.onclick=()=>{
    const film=featured.find(i=>i.id===card.dataset.film);
    cover.pause();detailPair.prepare();resetDetail();detailProxy.poster=film.proxyPoster;detailProxy.src=film.proxy;detail.poster=film.poster;detail.src=film.video;
    el('dialog-title').textContent=card.querySelector('span').textContent;
    el('dialog-desc').textContent=film.desc;
    const map=card.closest('.plan-stage')?.querySelector('.plan-image') || card.querySelector('.map-inset');
    el('dialog-map').hidden=!map;
    if(map)el('dialog-map').href=map.src;
    const open=()=>filmDialog.showModal();
    if(document.startViewTransition && !reduced){
      card.querySelector('video,img').style.viewTransitionName='film-selection';
      document.startViewTransition(()=>{card.querySelector('video,img').style.viewTransitionName='';detail.style.viewTransitionName='film-selection';open();}).finished.finally(()=>detail.style.viewTransitionName='');
    }else open();

  };
}
el('close-film').onclick=()=>filmDialog.close();
filmDialog.onclose=()=>{detailPair.pause();for(const video of [detail,detailProxy]){video.removeAttribute('src');video.load();}};

// Only decode exhibit clips that are visible in the gallery.
const visibleExhibits=new Set();
function updateExhibit(video){
  if(document.hidden || filmDialog.open || !visibleExhibits.has(video)){video.pause();return;}
  if(!video.src)video.src=video.dataset.src;
  video.play().catch(()=>{});
}
const exhibitObserver=new IntersectionObserver(entries=>{
  for(const entry of entries){
    const v=entry.target;
    if(entry.intersectionRatio>=.25)visibleExhibits.add(v);else visibleExhibits.delete(v);
    updateExhibit(v);
  }
},{threshold:[0,.25]});
document.querySelectorAll('video.map-still').forEach(v=>exhibitObserver.observe(v));
const refreshExhibits=()=>visibleExhibits.forEach(updateExhibit);
document.addEventListener('visibilitychange',refreshExhibits);
new MutationObserver(refreshExhibits).observe(filmDialog,{attributes:true,attributeFilter:['open']});

const buildFilm=el('build-film');
let buildStarted=false;
const buildObserver=new IntersectionObserver(([entry])=>{
  if(!entry.isIntersecting){buildFilm.pause();return;}
  if(!reduced && !buildStarted){buildStarted=true;buildFilm.play().catch(()=>{});}
},{threshold:.35});
buildObserver.observe(buildFilm);
buildFilm.ontimeupdate=()=>{
  const t=buildFilm.currentTime;
  el('build-step').textContent=t<1.75?'Input staging chart':t<5.5?'Intent · routes and constraints':t<9.84?'Director · shot beats':t<19.84?'Scene code · set and cast':t<29.4?'Executed proxy':'D1 render';
};
el('build-replay').onclick=()=>{buildFilm.currentTime=0;buildFilm.play().catch(()=>{});};

document.querySelectorAll('[data-build-time]').forEach(button=>button.onclick=()=>{buildFilm.currentTime=Number(button.dataset.buildTime);buildFilm.play().catch(()=>{});});

for(const choice of document.querySelectorAll('[data-plan]')){
  choice.onclick=()=>{
    for(const other of document.querySelectorAll('[data-plan]')){
      const active=other===choice;
      other.setAttribute('aria-pressed',String(active));
      el(other.getAttribute('aria-controls')).hidden=!active;
    }
  };
}
