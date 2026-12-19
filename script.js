const tabs = Array.from(document.querySelectorAll('[role="tab"]'));
const panels = tabs.map((tab) => document.getElementById(tab.getAttribute('aria-controls')));

function selectTab(nextTab) {
  tabs.forEach((tab, index) => {
    const selected = tab === nextTab;
    tab.setAttribute('aria-selected', String(selected));
    tab.tabIndex = selected ? 0 : -1;
    panels[index].hidden = !selected;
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

const copyStatus = document.getElementById('copy-status');

document.querySelectorAll('[data-copy]').forEach((button) => {
  let timer;
  button.addEventListener('click', async () => {
    const copied = await writeClipboard(button.dataset.copy);
    button.textContent = copied ? 'Copied' : 'Copy failed';
    if (copyStatus) copyStatus.textContent = copied ? `Copied ${button.dataset.copy}` : 'Copy failed';
    window.clearTimeout(timer);
    timer = window.setTimeout(() => {
      button.textContent = 'Copy';
      if (copyStatus) copyStatus.textContent = '';
    }, 1600);
  });
});
