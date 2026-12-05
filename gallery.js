'use strict';
const el = id => document.getElementById(id);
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
  function duration(){return a.readyState ? b.duration : NaN;}
  function refresh(){
    const d=duration(), finite=Number.isFinite(d)&&d>0;
    play.disabled=!finite; seek.disabled=!finite;
    seek.max=finite?d:0; seek.value=b.currentTime||0;
    time.textContent=finite?b.currentTime.toFixed(1)+' / '+d.toFixed(1)+' s':'';
  }
  function pause(){request++;clips.forEach(v=>v.pause());play.textContent='Play both';}
  function jump(t){
    pause(); const d=duration();
    if(Number.isFinite(d)) clips.forEach(v=>{v.currentTime=Math.max(0,Math.min(t,v.duration));});
    refresh();
  }
  clips.forEach(v=>{
    v.addEventListener('loadedmetadata',()=>{
      if(startTime>0 && v.duration>0) v.currentTime=Math.min(startTime,v.duration);
      refresh();
    });
    if(v===b)v.addEventListener('ended',pause);
    v.addEventListener('error',()=>{pause();status.textContent='This video could not load. Reopen the scene to retry.';});
  });
  b.addEventListener('timeupdate',()=>{
    if(!b.paused)syncCompanion(b,a);
    refresh();
  });
  play.onclick=async()=>{
    if(!b.paused) return pause();
    if(b.ended || b.currentTime>=duration()) jump(0);
    const version=++request;
    try{await Promise.all([b.play(),playCompanion(b,a)]); if(version===request) play.textContent='Pause';}
    catch{if(version===request){pause();status.textContent='Playback was interrupted. Press play to retry.';}}
  };
  seek.oninput=()=>jump(Number(seek.value));
  return {pause,jump,prepare(t=0){pause();startTime=t;status.textContent='';play.disabled=true;seek.disabled=true;time.textContent='';}};
}
function installWipe(stage, label, initial=45) {
  const seam=document.createElement('span');
  seam.className='wipe-seam';
  const knob=document.createElement('span');
  knob.className='wipe-knob'; knob.textContent='‹ ›';
  const slider=document.createElement('input');
  slider.type='range'; slider.className='wipe-control';
  slider.min='0'; slider.max='100'; slider.step='1'; slider.value=String(initial);
  slider.setAttribute('aria-label',label+' — reveal proxy');
  function update() {
    const n=Number(slider.value);
    stage.style.setProperty('--cut',n+'%');
    stage.style.setProperty('--tilt',Math.min(7,n,100-n)+'%');
    slider.setAttribute('aria-valuetext',n+' percent proxy');
  }
  slider.oninput=update;
  stage.append(seam,knob,slider);update();
  return () => {slider.value=String(initial);update();};
}

