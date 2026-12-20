const tabs = Array.from(document.querySelectorAll('[role="tab"]'));
const panels = tabs.map((tab) => document.getElementById(tab.getAttribute('aria-controls')));

function selectTab(nextTab) {
  tabs.forEach((tab, index) => {
    const selected = tab === nextTab;
    tab.setAttribute('aria-selected', String(selected));
    tab.tabIndex = selected ? 0 : -1;
    panels[index].hidden = !selected;
    panels[index].classList.remove('is-entering');
    if (selected) {
      void panels[index].offsetWidth;
      panels[index].classList.add('is-entering');
    }
  });
}

tabs.forEach((tab, index) => {
  tab.addEventListener('click', () => selectTab(tab));
  tab.addEventListener('keydown', (event) => {
    let nextIndex = null;
    if (event.key === 'ArrowRight') nextIndex = (index + 1) % tabs.length;
    if (event.key === 'ArrowLeft') nextIndex = (index - 1 + tabs.length) % tabs.length;
    if (event.key === 'Home') nextIndex = 0;
    if (event.key === 'End') nextIndex = tabs.length - 1;
    if (nextIndex === null) return;
    event.preventDefault();
    tabs[nextIndex].focus();
    selectTab(tabs[nextIndex]);
  });
});

async function writeClipboard(text) {
  if (navigator.clipboard && window.isSecureContext) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
    }
  }
  const area = document.createElement('textarea');
  area.value = text;
  area.setAttribute('readonly', '');
  area.style.position = 'fixed';
  area.style.opacity = '0';
  document.body.appendChild(area);
  area.select();
  const copied = document.execCommand('copy');
  area.remove();
  return copied;
}

const toast = document.getElementById('toast');
let toastTimer;

function showToast(message, isError) {
  if (!toast) return;
  toast.textContent = message;
  toast.classList.toggle('is-error', Boolean(isError));
  toast.classList.add('is-visible');
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => {
    toast.classList.remove('is-visible');
  }, 1800);
}

document.querySelectorAll('[data-copy]').forEach((button) => {
  const label = button.querySelector('.copy-label');
  if (!label) return;
  const original = label.textContent;
  let timer;
  button.addEventListener('click', async () => {
    const copied = await writeClipboard(button.dataset.copy);
    label.textContent = copied ? 'copied' : 'failed';
    button.classList.toggle('is-copied', copied);
    showToast(copied ? 'Copied to clipboard' : 'Copy failed', !copied);
    window.clearTimeout(timer);
    timer = window.setTimeout(() => {
      label.textContent = original;
      button.classList.remove('is-copied');
    }, 1600);
  });
});

document.documentElement.classList.add('js');

const themeToggle = document.querySelector('.theme-toggle');
const themeMeta = document.querySelector('meta[name="theme-color"]');
const themeColors = { light: '#d4d5d2', dark: '#15171b' };
const themeKey = 'f-toolbox-theme';

function syncThemeButton(theme) {
  const dark = theme === 'dark';
  if (themeMeta) themeMeta.setAttribute('content', dark ? themeColors.dark : themeColors.light);
  if (!themeToggle) return;
  const label = dark ? 'Switch to light theme' : 'Switch to dark theme';
  themeToggle.setAttribute('aria-label', label);
  themeToggle.setAttribute('title', label);
  themeToggle.setAttribute('aria-pressed', String(dark));
}

function applyTheme(theme) {
  document.documentElement.dataset.theme = theme;
  syncThemeButton(theme);
}

syncThemeButton(document.documentElement.dataset.theme || 'light');

