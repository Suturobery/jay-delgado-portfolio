// CONTROLLER: the full-screen menu on small screens. The stylesheet plays the opening and closing;
// this sets the state, keeps focus and scrolling inside the menu, and closes it.
(function navController() {
  const root = document.documentElement;
  const button = document.getElementById('menu-btn');
  const menu = document.getElementById('site-nav');
  const page = document.getElementById('main-content');
  if (!button || !menu) return;

  function setOpen(open) {
    root.classList.toggle('menu-open', open);
    button.setAttribute('aria-expanded', String(open));
    button.setAttribute('aria-label', open ? 'Close navigation' : 'Open navigation');
    if (page) page.inert = open;
  }

  button.addEventListener('click', () => setOpen(!root.classList.contains('menu-open')));
  document.querySelectorAll('.site-header a').forEach((link) => link.addEventListener('click', () => setOpen(false)));
  document.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape' || !root.classList.contains('menu-open')) return;
    setOpen(false);
    button.focus();
  });
  window.matchMedia('(max-width: 720px)').addEventListener('change', () => setOpen(false));
}());
