(() => {
  const film = document.querySelector('#project-film video');
  const cover = document.querySelector('#cover-film');
  function load() {
    if (!film.hasAttribute('src')) film.src = film.dataset.filmSrc;
  }
  const preload = new IntersectionObserver(([entry]) => {
    if (entry.isIntersecting) { load(); preload.disconnect(); }
  }, {rootMargin:'220px'});
  preload.observe(film);
  let started = false;
  new IntersectionObserver(([entry]) => {
    if (entry.intersectionRatio >= 0.5 && !started) {
      load(); started = true; film.play().catch(() => {});
    } else if (!entry.isIntersecting) film.pause();
  }, {threshold:[0,0.5]}).observe(film);
  film.addEventListener('play', () => cover.pause());
  cover.addEventListener('play', () => film.pause());
})();
