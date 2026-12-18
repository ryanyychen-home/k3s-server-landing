(() => {
  const modes = ['light', 'system', 'dark'];
  const media = window.matchMedia('(prefers-color-scheme: dark)');
  let selected = 'system';
  try {
    const stored = localStorage.getItem('theme');
    if (modes.includes(stored)) selected = stored;
  } catch { /* Follow the system when storage is unavailable. */ }

  const apply = () => {
    const dark = selected === 'dark' || (selected === 'system' && media.matches);
    document.documentElement.dataset.theme = dark ? 'dark' : 'light';
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', dark ? '#20273e' : '#f9f8fd');
    document.querySelectorAll('[data-theme-choice]').forEach((button) => {
      button.setAttribute('aria-pressed', String(button.dataset.themeChoice === selected));
    });
  };

  // Runs before the stylesheet to avoid flashing the wrong appearance.
  apply();
  media.addEventListener('change', apply);
  window.addEventListener('storage', (event) => {
    if (event.key !== 'theme' && event.key !== null) return;
    selected = modes.includes(event.newValue) ? event.newValue : 'system';
    apply();
  });
  document.addEventListener('DOMContentLoaded', () => {
    document.querySelectorAll('[data-theme-choice]').forEach((button) => {
      button.addEventListener('click', () => {
        selected = button.dataset.themeChoice;
        try { localStorage.setItem('theme', selected); } catch { /* Keep the choice for this visit. */ }
        apply();
      });
    });
    apply();
    document.querySelector('.theme-switcher').hidden = false;
  });
})();