let stopActiveStudy;
for(const study of document.querySelectorAll('.render-study')){
  const [film,proxy]=study.querySelectorAll('video');
  const button=study.querySelector('button');
  const title=study.querySelector('figcaption span').textContent;
  installWipe(study.querySelector('.wipe'),title+' — compare proxy and render');
  let active=false;
  function pause(){
    active=false;
    film.pause();proxy.pause();
    button.textContent='Play';button.setAttribute('aria-label','Play '+title);
    if(stopActiveStudy===pause)stopActiveStudy=null;
  }
  let pointerStart;
  const wipe=study.querySelector('.wipe');
  wipe.addEventListener('pointerdown', e=>{pointerStart=[e.clientX,e.clientY];});
  wipe.addEventListener('pointerup', e=>{
    if(pointerStart && !active && Math.hypot(e.clientX-pointerStart[0],e.clientY-pointerStart[1])<5) button.click();
    pointerStart=null;
  });
  button.onclick=()=>{
    if(active){pause();return;}
    stopActiveStudy?.();
    stopActiveStudy=pause;active=true;
    for(const video of [film,proxy])if(!video.src)video.src=video.dataset.src;
    if(film.ended)film.currentTime=proxy.currentTime=0;
    button.textContent='Pause';button.setAttribute('aria-label','Pause '+title);
    Promise.all([film.play(),playCompanion(film,proxy)]).catch(error=>{
      if(error.name!=='AbortError')pause();
    });
  };
  film.ontimeupdate=()=>{
    if(active)syncCompanion(film,proxy);
  };
  film.onended=pause;
  new IntersectionObserver(([entry])=>{if(!entry.isIntersecting && active)pause();}).observe(study);
}
const filmDialog=el('film-dialog'), detail=el('dialog-film'), detailProxy=el('detail-proxy');
const detailPair=makePair(detailProxy,detail,el('detail-play'),el('detail-seek'),el('detail-time'),el('detail-status'));
const resetDetail=installWipe(el('detail-stage'),'Compare clay proxy and final film');
for(const card of document.querySelectorAll('[data-film]')){
  card.onclick=()=>{
    const film=featured.find(i=>i.id===card.dataset.film);
    cover.pause();detailPair.prepare();resetDetail();detailProxy.poster=film.proxyPoster;detailProxy.src=film.proxy;detail.poster=film.poster;detail.src=film.video;
    el('dialog-title').textContent=film.title;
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
function setupExhibitWipe(stage){
  const [film,proxy]=stage.querySelectorAll('video');
  installWipe(stage,stage.dataset.title+' — drag to compare proxy and render',33);
  if(!film) return;
  film.addEventListener('timeupdate',()=>{
    if(!film.paused){
      syncCompanion(film,proxy);
      if(proxy.paused && film.currentTime<proxy.duration)playCompanion(film,proxy).catch(()=>{});
    }
  });
}
const visibleExhibits=new Set();
function updateExhibit(video){
  if(document.hidden || document.querySelector('dialog[open]') || !visibleExhibits.has(video)){video.pause();return;}
  if(!video.src)video.src=video.dataset.src;
  const master=video.matches('.system-wipe .wipe-front') && video.previousElementSibling;
  (master ? playCompanion(master,video) : video.play()).catch(()=>{});
}
const exhibitObserver=new IntersectionObserver(entries=>{
  for(const entry of entries){
    const v=entry.target;
    if(entry.intersectionRatio>=.25)visibleExhibits.add(v);else visibleExhibits.delete(v);
    updateExhibit(v);
  }
},{threshold:[0,.25]});
document.querySelectorAll('.system-wipe').forEach(setupExhibitWipe);
document.querySelectorAll('video.map-still, video.study-preview').forEach(v=>exhibitObserver.observe(v));
const refreshExhibits=()=>visibleExhibits.forEach(updateExhibit);
document.addEventListener('visibilitychange',refreshExhibits);
for(const dialog of document.querySelectorAll('dialog'))new MutationObserver(refreshExhibits).observe(dialog,{attributes:true,attributeFilter:['open']});

const productionFilms = Array.from(document.querySelectorAll('.production-case video'));
for (const film of productionFilms) {
  const buttons = Array.from(film.closest('article').querySelectorAll('[data-build-time]'));
  function reflectChapter() {
    const current = buttons.filter(button => Number(button.dataset.buildTime) <= film.currentTime + .001).pop();
    const caption=film.closest('article').querySelector('.build-caption');
    if(caption && current && caption.textContent!==current.dataset.caption)caption.textContent=current.dataset.caption;
    for (const button of buttons) {
      if (button === current) button.setAttribute('aria-current','step');
      else button.removeAttribute('aria-current');
    }
  }
  for (const button of buttons) {
    button.onclick = () => {
      film.currentTime = Number(button.dataset.buildTime);
      reflectChapter();
      film.play().catch(()=>{});
    };
  }
  film.addEventListener('play', () => {
    for (const other of productionFilms) if (other !== film) other.pause();
  });
  film.addEventListener('timeupdate',reflectChapter);
  film.addEventListener('seeked',reflectChapter);
  reflectChapter();
  let firstView = true;
  new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) film.pause();
    else if (firstView && film === productionFilms[0] && !reduced && productionFilms.every(v=>v.paused)) film.play().catch(()=>{});
    if (entry.isIntersecting) firstView = false;
  }, {threshold:.35}).observe(film);
}

