// CONTROLLER: hero project deck. The chosen project sits in front, its neighbours peek out on
// either side. Change project with the pills, by selecting a neighbour or by swiping; selecting
// the front screen jumps to that project further down the page.
(function showcaseController() {
  const buttons = [...document.querySelectorAll('[data-switch]')];
  const pills = document.getElementById('hero-switch');
  const deck = document.getElementById('hero-deck');
  const link = document.getElementById('hero-screen');
  const image = document.getElementById('hero-screen-img');
  const sides = { '-1': document.getElementById('deck-prev'), 1: document.getElementById('deck-next') };
  if (!deck || !link || !image) return;

  const total = projectsData.length;
  let current = 0;
  let touchX = null;
  const at = (index) => projectsData[(index + total) % total];

  const loading = {};
  function ready(project) {
    if (!loading[project.slug]) {
      const first = new Image();
      first.src = webImage(project, project.images[0]);
      loading[project.slug] = first.decode().catch(() => { delete loading[project.slug]; });
    }
    return loading[project.slug];
  }
  // Once the page itself has loaded, fetch the other screens in the deck.
  window.addEventListener('load', () => projectsData.forEach(ready));

  function fillSides() {
    Object.entries(sides).forEach(([step, side]) => {
      const project = at(current + Number(step));
      side.setAttribute('aria-label', `Show ${project.title}`);
      side.querySelector('img').src = webImage(project, project.images[0]);
    });
  }

  // The next screen is decoded before the deck turns, so it never slides in half loaded.
  async function show(index) {
    const direction = index > current ? 1 : -1;
    current = (index + total) % total;
    const project = at(current);
    const turn = current;
    buttons.forEach((button, i) => button.setAttribute('aria-pressed', String(i === current)));
    const active = buttons[current];
    pills.scrollTo({ left: active.offsetLeft - (pills.clientWidth - active.offsetWidth) / 2, behavior: 'smooth' });
    await ready(project);
    if (turn !== current) return; // another project was chosen meanwhile
    link.href = `#${project.slug}`;
    link.style.setProperty('--glow', project.color); // the light around the screen
    image.src = webImage(project, project.images[0]);
    image.alt = `${project.title}, ${project.images[0].label}. Go to this project.`;
    fillSides();

    deck.style.setProperty('--from', direction);
    deck.classList.remove('is-turning');
    void deck.offsetWidth; // restarts the turn animation
    deck.classList.add('is-turning');
  }

  buttons.forEach((button, i) => button.addEventListener('click', () => { if (i !== current) show(i); }));
  Object.entries(sides).forEach(([step, side]) => side.addEventListener('click', () => show(current + Number(step))));

  deck.addEventListener('touchstart', (event) => { touchX = event.touches[0].clientX; }, { passive: true });
  deck.addEventListener('touchend', (event) => {
    if (touchX === null) return;
    const moved = event.changedTouches[0].clientX - touchX;
    touchX = null;
    if (Math.abs(moved) > 45) show(current + (moved < 0 ? 1 : -1));
  }, { passive: true });

  // Which way there are more pills to scroll to; the stylesheet fades that edge.
  function markEdges() {
    const left = pills.scrollLeft;
    const right = pills.scrollWidth - pills.clientWidth - left;
    pills.style.setProperty('--more-left', `${Math.min(44, Math.max(0, left))}px`);
    pills.style.setProperty('--more-right', `${right < 2 ? 0 : Math.min(44, right)}px`);
  }
  pills.addEventListener('scroll', markEdges, { passive: true });
  window.addEventListener('resize', markEdges);
  document.fonts?.ready.then(markEdges); // the pills change width when the font arrives
  markEdges();

  fillSides();
}());
