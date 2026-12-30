// CONTROLLER: screenshot viewer. Any .gallery-thumb rendered by js/views/projects-view.js
// opens the full-size screenshot in a native <dialog>, which keeps focus inside, closes on
// Escape and returns focus to the thumbnail. Arrow keys, buttons and swipes change screens.
// Depends on projectsData (js/models/projects-data.js).

(function galleryController() {
  const viewer = document.getElementById('viewer');
  if (!viewer) return;
  const image = document.getElementById('viewer-img');
  const caption = document.getElementById('viewer-caption');

  let project = null;
  let index = 0;
  let touchX = null;

  function show(nextIndex) {
    const total = project.images.length;
    index = (nextIndex + total) % total;
    const shot = project.images[index];
    image.src = `projects/${project.slug}/${shot.file}`;
    image.alt = `${project.title}, ${shot.label}`;
    caption.textContent = `${shot.label} (${index + 1} of ${total})`;
  }

  document.addEventListener('click', (event) => {
    const thumb = event.target.closest('.gallery-thumb');
    if (!thumb) return;
    project = projectsData.find((item) => item.slug === thumb.dataset.project);
    if (!project) return;
    show(Number(thumb.dataset.index));
    viewer.showModal();
  });

  document.getElementById('viewer-close').addEventListener('click', () => viewer.close());
  document.getElementById('viewer-prev').addEventListener('click', () => show(index - 1));
  document.getElementById('viewer-next').addEventListener('click', () => show(index + 1));

  viewer.addEventListener('click', (event) => {
    if (event.target === viewer) viewer.close();
  });

  viewer.addEventListener('keydown', (event) => {
    if (event.key === 'ArrowLeft') show(index - 1);
    if (event.key === 'ArrowRight') show(index + 1);
  });

  viewer.addEventListener('touchstart', (event) => {
    touchX = event.touches.length === 1 ? event.touches[0].clientX : null;
  }, { passive: true });

  viewer.addEventListener('touchend', (event) => {
    if (touchX === null) return;
    const moved = event.changedTouches[0].clientX - touchX;
    touchX = null;
    if (Math.abs(moved) > 50) show(index + (moved < 0 ? 1 : -1));
  }, { passive: true });
}());