if (themeToggle) {
  themeToggle.addEventListener('click', () => {
    const current = document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light';
    const next = current === 'dark' ? 'light' : 'dark';
    try {
      localStorage.setItem(themeKey, next);
    } catch {
    }
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!document.startViewTransition || reduceMotion) {
      applyTheme(next);
      return;
    }
    const rect = themeToggle.getBoundingClientRect();
    const x = rect.left + rect.width / 2;
    const y = rect.top + rect.height / 2;
    const radius = Math.hypot(
      Math.max(x, window.innerWidth - x),
      Math.max(y, window.innerHeight - y)
    );
    const transition = document.startViewTransition(() => applyTheme(next));
    transition.ready
      .then(() => {
        document.documentElement.animate(
          {
            clipPath: [
              `circle(0px at ${x}px ${y}px)`,
              `circle(${radius}px at ${x}px ${y}px)`,
            ],
          },
          {
            duration: 480,
            easing: 'cubic-bezier(0.2, 0.7, 0.2, 1)',
            pseudoElement: '::view-transition-new(root)',
          }
        );
      })
      .catch(() => {});
  });
}

window
  .matchMedia('(prefers-color-scheme: dark)')
  .addEventListener?.('change', (event) => {
    let stored = null;
    try {
      stored = localStorage.getItem(themeKey);
    } catch {
    }
    if (stored === 'dark' || stored === 'light') return;
    applyTheme(event.matches ? 'dark' : 'light');
  });

const navToggle = document.querySelector('.nav-toggle');
const siteNav = document.getElementById('site-nav');

function closeNav() {
  if (!navToggle || !siteNav) return;
  navToggle.setAttribute('aria-expanded', 'false');
  navToggle.setAttribute('aria-label', 'Open navigation');
  siteNav.classList.remove('is-open');
}

if (navToggle && siteNav) {
  navToggle.addEventListener('click', () => {
    const open = navToggle.getAttribute('aria-expanded') === 'true';
    if (open) {
      closeNav();
    } else {
      navToggle.setAttribute('aria-expanded', 'true');
      navToggle.setAttribute('aria-label', 'Close navigation');
      siteNav.classList.add('is-open');
    }
  });
  siteNav.querySelectorAll('a').forEach((link) => link.addEventListener('click', closeNav));
  document.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape' || navToggle.getAttribute('aria-expanded') !== 'true') return;
    closeNav();
    navToggle.focus();
  });
  document.addEventListener('click', (event) => {
    if (navToggle.getAttribute('aria-expanded') !== 'true') return;
    if (siteNav.contains(event.target) || navToggle.contains(event.target)) return;
    closeNav();
  });
  window.addEventListener('resize', () => {
    if (window.innerWidth > 760) closeNav();
  });
}

const statCacheTtl = 3600000;

function formatCount(value) {
  return value >= 10000
    ? new Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 1 }).format(value)
    : new Intl.NumberFormat('en-US').format(value);
}

function readStatCache(key) {
  try {
    const cached = JSON.parse(localStorage.getItem(key) || 'null');
    if (cached && typeof cached.total === 'number' && Date.now() - cached.ts < statCacheTtl) {
      return cached.total;
    }
  } catch {
  }
  return null;
}

function writeStatCache(key, total) {
  try {
    localStorage.setItem(key, JSON.stringify({ total, ts: Date.now() }));
  } catch {
  }
}

const starCacheKey = 'f-toolbox-total-stars';
const starValueNodes = document.querySelectorAll('[data-stars-value]');
const starTotalNodes = document.querySelectorAll('[data-star-total]');
const githubLink = document.querySelector('.nav-ext');

function renderTotalStars(total) {
  const formatted = formatCount(total);
  starValueNodes.forEach((node) => {
    node.textContent = formatted;
  });
  starTotalNodes.forEach((node) => {
    node.hidden = false;
  });
  if (githubLink) {
    githubLink.setAttribute('aria-label', `f-toolbox on GitHub, ${total} total stars`);
    githubLink.setAttribute('title', `Total GitHub stars across fmv, fcp, ffind, and frm: ${total}`);
  }
}

