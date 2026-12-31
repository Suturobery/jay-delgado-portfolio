// CONTROLLER: screenshot viewer. Any .gallery-thumb rendered by js/views/projects-view.js
// opens its screenshot in a native <dialog>, which keeps focus inside, closes on Escape and
// returns focus to the thumbnail. Arrow keys, buttons and swipes change screens.
// Depends on projectsData (js/models/projects-data.js) and webImage/fullImage (projects-view.js).
//
// To feel instant it never waits for a large file: the light copy, usually already on the page,
// shows at once; the sharp copy replaces it in the same box when it is ready, and only on
// screens that can show the difference. The screens on either side load ahead of time.

(function galleryController() {
  const viewer = document.getElementById('viewer');
  if (!viewer) return;
  const stage = document.getElementById('viewer-stage');
  const caption = document.getElementById('viewer-caption');
  const still = window.matchMedia('(prefers-reduced-motion: reduce)');
  const LIGHT_WIDTH = 1200; // width of the files in projects/*/web

  const cache = new Map(); // address -> promise of a decoded image
  let project = null;
  let index = 0;
  let shown = null;
  let touchX = null;
  let closing = false;

  function load(src) {
    if (!cache.has(src)) {
      const image = new Image();
      image.src = src;
      cache.set(src, image.decode().then(() => image).catch(() => { cache.delete(src); return image; }));
    }
    return cache.get(src);
  }

  function animate(element, frames, duration) {
    if (still.matches || !element.animate) return Promise.resolve();
    return element.animate(frames, { duration, easing: 'cubic-bezier(.2, .7, .2, 1)' }).finished.catch(() => {});
  }

  function place(image, shot) {
    image.alt = `${project.title}, ${shot.label}`;
    image.style.setProperty('--w', shot.size[0]);
    image.style.setProperty('--h', shot.size[1]);
    stage.replaceChildren(image);
  }

  // enter(image) plays the arrival, so the sharp copy can wait for it to finish.
  async function show(nextIndex, enter) {
    const { images } = project;
    const at = (i) => images[(i + images.length) % images.length];
    index = images.indexOf(at(nextIndex));
    const shot = images[index];
    shown = shot;
    caption.textContent = `${shot.label} (${index + 1} of ${images.length})`;

    const light = await load(webImage(project, shot));
    if (shown !== shot) return; // the visitor has already moved on
    place(light, shot);
    const arrived = enter(light);
    [1, -1].forEach((step) => load(webImage(project, at(index + step))));

    const canShowMore = stage.clientWidth * (window.devicePixelRatio || 1) > LIGHT_WIDTH;
    if (shot.size[0] <= LIGHT_WIDTH || !canShowMore) return;
    const [sharp] = await Promise.all([load(fullImage(project, shot)), arrived]);
    if (shown === shot && sharp.naturalWidth) place(sharp, shot);
  }

  function step(direction) {
    show(index + direction, (image) => animate(image, [
      { opacity: 0, transform: `translateX(${direction * 48}px)` },
      { opacity: 1, transform: 'none' },
    ], 260));
  }

  // The screen grows out of the thumbnail that was pressed.
  function open(thumb) {
    project = projectsData.find((item) => item.slug === thumb.dataset.project);
    if (!project) return;
    const from = thumb.getBoundingClientRect();
    stage.replaceChildren();
    closing = false;
    viewer.showModal();
    animate(viewer, [{ opacity: 0 }, { opacity: 1 }], 180);
    show(Number(thumb.dataset.index), (image) => {
      const to = image.getBoundingClientRect();
      if (!to.width) return Promise.resolve();
      const x = from.left + from.width / 2 - (to.left + to.width / 2);
      const y = from.top + from.height / 2 - (to.top + to.height / 2);
      return animate(image, [
        { transform: `translate(${x}px, ${y}px) scale(${from.width / to.width})` },
        { transform: 'none' },
      ], 320);
    });
  }

  async function close() {
    if (closing) return;
    closing = true;
    shown = null;
    await animate(viewer, [{ opacity: 1 }, { opacity: 0 }], 140);
    viewer.close();
  }

  const thumbOf = (event) => event.target.closest?.('.gallery-thumb');

  document.addEventListener('click', (event) => {
    const thumb = thumbOf(event);
    if (thumb) open(thumb);
  });

  // A pointer over a screen, or a finger landing on it, is an early sign that it will be opened.
  ['pointerover', 'pointerdown', 'focusin'].forEach((type) => document.addEventListener(type, (event) => {
    const thumb = thumbOf(event);
    if (!thumb) return;
    const item = projectsData.find((entry) => entry.slug === thumb.dataset.project);
    if (item) load(webImage(item, item.images[Number(thumb.dataset.index)]));
  }, { passive: true }));

  document.getElementById('viewer-close').addEventListener('click', close);
  document.getElementById('viewer-prev').addEventListener('click', () => step(-1));
  document.getElementById('viewer-next').addEventListener('click', () => step(1));

  viewer.addEventListener('cancel', (event) => { event.preventDefault(); close(); });
  viewer.addEventListener('click', (event) => {
    if (event.target === viewer) close();
  });

  viewer.addEventListener('keydown', (event) => {
    if (event.key === 'ArrowLeft') step(-1);
    if (event.key === 'ArrowRight') step(1);
  });

  viewer.addEventListener('touchstart', (event) => {
    touchX = event.touches.length === 1 ? event.touches[0].clientX : null;
  }, { passive: true });

  viewer.addEventListener('touchend', (event) => {
    if (touchX === null) return;
    const moved = event.changedTouches[0].clientX - touchX;
    touchX = null;
    if (Math.abs(moved) > 50) step(moved < 0 ? 1 : -1);
  }, { passive: true });
}());
