// CONTROLLER: small touches.
//  1. A soft light in the project's own colour follows the pointer across project tiles.
//  2. The navigation marks the section being read.
//  3. The contact section shows the current time in the Philippines, and how far that is
//     from the visitor's own time.
(function polishController() {
  document.querySelectorAll('.project').forEach((tile) => {
    tile.addEventListener('pointermove', (event) => {
      const box = tile.getBoundingClientRect();
      tile.style.setProperty('--x', `${event.clientX - box.left}px`);
      tile.style.setProperty('--y', `${event.clientY - box.top}px`);
    });
  });

  const navLinks = [...document.querySelectorAll('.site-nav a[href^="#"]')];
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        const link = navLinks.find((item) => item.getAttribute('href') === `#${entry.target.id}`);
        if (!link) return;
        if (entry.isIntersecting) link.setAttribute('aria-current', 'true');
        else link.removeAttribute('aria-current');
      });
    }, { rootMargin: '-45% 0px -54% 0px' });
    navLinks.forEach((link) => {
      const section = document.querySelector(link.getAttribute('href'));
      if (section) observer.observe(section);
    });
  }

  const clock = document.getElementById('local-time');
  const difference = document.getElementById('time-difference');
  if (!clock || !difference) return;

  function describeDifference(date) {
    // The Philippines is UTC+8 all year. getTimezoneOffset() is minutes behind UTC.
    const hours = (480 + date.getTimezoneOffset()) / 60;
    if (hours === 0) return 'Same time as you';
    const size = Math.abs(hours);
    return `${size} ${size === 1 ? 'hour' : 'hours'} ${hours > 0 ? 'ahead of' : 'behind'} you`;
  }

  function updateClock() {
    const now = new Date();
    clock.textContent = now.toLocaleTimeString('en-US', { timeZone: 'Asia/Manila', hour: 'numeric', minute: '2-digit' });
    difference.textContent = describeDifference(now);
  }
  updateClock();
  setInterval(updateClock, 10000);
}());
