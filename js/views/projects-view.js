// VIEW: renders the hero project switcher and the Projects section from projectsData.
// Any element with .gallery-thumb opens the viewer (js/controllers/gallery-controller.js).

const webImage = (project, image) => `projects/${project.slug}/web/${image.file.replace('.png', '.webp')}`;
const fullImage = (project, image) => `projects/${project.slug}/full/${image.file.replace('.png', '.webp')}`;

function renderSwitch(project, i) {
  return `<button type="button" data-switch="${project.slug}" aria-pressed="${i === 0}">${project.shortTitle}</button>`;
}

function renderLinks(project) {
  const links = [
    [project.liveUrl, 'Visit live site'],
    [project.downloadUrl, 'Download'],
    [project.repoUrl, 'View on GitHub'],
  ].filter(([url]) => url);
  if (!links.length) return '';
  return `<p class="project-links">${links.map(([url, label]) =>
    `<a href="${url}" target="_blank" rel="noopener noreferrer" aria-label="${project.title}: ${label} (opens in a new tab)">${label}</a>`).join('')}</p>`;
}

function renderShot(project) {
  return `
    <button class="project-shot gallery-thumb" type="button" data-project="${project.slug}" data-index="0" aria-label="View ${project.title} screenshots">
      <img src="${webImage(project, project.images[0])}" alt="${project.title}, ${project.images[0].label}" loading="lazy">
    </button>`;
}

function renderThumbs(project) {
  return `<div class="project-thumbs">${project.images.slice(1).map((image, i) => `
    <button class="gallery-thumb" type="button" data-project="${project.slug}" data-index="${i + 1}" aria-label="View ${image.label}">
      <img src="${webImage(project, image)}" alt="" loading="lazy">
    </button>`).join('')}</div>`;
}

function renderTile(project) {
  const points = project.highlights
    ? `<ul class="project-points">${project.highlights.map((item) => `<li>${item}</li>`).join('')}</ul>`
    : '';
  return `
    <article class="tile project ${project.featured ? 'project-large' : 'project-small'}" id="${project.slug}" style="--tint:${project.color}">
      <div class="project-text">
        <h3>${project.title}</h3>
        <p class="project-meta">${project.kind}, ${project.period}</p>
        <p>${project.description}</p>
        ${points}
        <p class="project-stack">${project.stack.join(', ')}</p>
        ${renderLinks(project)}
      </div>
      <div class="project-stage">${renderShot(project)}${project.featured ? renderThumbs(project) : ''}</div>
    </article>`;
}

function renderInto(id, html) {
  const container = document.getElementById(id);
  if (container) container.innerHTML = html;
}

renderInto('hero-switch', projectsData.map(renderSwitch).join(''));
renderInto('projects-grid', projectsData.map(renderTile).join(''));