async function loadTotalStars() {
  const cached = readStatCache(starCacheKey);
  if (cached !== null) {
    renderTotalStars(cached);
    return;
  }
  const repos = ['fmv', 'fcp', 'ffind', 'frm'];
  try {
    const responses = await Promise.all(
      repos.map((repo) =>
        fetch(`https://api.github.com/repos/f-toolbox/${repo}`, {
          headers: { Accept: 'application/vnd.github+json' },
        }).then((response) => {
          if (!response.ok) throw new Error('GitHub API error');
          return response.json();
        })
      )
    );
    const total = responses.reduce((sum, repo) => sum + (Number(repo.stargazers_count) || 0), 0);
    writeStatCache(starCacheKey, total);
    renderTotalStars(total);
  } catch {
  }
}

const downloadCacheKey = 'f-toolbox-total-downloads';
const downloadValueNodes = document.querySelectorAll('[data-downloads-value]');
const downloadTotalNodes = document.querySelectorAll('[data-download-total]');
const crateLink = document.querySelector('.crate-stat');

function renderTotalDownloads(total) {
  const formatted = formatCount(total);
  downloadValueNodes.forEach((node) => {
    node.textContent = formatted;
  });
  downloadTotalNodes.forEach((node) => {
    node.hidden = false;
  });
  if (crateLink) {
    crateLink.setAttribute('aria-label', `fmv-rs on crates.io, ${total} total downloads across the four tools`);
    crateLink.setAttribute(
      'title',
      `Total downloads across fmv-rs, fcp-rs, ffind-rs, and frm-rs on crates.io: ${total}`
    );
  }
}

async function loadTotalDownloads() {
  const cached = readStatCache(downloadCacheKey);
  if (cached !== null) {
    renderTotalDownloads(cached);
    return;
  }
  const crates = ['fmv-rs', 'fcp-rs', 'ffind-rs', 'frm-rs'];
  try {
    const responses = await Promise.all(
      crates.map((crate) =>
        fetch(`https://crates.io/api/v1/crates/${crate}`, {
          headers: { Accept: 'application/json' },
        }).then((response) => {
          if (!response.ok) throw new Error('crates.io API error');
          return response.json();
        })
      )
    );
    const total = responses.reduce(
      (sum, entry) => sum + (Number(entry.crate?.downloads) || 0),
      0
    );
    writeStatCache(downloadCacheKey, total);
    renderTotalDownloads(total);
  } catch {
  }
}

loadTotalStars();
loadTotalDownloads();

const navLinks = new Map(
  Array.from(document.querySelectorAll('.site-nav a[href^="#"]')).map((link) => [
    link.getAttribute('href').slice(1),
    link,
  ])
);
const navSections = Array.from(navLinks.keys())
  .map((id) => document.getElementById(id))
  .filter(Boolean);

function updateActiveNav() {
  const probe = window.scrollY + Math.min(window.innerHeight * 0.35, 320);
  let current = null;
  navSections.forEach((section) => {
    if (section.offsetTop <= probe) current = section.id;
  });
  navLinks.forEach((link, id) => {
    const active = id === current;
    link.classList.toggle('is-active', active);
    if (active) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  });
}

let navTicking = false;
window.addEventListener(
  'scroll',
  () => {
    if (navTicking) return;
    navTicking = true;
    window.requestAnimationFrame(() => {
      updateActiveNav();
      navTicking = false;
    });
  },
  { passive: true }
);
window.addEventListener('resize', updateActiveNav);
updateActiveNav();

const revealItems = document.querySelectorAll('.reveal');
if ('IntersectionObserver' in window && revealItems.length) {
  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        const item = entry.target;
        item.classList.add('is-in');
        window.setTimeout(() => item.classList.remove('reveal', 'is-in'), 600);
        observer.unobserve(item);
      });
    },
    { rootMargin: '0px 0px -8% 0px', threshold: 0.08 }
  );
  revealItems.forEach((item) => observer.observe(item));
} else {
  revealItems.forEach((item) => item.classList.add('is-in'));
}
