// VIEW: renders the hero project shelf and the Projects section from projectsData.
// Any element with .gallery-thumb opens the viewer (js/controllers/gallery-controller.js).

const webImage = (project, image) => `projects/${project.slug}/web/${image.file.replace('.png', '.webp')}`;

function renderShelfTile(project) {
  return `
    <a class="shelf-tile" href="#${project.slug}" style="--tile:${project.color};--tile-ink:${project.ink}">
      <span class="shelf-shot"><img src="${webImage(project, project.images[0])}" alt=""></span>
      <span class="shelf-name">${project.shortTitle}</span>
    </a>`;
}

function renderLinks(project) {
  const links = [
    [project.liveUrl, 'Live site'],
    [project.repoUrl, 'GitHub'],
    [project.downloadUrl, 'Download'],
  ].filter(([url]) => url);
  if (!links.length) return '';
  return `<p class="project-links">${links.map(([url, label]) =>
    `<a href="${url}" target="_blank" rel="noopener noreferrer" aria-label="${project.title}: ${label} (opens in a new tab)">${label}</a>`).join('')}</p>`;
}

function renderShot(project, extra = '') {
  return `
    <button class="project-shot gallery-thumb" type="button" data-project="${project.slug}" data-index="0" aria-label="View ${project.title} screenshots">
      <img src="${webImage(project, project.images[0])}" alt="${project.title}, ${project.images[0].label}" loading="lazy">
    </button>${extra}`;
}

function renderThumbs(project) {
  return `<div class="project-thumbs">${project.images.slice(1).map((image, i) => `
    <button class="gallery-thumb" type="button" data-project="${project.slug}" data-index="${i + 1}" aria-label="View ${image.label}">
      <img src="${webImage(project, image)}" alt="" loading="lazy">
    </button>`).join('')}</div>`;
}

function renderFeatured(project) {
  return `
    <article class="featured" id="${project.slug}">
      <div class="project-stage" style="--tile:${project.color}">${renderShot(project, renderThumbs(project))}</div>
      <div class="project-text">
        <h3>${project.title}</h3>
        <p class="project-meta">${project.kind}, ${project.period}</p>
        <p>${project.description}</p>
        <ul class="project-points">${project.highlights.map((item) => `<li>${item}</li>`).join('')}</ul>
        <p class="project-stack">${project.stack.join(', ')}</p>
        ${renderLinks(project)}
      </div>
    </article>`;
}

function renderCard(project) {
  return `
    <article class="project-card" id="${project.slug}">
      <div class="project-stage" style="--tile:${project.color}">${renderShot(project)}</div>
      <h3>${project.title}</h3>
      <p class="project-meta">${project.kind}, ${project.period}</p>
      <p>${project.description}</p>
      <p class="project-stack">${project.stack.join(', ')}</p>
      ${renderLinks(project)}
    </article>`;
}

function renderInto(id, html) {
  const container = document.getElementById(id);
  if (container) container.innerHTML = html;
}

renderInto('project-shelf', projectsData.map(renderShelfTile).join(''));
renderInto('featured-projects', projectsData.filter((p) => p.featured).map(renderFeatured).join(''));
renderInto('more-projects', projectsData.filter((p) => !p.featured).map(renderCard).join(''));
