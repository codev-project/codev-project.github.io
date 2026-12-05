(() => {
  const flow = document.querySelector('.agent-flow');
  if (!flow) return;
  const steps = [...flow.querySelectorAll('.flow-step')];
  const clips = steps.map(step => step.querySelector('video'));
  const slots = steps.map(step => step.querySelector('.flow-media'));
  const names = steps.map(step => step.querySelector('strong').textContent);
  const play = flow.querySelector('.flow-play');
  const modalPlay = flow.querySelector('.flow-modal-play');
  const dialog = flow.querySelector('dialog');
  const big = flow.querySelector('.flow-large-media');
  const prev = flow.querySelector('.flow-prev');
  const next = flow.querySelector('.flow-next');
  const status = flow.querySelector('.flow-status');
  let active = 0, running = false, finished = false, version = 0;
  function sync() {
    steps.forEach((step, i) => {
      if (i === active) step.setAttribute('aria-current', 'step');
      else step.removeAttribute('aria-current');
      const on = running && i === active;
      step.querySelector('.flow-glyph').textContent = on ? 'Ⅱ' : '▶';
      step.setAttribute('aria-label', (on ? 'Pause ' : 'Play ') + names[i] + '. ' + step.querySelector('.flow-desc').textContent);
    });
    play.textContent = modalPlay.textContent = running ? 'Pause sequence' : finished ? 'Replay sequence' : 'Play sequence';
    flow.querySelector('.flow-dialog-title').textContent = names[active];
    prev.disabled = active === 0;
    next.disabled = active === steps.length - 1;
  }
  function pause() {
    version++;
    running = false;
    clips[active].pause();
    sync();
  }
  function start(i, reset = false, follow = false) {
    const ticket = ++version;
    const was = active;
    clips[was].pause();
    active = i;
    if (dialog.open && !big.contains(clips[i])) {
      slots[was].append(clips[was]);
      big.append(clips[i]);
    }
    const video = clips[i];
    if (!video.hasAttribute('src')) video.src = video.dataset.clip;
    if (reset || i !== was || video.ended) video.currentTime = 0;
    finished = false;
    running = true;
    status.textContent = '';
    sync();
    if (follow && !dialog.open && matchMedia('(max-width:760px)').matches) {
      steps[i].scrollIntoView({block:'nearest',behavior:'instant'});
    }
    video.play().catch(() => {
      if (ticket !== version) return;
      pause();
      status.textContent = 'Playback paused. Select the step to try again.';
    });
  }
  function toggle() {
    if (running) pause();
    else start(finished ? 0 : active, finished);
  }
  clips.forEach((video, i) => {
    steps[i].addEventListener('click', () => running && active === i ? pause() : start(i, finished || active !== i));
    video.addEventListener('timeupdate', () => {
      steps[i].style.setProperty('--clip-progress', String(video.duration ? video.currentTime / video.duration : 0));
    });
    video.addEventListener('ended', () => {
      if (!running || active !== i) return;
      if (i + 1 < steps.length) start(i + 1, true, true);
      else { finished = true; pause(); }
    });
  });
  play.addEventListener('click', toggle);
  modalPlay.addEventListener('click', toggle);
  prev.addEventListener('click', () => start(active - 1, true));
  next.addEventListener('click', () => start(active + 1, true));
  flow.querySelector('.flow-expand').addEventListener('click', () => {
    const resume = running;
    dialog.showModal();
    big.append(clips[active]);
    if (resume) start(active);
    else sync();
  });
  flow.querySelector('.flow-dialog-close').addEventListener('click', () => dialog.close());
  dialog.addEventListener('close', () => {
    pause();
    slots[active].append(clips[active]);
  });
  document.addEventListener('visibilitychange', () => { if (document.hidden && running) pause(); });
  sync();
})();
