export type Theme = 'dark' | 'light';

const key = 'ward-theme';
const event = 'ward:theme';

export const themeBoot = `try { if (localStorage.getItem(${JSON.stringify(key)}) === 'light') document.documentElement.dataset.theme = 'light'; } catch {}`;

export function currentTheme(): Theme {
  return document.documentElement.dataset.theme === 'light' ? 'light' : 'dark';
}

export function initialTheme(): Theme {
  return 'dark';
}

export function setTheme(mode: Theme) {
  document.documentElement.dataset.theme = mode;
  try { localStorage.setItem(key, mode); } catch { /* The theme still applies to this page. */ }
  window.dispatchEvent(new Event(event));
}

export function subscribeTheme(update: () => void) {
  function syncTheme(change: StorageEvent) {
    if (change.storageArea !== localStorage || (change.key !== key && change.key !== null)) return;
    document.documentElement.dataset.theme = change.newValue === 'light' ? 'light' : 'dark';
    update();
  }
  window.addEventListener('storage', syncTheme);
  window.addEventListener(event, update);
  return () => {
    window.removeEventListener('storage', syncTheme);
    window.removeEventListener(event, update);
  };
}
