// Live + scheduled GitHub contribution graph for @Suturobery.
// 1. Renders immediately from data/contributions.json (auto-updated daily by GitHub Actions).
// 2. Silently refreshes from the public GitHub contributions API so brand-new commits appear right away.
const GITHUB_USERNAME = 'Suturobery';
const LOCAL_DATA_URL = 'data/contributions.json';
const LIVE_API_URL = `https://github-contributions-api.jogruber.de/v4/${GITHUB_USERNAME}`;

const contributionGrid = document.getElementById('contribution-grid');
const contributionSummary = document.getElementById('contribution-summary');
const contributionShell = contributionGrid?.closest('.contribution-shell');
const contributionMonths = contributionShell?.querySelector('.contribution-months');
const yearButtons = document.querySelectorAll('[data-year]');

const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

let activeYear = document.querySelector('[data-year][aria-selected="true"]')?.dataset.year || '2026';
let contributionYears = {};
let localYears = null;
let liveYears = null;

// Instant GitHub-style floating tooltip (viewport-clamped so it never clips).
const tooltipEl = document.createElement('div');
tooltipEl.className = 'contribution-tooltip';
tooltipEl.setAttribute('role', 'tooltip');
tooltipEl.setAttribute('aria-hidden', 'true');
document.body.appendChild(tooltipEl);

function formatDateLabel(isoDate) {
  const [y, m, d] = isoDate.split('-').map(Number);
  return `${MONTH_NAMES[m - 1]} ${d}, ${y}`;
}

function showTooltip(cell) {
  if (!cell || !cell.dataset.date) return;
  const count = Number(cell.dataset.count) || 0;
  const dateLabel = formatDateLabel(cell.dataset.date);
  const countText = count === 0
    ? 'No contributions'
    : `${count.toLocaleString()} contribution${count === 1 ? '' : 's'}`;

  tooltipEl.innerHTML = '';
  const strong = document.createElement('strong');
  strong.textContent = countText;
  tooltipEl.append(strong, ` on ${dateLabel}`);

  const rect = cell.getBoundingClientRect();
  tooltipEl.classList.add('is-visible');
  tooltipEl.setAttribute('aria-hidden', 'false');

  const tipWidth = tooltipEl.offsetWidth;
  const margin = 10;
  const centerX = rect.left + rect.width / 2;
  const clampedX = Math.max(margin + tipWidth / 2, Math.min(window.innerWidth - margin - tipWidth / 2, centerX));

  tooltipEl.style.left = `${clampedX}px`;
  tooltipEl.style.top = `${rect.top}px`;
  tooltipEl.style.setProperty('--arrow-offset', `${Math.round(centerX - clampedX)}px`);
}

function hideTooltip() {
  tooltipEl.classList.remove('is-visible');
  tooltipEl.setAttribute('aria-hidden', 'true');
}

function mergeContributionSources() {
  const merged = {};
  const allYears = new Set([
    ...Object.keys(localYears || {}),
    ...Object.keys(liveYears || {}),
  ]);

  for (const year of allYears) {
    const localData = localYears?.[year];
    const liveData = liveYears?.[year];
    if (localData && liveData) {
      // Prefer live public data when it is at least as complete as the repo snapshot;
      // keep the repo snapshot if it includes private contributions via CONTRIB_TOKEN.
      merged[year] = liveData.total >= localData.total ? liveData : localData;
    } else {
      merged[year] = liveData || localData;
    }
  }

  contributionYears = merged;
}

function normalizeLiveApiPayload(payload) {
  if (!payload || !Array.isArray(payload.contributions)) return null;

  const grouped = new Map();
  for (const entry of payload.contributions) {
    if (!entry || typeof entry.date !== 'string') continue;
    const year = entry.date.slice(0, 4);
    if (!grouped.has(year)) grouped.set(year, []);
    grouped.get(year).push(entry);
  }

  const normalized = {};
  for (const [year, entries] of grouped.entries()) {
    entries.sort((a, b) => a.date.localeCompare(b.date));

    const weeks = [];
    let currentWeek = [];
    let summedTotal = 0;

    for (const entry of entries) {
      const weekday = new Date(`${entry.date}T00:00:00Z`).getUTCDay();
      if (weekday === 0 && currentWeek.length > 0) {
        weeks.push(currentWeek);
        currentWeek = [];
      }
      const count = Number(entry.count) || 0;
      const level = Math.max(0, Math.min(4, Number(entry.level) || 0));
      summedTotal += count;
      currentWeek.push({ date: entry.date, weekday, count, level });
    }
    if (currentWeek.length > 0) weeks.push(currentWeek);

    const apiTotal = payload.total && typeof payload.total[year] === 'number'
      ? payload.total[year]
      : summedTotal;

    normalized[year] = { total: apiTotal, weeks };
  }

  return normalized;
}

function createEmptyCell() {
  const spacer = document.createElement('span');
  spacer.className = 'contribution-cell contribution-cell--empty';
  spacer.setAttribute('aria-hidden', 'true');
  return spacer;
}

