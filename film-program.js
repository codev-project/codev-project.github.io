'use strict';
(async () => {
  const response = await fetch('film-program.json?v=case-names-2');
  if (!response.ok) return;
  const films = await response.json();
  const byId = new Map(films.map(film => [film.id, film]));
  const modal = document.querySelector('#program-viewer');
  const playing = modal.querySelector('.program-play');
  const timeline = modal.querySelector('input');
  const clock = modal.querySelector('output');
  let players = [];
  let master;
  let version = 0;
  let running = false;
  let sourceCard;
  const clockText = t => Number.isFinite(t) ? t.toFixed(1) : '0.0';
  function pause() {
    version++;
    running=false;
    players.forEach(video=>video.pause());
    playing.textContent='Play together';
  }
  function limits() {
    const end=master?.duration;
    const ready=players.every(v=>v.readyState>0) && Number.isFinite(end) && end>0;
    playing.disabled=timeline.disabled=!ready;
    timeline.max=ready?end:0;
    return ready?end:0;
  }
  function time() {
    const end=limits();

    if (!master || !end) return;
    if (running) {
      for(const video of players)if(video!==master)syncCompanion(master,video);
    }
    timeline.value=Math.min(master.currentTime,end);
    clock.value=clockText(master.currentTime)+' / '+clockText(end)+' s';
  }
  async function play() {
    if(running) {pause();return;}
    const end=limits();
    if(!end) return;
    if(master.ended || master.currentTime>=end) players.forEach(v=>{v.currentTime=0;});
    const ticket=++version;
    running=true;
    try {
      await Promise.all(players.map(v=>v===master?v.play():playCompanion(master,v)));
      if(ticket===version) playing.textContent='Pause';
    } catch {
      if(ticket===version) {
        pause();
        modal.querySelector('[role=status]').textContent='Playback was interrupted. Press play to retry.';
      }
    }
  }
  playing.onclick=play;
  timeline.oninput=()=>{
    const t=Number(timeline.value); pause();
    for(const video of players) if(video.readyState) video.currentTime=Math.min(t,video.duration);
    clock.value=clockText(t)+' / '+clockText(Number(timeline.max))+' s';
  };
  function clean() {
    pause();
    for(const v of players) {v.onended=v.onloadedmetadata=v.onerror=v.ontimeupdate=null;v.removeAttribute('src');v.load();}
    players=[];master=null;
    modal.querySelector('.program-screens').replaceChildren();
  }
  function open(film,card,comparison=false) {
    clean();
    sourceCard=card;
    modal.querySelector('h2').textContent=film.title;
    modal.querySelector('.program-brief').textContent=film.description;
    const ref=modal.querySelector('.program-ref');
    ref.hidden=!film.reference;
    if(film.reference){
      ref.href=film.reference;
      const thumbnail=new Image();thumbnail.alt='';thumbnail.src=film.reference;
      const art=document.createElement('span');art.className='input-art';art.append(thumbnail);
      ref.replaceChildren(art,film.referenceLabel||'Input reference ↗');
    }
    modal.querySelector('[role=status]').textContent='';
    timeline.value=0;clock.value='';
    const outputs=comparison
      ? [['CodeV',film.benchmark?.film||film.film,film.benchmark?.poster||film.poster],...Object.entries(film.direct).map(([name,v])=>[name+' · direct',v.video,v.poster])]
      : [['Executed proxy',film.proxy,''],[film.renderer,film.film,film.poster]];
    const wall=modal.querySelector('.program-screens');
    wall.classList.toggle('three-up',comparison);
    let startOnOpen=!comparison;
    for(const [name,url,poster] of outputs) {
      const fig=document.createElement('figure');
      const label=document.createElement('figcaption');label.textContent=name;
      const v=document.createElement('video');v.muted=v.playsInline=true;v.preload='metadata';
      v.setAttribute('aria-label',name+' · '+film.title);if(poster) v.poster=poster;
      v.onloadedmetadata=()=>{
        time();
        if(startOnOpen && modal.open && limits()){
          startOnOpen=false;
          play();
        }
      };
      v.onerror=()=>{pause();modal.querySelector('[role=status]').textContent='A film could not load.';};
      v.src=url;fig.append(label,v);wall.append(fig);players.push(v);
    }
    if(!comparison){
      wall.classList.add('screen-wipe');
      installWipe(wall,'Drag to compare the moving proxy with '+film.renderer,33);
      if(film.diagramThumb) wall.append(diagramLink(film));
    }else{wall.classList.remove('screen-wipe');}
    master=players[comparison?0:1];
    master.ontimeupdate=time;
    master.onended=()=>{pause();time();};
    limits();
    modal.showModal();
  }
  modal.querySelector('.program-close').onclick=()=>modal.close();
  modal.addEventListener('click',event=>{if(event.target===modal)modal.close();});
  modal.onclose=()=>{clean();sourceCard?.focus({preventScroll:true});};
  function diagramLink(film) {
    const link=document.createElement('a');
    link.className='diagram-inset';
    link.href=film.reference;
    link.target='_blank';
    link.rel='noopener';
    link.setAttribute('aria-label','Open staging diagram for '+film.title);
    const img=new Image();
    img.src=film.diagramThumb;
    img.alt='';
    img.loading='lazy';
    link.append(img);
    return link;
  }
  for(const button of document.querySelectorAll('[data-screening], .program-card[data-case-id]')){
    const film=byId.get(button.dataset.screening || button.dataset.caseId);
    button.onclick=()=>open(film,button);
  }
})();
