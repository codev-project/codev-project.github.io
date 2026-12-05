'use strict';
(async () => {
  const response = await fetch('film-program.json?v=case-titles');
  if (!response.ok) return;
  const films = await response.json();
  const byId = new Map(films.map(film => [film.id, film]));
  const headliners=new Set(Array.from(document.querySelectorAll('#showcase [data-screening], .dimension-leads [data-screening]'), button=>button.dataset.screening));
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
      ref.replaceChildren(thumbnail,film.referenceLabel||'Input reference ↗');
    }
    modal.querySelector('[role=status]').textContent='';
    timeline.value=0;clock.value='';
    const outputs=comparison
      ? [['CodeV',film.benchmark?.film||film.film,film.benchmark?.poster||film.poster],...Object.entries(film.direct).map(([name,v])=>[name+' · direct',v.video,v.poster])]
      : [['Executed proxy',film.proxy,''],[film.renderer,film.film,film.poster]];
    const wall=modal.querySelector('.program-screens');
    wall.classList.toggle('three-up',comparison);
    let startOnOpen=card.closest('.program-rail') && !comparison;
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
  function mountCasePreview(frame,button,film) {
    frame.classList.add('diagram-card','more-wipe-card');
    const stage=document.createElement('div');
    stage.className='wipe system-wipe';
    stage.dataset.title=film.title;
    const still=button.classList.contains('program-card');
    for(const role of ['film','proxy']) {
      const media=document.createElement(still?'img':'video');
      media.className=role==='film'?'study-preview':'study-preview wipe-front';
      if(still){
        media.loading='lazy';
        media.alt=role==='film'?film.renderer:'Proxy';
        media.src=role==='film' && film.cardPoster ? film.cardPoster : 'capability-previews/more/'+film.id+'-'+role+'.jpg';
      }else{
        media.muted=media.playsInline=true;
        media.loop=role==='film';
        media.preload='none';
        media.dataset.src='capability-previews/more/'+film.id+'-'+role+'.mp4';
        media.setAttribute('aria-label',role==='film'?film.renderer:'Proxy');
      }
      stage.append(media);
    }
    frame.insertBefore(stage,button);
    if(still)installWipe(stage,film.title,33);
    else{
      setupExhibitWipe(stage);
      stage.querySelectorAll('video').forEach(video=>exhibitObserver.observe(video));
    }
    if(film.diagramThumb) frame.append(diagramLink(film));
  }
  function card(film,comparison) {
    const button=document.createElement('button');
    button.type='button';button.className='program-card';button.dataset.caseId=film.id;
    button.setAttribute('aria-haspopup','dialog');

    const name=document.createElement('span');name.textContent=film.title;
    const label=document.createElement('small');label.textContent=comparison?'Three-model comparison':film.renderer;
    if(comparison) {
      const img=new Image();img.loading='lazy';img.alt='';img.src=film.benchmark?.poster||film.poster;button.append(img);
    }
    button.append(name,label);button.onclick=()=>open(film,button,comparison);
    if(comparison) return button;
    const frame=document.createElement('div');
    frame.append(button);
    mountCasePreview(frame,button,film);
    return frame;
  }
  for(const button of document.querySelectorAll('[data-screening]')){
    const film=byId.get(button.dataset.screening);
    button.onclick=()=>open(film,button);
    if(button.closest('.dimension-leads')) mountCasePreview(button.parentElement,button,film);
  }
  for(const rail of document.querySelectorAll('[data-program]')) {
    const key=rail.dataset.program;
    const selected=key==='comparison'
      ? ['archive-showcase_pov_01_clocktower_aerial','archive-showcase_pov_02_cartoon_seatown_walk','archive-user_drone_chase_car_swat','archive-kgej1ybjjm'].map(id=>byId.get(id))
      : films.filter(f=>f.sections.includes(key) && !headliners.has(f.id));
    rail.style.setProperty('--study-count',selected.length);
    rail.replaceChildren(...selected.map(f=>card(f,key==='comparison')));
  }
})();
