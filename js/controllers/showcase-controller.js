// CONTROLLER: hero project switcher. Choosing a project swaps the large screen in the hero;
// selecting the screen jumps to that project further down the page.
(function showcaseController() {
  const buttons = document.querySelectorAll('[data-switch]');
  const link = document.getElementById('hero-screen');
  const image = document.getElementById('hero-screen-img');
  if (!link || !image) return;

  buttons.forEach((button) => button.addEventListener('click', () => {
    const project = projectsData.find((item) => item.slug === button.dataset.switch);
    buttons.forEach((item) => item.setAttribute('aria-pressed', String(item === button)));
    link.style.setProperty('--glow', project.color); // the light around the screen
    link.href = `#${project.slug}`;
    image.src = webImage(project, project.images[0]);
    image.classList.remove('is-swapping');
    void image.offsetWidth; // restarts the swap animation
    image.classList.add('is-swapping');
    image.alt = `${project.title}, ${project.images[0].label}. Go to this project.`;
  }));
}());
