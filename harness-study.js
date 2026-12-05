(() => {
  const study = document.querySelector('.harness-study');
  const film = study.querySelector('#harness-film');
  const clay = study.querySelector('#harness-clay');
  const wipe = study.querySelector('#harness-wipe');
  const start = study.querySelector('#harness-start');
  const exhibit = study.querySelector('#harness-exhibit');
  const note = study.querySelector('#harness-note');
  const buttons = [...study.querySelectorAll('[data-build-time]')];
  const base = 'selections/futsal-build/';
  const notes = [
    'The parser reads the ball, the attacker, the defender and the finish from the staging diagram.',
    'The director schedules the push at 3.3 s, the pass at 4.6 s and the regain at 6.5 s.',
    'Linked HY-Motion priors drive the attacker. The defender opens with a held rig pose.',
    'The archived scene builds up in one fixed view. The cyan and amber skeletons in the film compare the prior with the bound pose.',
    'Round 1 returned for revision. The near leg obscures the passing ball from the original camera.',
    'Round 2 widened the stance and moved the camera ahead of the ball. The pass cleared review with a 24.5° angle against the 25° target.',
    'Drag the divider to follow the pass and regain in the final hand-omitted proxy and its render.'
  ];
  const board = 'capability-previews/night_futsal-reference-0.jpg';
  const regions = [[680,480,1870,690,'Ball path'],[370,560,640,860,'Attacker at the start'],[1030,310,1290,600,'Defender at the pass'],[1880,575,1995,655,'End mark']];
  const motion = [[0,'Approach'],[.7,'Sole stop'],[2,'Shoulder feint'],[3,'Inside-foot push'],[3.4,'Outside run'],[5.6,'Turn back'],[6,'Regain the ball'],[6.6,'Dribble out']];
  const code = ['{"id": "floor", "category": "ground", …}', 'people = [ents["A1"], ents["A2"]]', '_e["track"][_k]["pos"] =\n    [float(ball[_k][0]), float(ball[_k][1]), 0.11]', 'ents["A1"]["track"]'];
  let chapter = -1, detail = '', started = false;
  function picture(src, alt) {
    return '<img src="'+src+'" alt="'+alt+'">';
  }
  function select(index) {
    chapter = index;
    detail = '';
    buttons.forEach((b,i) => i === index ? b.setAttribute('aria-current','step') : b.removeAttribute('aria-current'));
    note.textContent = notes[index];
    wipe.hidden = clay.hidden = index !== 6;
    if (index !== 6) clay.pause();
    else if (!clay.hasAttribute('src')) { clay.preload='auto'; clay.src=clay.dataset.src; clay.load(); }
    if (index === 0) exhibit.innerHTML = '<div style="position:relative;overflow:hidden">'+picture(board,'Original annotated court diagram')+'<span class="mark"></span></div><output></output>';
    if (index === 1 || index === 6) exhibit.innerHTML = picture(base+'routes.svg','Planned ball path and outside run');
    if (index === 2) exhibit.innerHTML = picture('capability-previews/night_futsal-reference-1.jpg','Attacker in orange and defender in blue')+'<output></output>';
    if (index === 4 || index === 5) exhibit.innerHTML = '<div class="review-grid">'+[1,2].map(r=>'<figure>'+picture(base+'review-'+r+'.jpg','Court view from verifier round '+r)+'<figcaption>Round '+r+' · frame 111</figcaption></figure>').join('')+'</div>';
  }
  function syncClay() {
    if (chapter !== 6 || !clay.readyState || !Number.isFinite(clay.duration)) return;
    const t = Math.min(clay.duration,Math.max(0,film.currentTime-35));
    if (!clay.seeking && Math.abs(clay.currentTime-t) > .10) clay.currentTime=t;
    if (film.paused || t >= clay.duration) clay.pause();
    else if (clay.paused) clay.play().catch(()=>{});
  }
  function refresh() {
    if (!started) return;
    const t = film.currentTime;
    const index = buttons.findLastIndex(b=>Number(b.dataset.buildTime)<=t+.001);
    if (index !== chapter) select(index);
    if (index === 0) {
      const [x,y,X,Y,label] = regions[Math.min(3,Math.floor(t/1.25))];
      Object.assign(exhibit.querySelector('.mark').style,{left:x/20.48+'%',top:y/11.52+'%',width:(X-x)/20.48+'%',height:(Y-y)/11.52+'%'});
      exhibit.querySelector('output').textContent = label;
    } else if (index === 2) {
      const court = t-10;
      const m = motion.findLastIndex(([from])=>from<=court);
      exhibit.querySelector('output').textContent = motion[m][1]+' · '+motion[m][0].toFixed(1)+'–'+(motion[m+1]?.[0]??10).toFixed(1)+' s on court';
    } else if (index === 3) {
      const stage = Math.min(3,Math.floor((t-17)/1.5));
      if (detail !== stage) {
        detail = stage;
        exhibit.innerHTML = (stage < 3 ? picture(base+'build-'+stage+'.jpg','Fixed camera, scene assembly') : '<video muted playsinline preload="auto" src="'+base+'bound.mp4"></video>')+'<output></output><pre></pre>';
        exhibit.querySelector('output').textContent = ['Court geometry','Attacker and defender','Ball at the pass','Bound movement'][stage];
        exhibit.querySelector('pre').textContent = code[stage];
      }
      const bound=exhibit.querySelector('video');
      if (bound) {
        if (bound.readyState && Math.abs(bound.currentTime-Math.min(bound.duration,t-21.5))>.10) bound.currentTime=Math.min(bound.duration,t-21.5);
        if (film.paused) bound.pause(); else if (bound.paused && !bound.ended) bound.play().catch(()=>{});
      }
    } else syncClay();
  }
  function begin() { started=true;start.hidden=true;film.controls=true;refresh(); }
  start.onclick=()=>film.play().catch(()=>{});
  buttons.forEach(b=>b.onclick=()=>{film.currentTime=Number(b.dataset.buildTime);begin();film.play().catch(()=>{});});
  wipe.oninput=()=>study.querySelector('.harness-screen').style.setProperty('--split',wipe.value+'%');
  film.addEventListener('play',begin);
  for(const event of ['timeupdate','seeked','pause','ended']) film.addEventListener(event,refresh);
  clay.addEventListener('loadeddata',syncClay);
  new IntersectionObserver(([entry])=>{if (!entry.isIntersecting) film.pause();}).observe(film);
})();
