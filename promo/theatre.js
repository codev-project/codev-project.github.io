'use strict';
(() => {
  const launch=document.querySelector('.trailer-launch');
  const modal=document.querySelector('#trailer-theatre');
  const film=document.querySelector('#project-trailer');
  const proxy=document.querySelector('#trailer-proxy');
  const stage=film.parentElement;
  const divider=stage.querySelector('input');
  const seek=modal.querySelector('.trailer-time');
  const play=modal.querySelector('.trailer-play');
  const background=document.querySelector('#cover-film');
  const starts=[0,6.5,10.5,16,22,28,34,38.5];
  let manual=false,resumeHero=false,frame;
  function boundary(value){
    stage.style.setProperty('--split',value+'%');
    divider.value=value;
  }
  function update(){
    const t=film.currentTime;
    const start=starts.filter(s=>s<=t).pop();
    if(!manual){
      const p=Math.min(1,(t-start)/(start===34?2.2:1.2));
      boundary(start===38.5?0:75*(1-p*p*(3-2*p)));
    }
    if(proxy.readyState && !proxy.seeking && Math.abs(proxy.currentTime-t)>.12)proxy.currentTime=t;
    seek.value=t;
  }
  function tick(){update();if(!film.paused)frame=requestAnimationFrame(tick);}
  function run(){
    if(film.ended){film.currentTime=0;proxy.currentTime=0;}
    Promise.all([film.play(),proxy.play()]).catch(()=>{film.pause();proxy.pause();});
  }
  film.onplay=()=>{play.textContent='Pause';cancelAnimationFrame(frame);tick();};
  film.onpause=()=>{play.textContent='Play';proxy.pause();cancelAnimationFrame(frame);};
  film.onended=()=>{play.textContent='Replay';proxy.pause();update();};
  film.onloadedmetadata=()=>{seek.max=film.duration;};
  play.onclick=()=>film.paused?run():film.pause();
  divider.oninput=()=>{manual=true;boundary(Number(divider.value));};
  modal.querySelector('.trailer-auto').onclick=()=>{manual=false;update();};
  seek.oninput=()=>{film.currentTime=proxy.currentTime=Number(seek.value);update();};
  launch.addEventListener('click', e=>{
    if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
    e.preventDefault();resumeHero=!background.paused;background.pause();manual=false;
    modal.showModal();boundary(75);
    if(!film.src){film.src='promo/three-dimensions-render.mp4?v=guided-ben';proxy.src='promo/three-dimensions-proxy.mp4?v=guided-ben';}
    film.currentTime=proxy.currentTime=0;run();
  });
  modal.onclose=()=>{film.pause();proxy.pause();launch.focus({preventScroll:true});if(resumeHero&&background.getBoundingClientRect().bottom>0)document.querySelector('#cover-play').click();};
  modal.onclick=e=>{if(e.target===modal)modal.close();};
})();
