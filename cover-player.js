'use strict';
const coverElement = id => document.getElementById(id);
const cover=coverElement('cover-film'), coverProxy=coverElement('cover-proxy');
const reveal=coverElement('cover-reveal'), toggle=coverElement('cover-play');
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
const reel=[
  ['club-shot','Pool Game','Pool Game'],
  ['soccer','Soccer Play: Through the Legs','Soccer Play'],
  ['stone','One White Stone','One White Stone'],
  ['ice-stop','Brake and Spray Ice','Ice stop'],
  ['colossus','A Colossus Sweeps Past the Camera','Colossus'],
  ['eye','An Eye Opens to Reveal a Slit Pupil','Slit pupil'],
].map(([key,title,shortTitle])=>{
  if(key==='stone'){
    const base='film-first/staging-media/11_go_room';
    return {key,title,shortTitle,video:base+'-film.mp4',proxy:base+'-proxy.mp4',
      poster:base+'-poster.jpg',proxyPoster:base+'-proxyPoster.jpg',thumbnail:base+'-poster.jpg'};
  }
  const soccer=key==='soccer';
  const base=soccer?'capability-previews/night_futsal-wipe':'renderer-films/'+key;
  const clip=key==='ice-stop'?base+'-brake':base;
  const end=soccer?'-full':'';
  return {key,title,shortTitle,video:clip+'-d1'+end+'.mp4'+(soccer || key==='club-shot'?'?v=audio':''),proxy:clip+'-proxy'+end+'.mp4',
    poster:base+'-d1'+end+'.jpg',proxyPoster:base+'-proxy'+end+'.jpg',
    thumbnail:soccer || key==='eye'?base+'-d1'+end+'.jpg':base+'-thumb.webp'};
});
const boards={
  stone:['film-first/staging-media/11_go_room-reference.jpg','Staging diagram'],
  'club-shot':['renderer-films/club-shot-table-axis.jpg','Shot plan','renderer-films/club-shot-table-axis.webp'],
  'ice-stop':['renderer-films/ice-stop-staging.jpg','Skating route','renderer-films/ice-stop-board-large.webp'],
  'soccer':['capability-previews/night_futsal-reference-0.jpg','Movement diagram']
};
const boardButton=coverElement('cover-inputs');
const picker=coverElement('cover-picker');
const coverButtons=reel.map((film,index)=>{
  const button=document.createElement('button');
  button.type='button';
  button.setAttribute('aria-label','Play '+film.title);
  button.title=film.title;
  const image=new Image();image.alt='';image.fetchPriority='low';image.src=film.thumbnail;
  const label=document.createElement('span');label.textContent=film.shortTitle;
  button.append(image,label);
  button.onclick=()=>selectCover(index,true);
  picker.append(button);
  return button;
});
let reelIndex=0, manual=false, dragging=false;
function mix(amount){
  reveal.value=amount;
  cover.parentElement.style.setProperty('--boundary',amount+'%');
  coverElement('cover-proxy-label').hidden=amount<12;
  coverElement('cover-final-label').hidden=amount>88;
}
function openingShare(){
  return ['colossus','eye'].includes(reel[reelIndex].key)?100:75;
}
function wipeSeconds(){
  return { 'ice-stop':1.45 }[reel[reelIndex].key]||1.8;
}
let revealFrame;
function ease(progress){
  const t=Math.max(0,Math.min(1,progress));
  return t*t*(3-2*t);
}
function animateReveal(){
  if(manual || reduced)return;
  const elapsed=cover.currentTime/cover.playbackRate;
  const duration=wipeSeconds();
  mix(openingShare()*(1-ease(elapsed/duration)));
  if(!cover.paused && elapsed<duration)revealFrame=requestAnimationFrame(animateReveal);
}
// Use source seconds throughout. Never stretch a shorter companion to fit the film.
function syncCompanion(film,other){
  if(!other.readyState || other.seeking || !Number.isFinite(other.duration))return;
  const t=film.currentTime;
  if(t>=other.duration){
    if(!other.paused)other.pause();
    if(other.currentTime<other.duration)other.currentTime=other.duration;
  }else if(Math.abs(t-other.currentTime)>.10)other.currentTime=t;
}
function playCompanion(film,other){
  syncCompanion(film,other);
  if(film.currentTime>=other.duration)return Promise.resolve();
  return other.play();
}
function playReel(){Promise.all([cover.play(),playCompanion(cover,coverProxy)]).catch(()=>{if(cover.paused)coverProxy.pause();});}
function selectCover(i,play){
  reelIndex=i%reel.length;manual=false;mix(openingShare());
  const film=reel[reelIndex];
  for(const [video,src,poster] of [[cover,film.video,film.poster],[coverProxy,film.proxy,film.proxyPoster]]){
    if(video.getAttribute('src')!==src){video.poster=poster;video.src=src;}
    else if(video.currentTime>0)video.currentTime=0;
    video.defaultPlaybackRate=video.playbackRate=1;
  }
  coverElement('cover-name').textContent=film.title;
  const board=boards[film.key];
  boardButton.hidden=!board;
  if(board){
    boardButton.querySelector('img').src=board[2] || board[0];
    boardButton.querySelector('.board-caption').textContent=board[1]+' ↗';
  }
  coverButtons.forEach((button,n)=>button.setAttribute('aria-pressed',String(n===reelIndex)));
  if(play){
    playReel();
    cancelAnimationFrame(revealFrame);
    revealFrame=requestAnimationFrame(animateReveal);
  }
}
cover.addEventListener('timeupdate',()=>{
  if(!dragging)syncCompanion(cover,coverProxy);
});
reveal.oninput=()=>{manual=true;mix(Number(reveal.value));};
reveal.onpointerdown=()=>{manual=true;dragging=true;};
window.addEventListener('pointerup',()=>{dragging=false;});
reveal.onpointercancel=()=>{dragging=false;};
cover.onplay=()=>{toggle.textContent='Pause loop';cancelAnimationFrame(revealFrame);revealFrame=requestAnimationFrame(animateReveal);};
cover.onpause=()=>{toggle.textContent='Play loop';coverProxy.pause();};
toggle.onclick=()=>cover.paused?playReel():cover.pause();
coverElement('cover-next').onclick=()=>selectCover(reelIndex+1,!cover.paused);
const clubReferences=coverElement('club-references');
let resumeAfterBoard=false;
boardButton.onclick=()=>{
  const film=reel[reelIndex], [source,label]=boards[film.key];
  resumeAfterBoard=!cover.paused;cover.pause();
  coverElement('club-refs-title').textContent=film.title+' · '+label;
  const image=coverElement('cover-board-full');
  image.alt=label+' for '+film.title;image.src=source;
  clubReferences.showModal();
};
clubReferences.addEventListener('close',()=>{if(resumeAfterBoard)playReel();});
cover.onended=()=>selectCover(reelIndex+1,true);
selectCover(0,!reduced);
new IntersectionObserver(([entry])=>{if(!entry.isIntersecting)cover.pause();}).observe(cover);