function renderMonthLabels(weeks) {
  if (!contributionMonths || !Array.isArray(weeks) || weeks.length === 0) return;

  contributionMonths.style.setProperty('--weeks', String(weeks.length));
  const fragment = document.createDocumentFragment();
  const seenMonths = new Set();

  weeks.forEach((week, weekIndex) => {
    if (!Array.isArray(week) || week.length === 0) return;
    // Place each month label above the week where its 1st day appears (and Jan at week 0).
    const markerDay = weekIndex === 0
      ? week[0]
      : week.find((day) => day.date.endsWith('-01'));
    if (!markerDay) return;

    const monthIndex = Number(markerDay.date.slice(5, 7)) - 1;
    if (seenMonths.has(monthIndex)) return;
    seenMonths.add(monthIndex);

    const label = document.createElement('span');
    label.textContent = MONTH_NAMES[monthIndex];
    label.style.gridColumn = String(weekIndex + 1);
    label.style.gridRow = '1';
    fragment.appendChild(label);
  });

  contributionMonths.replaceChildren(fragment);
}

function renderContributionYear(year) {
  if (!contributionGrid) return;
  const data = contributionYears[year];
  if (!data || !Array.isArray(data.weeks)) return;

  hideTooltip();
  renderMonthLabels(data.weeks);

  const fragment = document.createDocumentFragment();

  data.weeks.forEach((week, weekIndex) => {
    if (!Array.isArray(week) || week.length === 0) return;

    if (weekIndex === 0 && week[0].weekday > 0) {
      for (let i = 0; i < week[0].weekday; i += 1) {
        fragment.appendChild(createEmptyCell());
      }
    }

    week.forEach((day) => {
      const cell = document.createElement('span');
      const level = Number(day.level) || 0;
      const count = Number(day.count) || 0;
      cell.className = `contribution-cell${level ? ` level-${level}` : ''}`;
      cell.dataset.date = day.date;
      cell.dataset.count = String(count);
      cell.setAttribute(
        'aria-label',
        `${count === 0 ? 'No contributions' : `${count} contribution${count === 1 ? '' : 's'}`} on ${formatDateLabel(day.date)}`,
      );
      fragment.appendChild(cell);
    });

    if (weekIndex === data.weeks.length - 1) {
      const lastWeekday = week[week.length - 1].weekday;
      for (let i = lastWeekday + 1; i <= 6; i += 1) {
        fragment.appendChild(createEmptyCell());
      }
    }
  });

  contributionGrid.replaceChildren(fragment);

  const label = `${data.total.toLocaleString()} contribution${data.total === 1 ? '' : 's'} in ${year}`;
  if (contributionSummary) contributionSummary.textContent = label;
  if (contributionShell) {
    contributionShell.setAttribute(
      'aria-label',
      `GitHub contribution graph for ${GITHUB_USERNAME} showing ${label}`,
    );
  }
}

function renderFallbackGrid(year) {
  if (!contributionGrid) return;
  const fragment = document.createDocumentFragment();
  for (let i = 0; i < 53 * 7; i += 1) {
    const cell = document.createElement('span');
    cell.className = 'contribution-cell';
    fragment.appendChild(cell);
  }
  contributionGrid.replaceChildren(fragment);
  if (contributionSummary) {
    contributionSummary.textContent = `View ${year} activity on github.com/${GITHUB_USERNAME}`;
  }
}

if (contributionGrid) {
  contributionGrid.addEventListener('pointerover', (event) => {
    const cell = event.target.closest('.contribution-cell:not(.contribution-cell--empty)');
    if (cell) showTooltip(cell);
  });

  contributionGrid.addEventListener('pointerout', (event) => {
    const next = event.relatedTarget;
    if (!next || !contributionGrid.contains(next) || !next.closest('.contribution-cell:not(.contribution-cell--empty)')) {
      hideTooltip();
    }
  });

  contributionGrid.addEventListener('click', (event) => {
    const cell = event.target.closest('.contribution-cell:not(.contribution-cell--empty)');
    if (cell) showTooltip(cell);
  });

  window.addEventListener('scroll', hideTooltip, { passive: true });
  document.addEventListener('pointerdown', (event) => {
    if (!contributionGrid.contains(event.target)) hideTooltip();
  });
}

async function loadLocalSnapshot() {
  try {
    const response = await fetch(LOCAL_DATA_URL, { cache: 'no-cache' });
    if (!response.ok) return false;
    const payload = await response.json();
    if (payload && payload.years && Object.keys(payload.years).length > 0) {
      localYears = payload.years;
      mergeContributionSources();
      renderContributionYear(activeYear);
      return true;
    }
  } catch {
    // Ignore and let live API or fallback handle rendering.
  }
  return false;
}

async function refreshLiveFromGitHub() {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 8000);
  try {
    const response = await fetch(LIVE_API_URL, { signal: controller.signal });
    if (!response.ok) return false;
    const payload = await response.json();
    const normalized = normalizeLiveApiPayload(payload);
    if (normalized && Object.keys(normalized).length > 0) {
      liveYears = normalized;
      mergeContributionSources();
      renderContributionYear(activeYear);
      return true;
    }
  } catch {
    // Live third-party endpoint is optional; data/contributions.json remains the reliable baseline.
  } finally {
    clearTimeout(timeoutId);
  }
  return false;
}

yearButtons.forEach((button) => {
  button.addEventListener('click', () => {
    activeYear = button.dataset.year;
    yearButtons.forEach((item) => item.setAttribute('aria-selected', String(item === button)));
    if (contributionYears[activeYear]) {
      renderContributionYear(activeYear);
    } else {
      renderFallbackGrid(activeYear);
    }
  });
});

(async function initContributionGraph() {
  const [loadedLocal, loadedLive] = await Promise.all([
    loadLocalSnapshot(),
    refreshLiveFromGitHub(),
  ]);
  if (!loadedLocal && !loadedLive) {
    renderFallbackGrid(activeYear);
  }
}());
