// CONTROLLER: motion. Everything here is decoration: the page is complete without it, and it
// stays off for visitors who ask their device for reduced motion.
//  1. The hero screen starts tilted back and settles flat as you scroll.
//  2. Tiles and section titles ease in once, the first time they come into view.
//  3. The GitHub graph fills in from left to right.
(function motionController() {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  if (!('IntersectionObserver' in window)) return;
  document.documentElement.classList.add('motion');

  const screen = document.getElementById('hero-screen');
  if (screen) {
    let queued = false;
    const settle = () => {
      queued = false;
      const progress = Math.min(1, window.scrollY / (window.innerHeight * 0.5));
      screen.style.setProperty('--tilt', (1 - progress).toFixed(3));
    };
    window.addEventListener('scroll', () => {
      if (queued) return;
      queued = true;
      requestAnimationFrame(settle);
    }, { passive: true });
    settle();
  }

  const observer = new IntersectionObserver((entries) => {
    entries.filter((entry) => entry.isIntersecting).forEach((entry, i) => {
      entry.target.style.setProperty('--delay', `${Math.min(i, 5) * 80}ms`);
      entry.target.classList.add('is-in');
      observer.unobserve(entry.target);
    });
  }, { rootMargin: '0px 0px -8% 0px' });

  document.querySelectorAll('.section-head, .tile, .contact h2, .contact-email').forEach((item) => {
    item.classList.add('ease-in');
    observer.observe(item);
  });
}());
