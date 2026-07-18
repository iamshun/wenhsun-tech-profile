(() => {
  const formatter = new Intl.NumberFormat('en-US');

  async function updateViewCounter() {
    const root = document.querySelector('[data-view-counter]');
    const value = document.querySelector('[data-view-count]');
    if (!root || !value) return;

    try {
      const countedKey = 'andy-profile-view-counted';
      const method = sessionStorage.getItem(countedKey) ? 'GET' : 'POST';
      const endpoint = root.dataset.endpoint || '/api/view-count';
      const response = await fetch(endpoint, {
        method,
        headers: { accept: 'application/json' },
        cache: 'no-store',
      });
      if (!response.ok) return;

      const data = await response.json();
      if (!data.ok || typeof data.count !== 'number') return;

      value.textContent = formatter.format(data.count);
      root.hidden = false;
      if (method === 'POST') sessionStorage.setItem(countedKey, '1');
    } catch {
      // Keep the badge hidden when the counter backend is unavailable.
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', updateViewCounter, { once: true });
  } else {
    updateViewCounter();
  }
})();
