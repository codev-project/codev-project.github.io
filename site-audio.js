(() => {
  const button = document.querySelector('#site-audio');
  const label = button.querySelector('span');
  // Encoded clips with a native audio stream, indexed by their deployed path.
  const tracks = new Set([
    "film-first/staging-media/11_go_room-film.mp4",
    "capability-previews/night_futsal-wipe-d1-full.mp4",
    "chart-films/scheduling_chart_01_studio_meeting-shot.mp4",
    "chart-films/scheduling_chart_02_courtyard-shot.mp4",
    "chart-films/showcase_pov_01_clocktower_aerial-shot.mp4",
    "chart-films/showcase_pov_02_cartoon_seatown_walk-shot.mp4",
    "compare-films/bowl-h3.mp4",
    "compare-films/bowl-ours.mp4",
    "compare-films/bowl-seedance.mp4",
    "compare-films/colossus-h3.mp4",
    "compare-films/colossus-ours.mp4",
    "compare-films/colossus-seedance.mp4",
    "compare-films/dance-h3.mp4",
    "compare-films/dog-h3.mp4",
    "compare-films/dog-ours.mp4",
    "compare-films/dog-seedance.mp4",
    "compare-films/moth-h3.mp4",
    "compare-films/moth-ours.mp4",
    "compare-films/moth-seedance.mp4",
    "compare-films/mountain-h3.mp4",
    "compare-films/mountain-ours.mp4",
    "compare-films/mountain-seedance.mp4",
    "compare-films/phone-h3.mp4",
    "compare-films/phone-ours.mp4",
    "compare-films/phone-seedance.mp4",
    "compare-films/scroll-h3.mp4",
    "compare-films/scroll-ours.mp4",
    "compare-films/scroll-seedance.mp4",
    "media/showcase_new2_01_petrify_corridor-final.mp4",
    "media/showcase_new2_02_fighting_game-final.mp4",
    "media/showcase_new2_02_fighting_game-h3.mp4",
    "media/showcase_new2_02_fighting_game-sd.mp4",
    "media/showcase_p7_03_tiny_windowsill-final.mp4",
    "media/showcase_p7_03_tiny_windowsill-h3.mp4",
    "media/showcase_p7_03_tiny_windowsill-sd.mp4",
    "media/showcase_p7_04_flip_combo-final.mp4",
    "media/showcase_p7_05_ballet_three_turns-final.mp4",
    "media/showcase_p7_05_ballet_three_turns-h3.mp4",
    "media/showcase_p7_05_ballet_three_turns-sd.mp4",
    "media/showcase_pov_01_clocktower_aerial-final.mp4",
    "media/showcase_pov_02_cartoon_seatown_walk-final.mp4",
    "media/showcase_pov_02_cartoon_seatown_walk-h3.mp4",
    "program-films/big-ben-proxy-seedance.mp4",
    "program-films/billiards_third_person_bank_15s-d1.mp4",
    "program-films/dance_lock_glide_turn_15s-d1.mp4",
    "program-films/kgej1ybjjm-d1.mp4",
    "program-films/kgej1ybjjm-h3-direct.mp4",
    "program-films/kgej1ybjjm-sd-direct.mp4",
    "program-films/medium_bladespin-sd.mp4",
    "program-films/medium_footballstrike-d1.mp4",
    "program-films/motion_baton-d1.mp4",
    "program-films/motion_doubles-revised-d1.mp4",
    "program-films/mountain_bike_landing_15s-sd.mp4",
    "program-films/night_futsal-d1.mp4",
    "program-films/night_ice-d1.mp4",
    "program-films/night_kart-d1.mp4",
    "program-films/night_marble-d1.mp4",
    "program-films/night_relay-revised-d1.mp4",
    "program-films/night_rooftops-sd.mp4",
    "program-films/rally_three_bends_15s-d1.mp4",
    "program-films/showcase_pov_01_clocktower_aerial-d1.mp4",
    "program-films/showcase_pov_01_clocktower_aerial-h3-direct.mp4",
    "program-films/showcase_pov_01_clocktower_aerial-sd-direct.mp4",
    "program-films/showcase_pov_02_cartoon_seatown_walk-d1.mp4",
    "program-films/showcase_pov_02_cartoon_seatown_walk-h3-direct.mp4",
    "program-films/showcase_pov_02_cartoon_seatown_walk-sd-direct.mp4",
    "program-films/user_drone_chase_car_swat-d1.mp4",
    "program-films/user_drone_chase_car_swat-h3-direct.mp4",
    "program-films/user_drone_chase_car_swat-sd-direct.mp4",
    "program-films/user_mario_side_scroller-revised-d1.mp4",
    "program-films/xvl418u8fz-sd.mp4",
    "promo/CodeV_Project_Film_Method_Figures.mp4",
    "promo/three-dimensions.mp4",
    "renderer-films/club-shot-d1.mp4",
    "selections/19nd1p10vr-codev.mp4",
    "selections/2gmg4g8ayk-codev.mp4",
    "selections/2zcfmcpktn-seedance.mp4",
    "selections/5sdai3efg3-seedance.mp4",
    "selections/7obs86wbtm-seedance.mp4",
    "selections/c4ogpzinfe-seedance.mp4",
    "selections/c9c5yf1vzf-seedance.mp4",
    "selections/ceqzwftowc-seedance.mp4",
    "selections/drzawrw8by-codev.mp4",
    "selections/e9wio4gprf-codev.mp4",
    "selections/idi6v00pgd-seedance.mp4",
    "selections/ilytzirmyn-seedance.mp4",
    "selections/lalv6rnuwj-seedance.mp4",
    "selections/o1snrqtm4v-seedance.mp4",
    "selections/p2tkqxkxil-seedance.mp4",
    "selections/s2u4woad9b-codev.mp4",
    "selections/scheduling_chart_01_studio_meeting-codev.mp4",
    "selections/scheduling_chart_02_courtyard-codev.mp4",
    "selections/showcase_new2_01_petrify_corridor-seedance.mp4",
    "selections/showcase_new2_02_fighting_game-codev.mp4",
    "selections/showcase_p7_01_dragon_pov-codev.mp4",
    "selections/showcase_p7_02_arena_pov-seedance.mp4",
    "selections/showcase_p7_04_flip_combo-seedance.mp4",
    "selections/showcase_p7_05_ballet_three_turns-codev.mp4",
    "selections/showcase_p7_06_swing_duet-seedance.mp4",
    "selections/showcase_p7_07_basketball_alleyoop-seedance.mp4",
    "selections/showcase_parkour_oner_15s-seedance.mp4",
    "selections/showcase_pov_01_clocktower_aerial-codev.mp4",
    "selections/showcase_pov_02_cartoon_seatown_walk-codev.mp4",
    "selections/u38i9gmav0-seedance.mp4",
    "selections/user_drone_chase_car_swat-seedance.mp4",
    "selections/user_mario_side_scroller-codev.mp4",
    "selections/v338j4e27n-seedance.mp4",
    "selections/woy94k78lf-seedance.mp4",
    "selections/x0pd69pk6h-codev.mp4",
    "selections/x0v6g848m3-seedance.mp4",
    "selections/xvl418u8fz-seedance.mp4"
]
  );
  let enabled = false, active = null, pending = false, selected = null, source = '';

  function select(video) {
    selected = video || null;
    source = video?.getAttribute('src') || video?.dataset.src || video?.dataset.clip || '';
    update();
  }

  function selectedVideo(dialog) {
    if (!selected?.isConnected || selected.paused || selected.closest('dialog') !== dialog ||
        selected.getAttribute('src') !== source) return null;
    const r = selected.getBoundingClientRect();
    return r.width && r.height && r.bottom > 0 && r.top < innerHeight &&
      r.right > 0 && r.left < innerWidth ? selected : null;
  }

  function update() {
    pending = false;
    const dialog = document.querySelector('dialog[open]');
    const host = dialog || document.body;
    if (button.parentNode !== host) host.append(button);
    const video = enabled && !document.hidden ? selectedVideo(dialog) : null;
    if (active && active !== video) {
      active.muted = true;
      active.closest('.model-screens figure')?.removeAttribute('data-listening');
    }
    active = video;
    const path = video?.currentSrc && decodeURI(new URL(video.currentSrc).pathname).slice(new URL('.', document.baseURI).pathname.length);
    const native = video && (video === trailer || tracks.has(path) || video.audioTracks?.length > 0);
    if (video) {
      video.muted = !native;
      video.closest('.model-screens figure')?.setAttribute('data-listening', native ? 'Original audio' : 'No audio');
    }
    button.setAttribute('aria-pressed', String(enabled));
    label.textContent = !enabled ? 'Sound off' : !video ? 'Select a video' : native ? 'Original audio' : 'No audio';
  }

  function schedule() {
    if (!pending) { pending = true; requestAnimationFrame(update); }
  }
  const trailer = document.querySelector('#project-film video');
  button.onclick = () => {
    enabled = !enabled;
    select(enabled && trailer && !trailer.paused ? trailer : null);
  };
  function selectPanel(figure) {

    const row = figure.closest('.model-row');
    const video = figure.querySelector('video');
    const play = row.querySelector('.model-controls button');
    if (enabled && video.paused && play.textContent === 'Play') play.click();
    select(video);
  }

  for (const figure of document.querySelectorAll('.model-screens figure')) {
    figure.tabIndex = 0;
    figure.setAttribute('role', 'button');
    figure.setAttribute('aria-label', 'Select audio for ' + figure.querySelector('video').getAttribute('aria-label'));
    figure.onclick = () => selectPanel(figure);
    figure.onkeydown = e => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        selectPanel(figure);
      }
    };
  }
  document.addEventListener('click', e => {
    if (button.contains(e.target) || e.target.closest('.model-screens figure')) return;
    if (!enabled) return;
    const dialog = document.querySelector('dialog[open]');
    if (dialog) {
      const film = dialog.querySelector('#project-trailer, #dialog-film, .program-screens figure:last-child video, .flow-large-media video');
      if (film && (dialog.contains(e.target) || e.target.closest('button,a'))) select(film);
      return;
    }
    if (e.target.closest('.film-cover') && e.target.closest('#cover-picker, #cover-film, #cover-reveal, #cover-next, #cover-play')) {
      select(document.querySelector('#cover-film'));
      return;
    }
    if (e.target === trailer) { select(trailer); return; }
    const area = e.target.closest('.study-screen,.render-study,.flow-step,.dimension-leads .diagram-card');
    if (area && !e.target.closest('a')) select(area.querySelector('video'));
  });
  for (const event of ['play','pause','ended','loadedmetadata','emptied']) {
    document.addEventListener(event, e => {
      if (e.target instanceof HTMLVideoElement) {
        if (event === 'play' && enabled && e.target === trailer) select(trailer);
        else if (event === 'play' && e.target !== active) e.target.muted = true;
        schedule();
      }
    }, true);
  }
  document.addEventListener('visibilitychange', () => document.hidden ? update() : schedule());
  window.addEventListener('scroll', schedule, {passive:true});
  window.addEventListener('resize', schedule);
  const observer = new MutationObserver(schedule);
  for (const dialog of document.querySelectorAll('dialog')) observer.observe(dialog, {attributes:true,attributeFilter:['open']});
  update();
})();
