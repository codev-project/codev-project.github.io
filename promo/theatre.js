'use strict';
(() => {
  const launch = document.querySelector('.trailer-launch');
  const modal = document.querySelector('#trailer-theatre');
  const film = modal.querySelector('video');
  const seek = modal.querySelector('.trailer-time');
  const play = modal.querySelector('.trailer-play');
  const cover = document.querySelector('#cover-film');
  let resumeCover = false;
  function run() {
    if (film.ended) film.currentTime = 0;
    film.play().catch(() => { play.textContent = 'Play'; });
  }
  play.onclick = () => film.paused ? run() : film.pause();
  film.onplay = () => { play.textContent = 'Pause'; };
  film.onpause = () => { play.textContent = film.ended ? 'Replay' : 'Play'; };
  film.onended = () => { play.textContent = 'Replay'; };
  film.onloadedmetadata = () => { seek.max = film.duration; };
  film.ontimeupdate = () => { seek.value = film.currentTime; };
  seek.oninput = () => { if (film.readyState) film.currentTime = Number(seek.value); };
  launch.onclick = e => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    resumeCover = !cover.paused;
    cover.pause();
    modal.showModal();
    if (!film.src) film.src = launch.href;
    film.currentTime = 0;
    run();
  };
  modal.onclose = () => {
    film.pause();
    launch.focus({preventScroll:true});
    if (resumeCover && cover.getBoundingClientRect().bottom > 0 && cover.paused) document.querySelector('#cover-play').click();
  };
  modal.onclick = e => { if (e.target === modal) modal.close(); };
})();