for(const choice of document.querySelectorAll('[data-plan]')){
  choice.onclick=()=>{
    for(const other of document.querySelectorAll('[data-plan]')){
      const active=other===choice;
      other.setAttribute('aria-pressed',String(active));
      el(other.getAttribute('aria-controls')).hidden=!active;
    }
  };
}

function revealBenchmark() {
  if (location.hash === '#results') el('results').open = true;
}
window.addEventListener('hashchange', revealBenchmark);
document.querySelectorAll('a[href="#results"]').forEach(link => {
  link.addEventListener('click', () => { el('results').open = true; });
});
revealBenchmark();

const posterObserver = new IntersectionObserver(entries => {
  for(const entry of entries){
    if(!entry.isIntersecting)continue;
    const video=entry.target;
    video.poster=video.dataset.poster;
    posterObserver.unobserve(video);
  }
}, {rootMargin:'120px'});
document.querySelectorAll('video[data-poster]').forEach(video=>posterObserver.observe(video));

for (const block of document.querySelectorAll('.comparison-block')) {
  function choose(buttons, selected) {
    for (const button of buttons) {
      const active = button === selected;
      const panel = document.getElementById(button.getAttribute('aria-controls'));
      button.setAttribute('aria-pressed', String(active));
      panel.hidden = !active;
      const reference = block.querySelector(`[data-reference-for="${panel.id}"]`);
      if (reference) reference.hidden = !active;
      if (!active) for (const video of panel.querySelectorAll('video')) video.pause();
    }
  }
  const categories = block.querySelectorAll('[data-group]');
  for (const button of categories) button.onclick = () => choose(categories, button);
  for (const group of block.querySelectorAll('.compare-group')) {
    const picks = group.querySelectorAll('[data-pick]');
    for (const button of picks) button.onclick = () => choose(picks, button);
  }
}

for(const row of document.querySelectorAll('.model-row')){
  const videos=Array.from(row.querySelectorAll('video'));
  const button=row.querySelector('button'), seek=row.querySelector('input'), clock=row.querySelector('output');
  let master, visible=false, manualPause=false, generation=0;
  function pause(){
    generation++;
    videos.forEach(v=>v.pause());
    button.textContent='Play';
  }
  function update(){
    seek.value=master.currentTime;
    clock.value=master.currentTime.toFixed(1)+' / '+master.duration.toFixed(1)+' s';
  }
  function play(){
    if(!master || row.closest("[hidden]") || !visible || manualPause || document.hidden || document.querySelector('dialog[open]'))return;
    const ticket=++generation;
    if(master.ended)videos.forEach(v=>{v.currentTime=0;});
    button.textContent='Pause';
    Promise.all(videos.map(v=>v===master?v.play():playCompanion(master,v))).catch(()=>{
      if(ticket===generation)pause();
    });
  }
  for(const video of videos)video.addEventListener('loadedmetadata',()=>{
    if(master || videos.some(v=>!Number.isFinite(v.duration)))return;
    master=videos.reduce((a,b)=>a.duration>=b.duration?a:b);
    seek.max=master.duration;seek.disabled=false;update();
    master.ontimeupdate=()=>{
      if(!master.paused)for(const v of videos)if(v!==master)syncCompanion(master,v);
      update();
    };
    master.onended=play;
    play();
  });
  function refresh(){
    if(!visible || document.hidden || document.querySelector('dialog[open]')){pause();return;}
    for(const v of videos)if(!v.src){v.preload="metadata";v.src=v.dataset.src;}
    play();
  }
  button.onclick=()=>{
    manualPause=button.textContent==='Pause';
    if(manualPause)pause();else refresh();
  };
  seek.oninput=()=>{
    manualPause=true;pause();
    for(const v of videos)v.currentTime=Math.min(Number(seek.value),v.duration);
    update();
  };
  new IntersectionObserver(([entry])=>{
    visible=entry.isIntersecting && entry.intersectionRatio>=.45;
    refresh();
  },{threshold:[0,.45]}).observe(row);
  document.addEventListener('visibilitychange',refresh);
  for(const dialog of document.querySelectorAll('dialog'))new MutationObserver(refresh).observe(dialog,{attributes:true,attributeFilter:['open']});
}
