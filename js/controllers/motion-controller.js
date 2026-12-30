// CONTROLLER: motion. Everything here is decoration: the page is complete without it, and it
// stays off for visitors who ask their device for reduced motion.
//  1. The hero screen starts tilted back and settles flat as you scroll.
//  2. Tiles and section titles ease in once, the first time they come into view.
//  3. The GitHub graph fills in from left to right.
//  4. The statement lights up word by word as it scrolls through the screen.
(function motionController() {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  if (!('IntersectionObserver' in window)) return;
  document.documentElement.classList.add('motion');

  const screen = document.getElementById('hero-screen');
  if (screen) {
    const statement = document.getElementById('statement');
    if (statement) {
      statement.innerHTML = statement.textContent.trim().split(' ').map((word) => `<span>${word}</span>`).join(' ');
    }
    const words = statement ? [...statement.children] : [];

    let queued = false;
    const settle = () => {
      queued = false;
      const progress = Math.min(1, window.scrollY / (window.innerHeight * 0.5));
      screen.style.setProperty('--tilt', (1 - progress).toFixed(3));
      if (!words.length) return;
      // 0 when the statement enters from below, 1 once it reaches the upper part of the screen
      const box = statement.getBoundingClientRect();
      const read = (window.innerHeight * 0.85 - box.top) / (window.innerHeight * 0.45 + box.height);
      words.forEach((word, i) => {
        const lit = Math.min(1, Math.max(0, read * words.length - i));
        word.style.setProperty('--lit', lit.toFixed(2));
      });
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

  document.querySelectorAll('.icon-wall li').forEach((item, i) => item.style.setProperty('--i', i));

  document.querySelectorAll('.section-head, .tile, .contact h2, .contact-email, .icon-wall').forEach((item) => {
    item.classList.add('ease-in');
    observer.observe(item);
  });
}());
