const tabs = document.querySelectorAll('.domain-tab');
const panels = document.querySelectorAll('.domain-panel');
tabs.forEach((tab) => {
  tab.addEventListener('click', () => {
    const target = tab.dataset.target;
    tabs.forEach((item) => {
      const active = item === tab;
      item.classList.toggle('active', active);
      item.setAttribute('aria-selected', String(active));
      item.tabIndex = active ? 0 : -1;
    });
    panels.forEach((panel) => panel.classList.toggle('hidden', panel.dataset.panel !== target));
  });
});

const log = document.querySelector('#chat-log');
const form = document.querySelector('#chat-form');
const input = document.querySelector('#chat-input');
const addBubble = (text, side = 'bot') => {
  if (!log) return;
  const bubble = document.createElement('div');
  bubble.className = side === 'user' ? 'chat-message user' : 'chat-message bot';
  bubble.textContent = text;
  log.appendChild(bubble);
};
document.querySelectorAll('.prompt-button').forEach((button) => {
  button.addEventListener('click', () => {
    addBubble(button.dataset.question || '', 'user');
    addBubble(button.dataset.reply || '目前僅就公開履歷回答，請點選左側預設問題，或到下方留下聯絡方式。');
  });
});
form?.addEventListener('submit', (event) => {
  event.preventDefault();
  const value = input?.value?.trim();
  if (!value) return;
  addBubble(value, 'user');
  addBubble('目前僅就公開履歷回答，請點選左側預設問題，或到下方留下聯絡方式。');
  if (input) input.value = '';
});

const contactForm = document.querySelector('#contact-form');
const success = document.querySelector('#contact-success');
const errorNote = document.querySelector('#contact-error');
const submitButton = document.querySelector('#contact-submit');
const turnstileContainer = document.querySelector('#turnstile-container');
let turnstileWidgetId = null;
let turnstileReady = false;

const ensureTurnstileInput = (token = '') => {
  if (!contactForm) return;
  let input = contactForm.querySelector('input[name="cf-turnstile-response"]');
  if (!input) {
    input = document.createElement('input');
    input.type = 'hidden';
    input.name = 'cf-turnstile-response';
    contactForm.appendChild(input);
  }
  input.value = token;
};

const waitForTurnstile = () =>
  new Promise((resolve, reject) => {
    const startedAt = Date.now();
    const timer = window.setInterval(() => {
      if (window.turnstile?.render) {
        window.clearInterval(timer);
        resolve(window.turnstile);
      } else if (Date.now() - startedAt > 10_000) {
        window.clearInterval(timer);
        reject(new Error('turnstile_unavailable'));
      }
    }, 100);
  });

const getTurnstileSiteKey = async () => {
  const inlineKey = turnstileContainer?.dataset.sitekey?.trim();
  if (inlineKey) return inlineKey;
  const response = await fetch('/api/public-config', { headers: { accept: 'application/json' } });
  if (!response.ok) return '';
  const config = await response.json().catch(() => ({}));
  return typeof config.turnstileSiteKey === 'string' ? config.turnstileSiteKey.trim() : '';
};

const resetTurnstile = () => {
  ensureTurnstileInput('');
  if (window.turnstile && turnstileWidgetId !== null) window.turnstile.reset(turnstileWidgetId);
};

const initTurnstile = async () => {
  if (!turnstileContainer || !contactForm) return;
  try {
    const sitekey = await getTurnstileSiteKey();
    if (!sitekey) {
      turnstileContainer.textContent = '安全驗證尚未設定，請稍後再試。';
      turnstileContainer.classList.add('turnstile-missing');
      return;
    }
    turnstileContainer.dataset.sitekey = sitekey;
    const turnstile = await waitForTurnstile();
    turnstileWidgetId = turnstile.render(turnstileContainer, {
      sitekey,
      theme: 'light',
      callback: (token) => {
        ensureTurnstileInput(token);
        turnstileReady = true;
      },
      'expired-callback': () => {
        turnstileReady = false;
        ensureTurnstileInput('');
      },
      'error-callback': () => {
        turnstileReady = false;
        ensureTurnstileInput('');
      },
    });
  } catch (error) {
    turnstileContainer.textContent = '安全驗證載入失敗，請重新整理後再試。';
    turnstileContainer.classList.add('turnstile-missing');
  }
};

initTurnstile();

contactForm?.addEventListener('submit', async (event) => {
  event.preventDefault();
  success?.classList.add('hidden');
  errorNote?.classList.add('hidden');
  if (!contactForm || !submitButton) return;
  const token = contactForm.querySelector('input[name="cf-turnstile-response"]')?.value || '';
  if (!token || !turnstileReady) {
    errorNote?.classList.remove('hidden');
    return;
  }
  submitButton.disabled = true;
  submitButton.textContent = '送出中…';
  const payload = Object.fromEntries(new FormData(contactForm).entries());
  try {
    const response = await fetch('/api/contact', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const result = await response.json().catch(() => ({}));
    if (!response.ok || !result.ok) throw new Error(result.error || 'send_failed');
    success?.classList.remove('hidden');
    contactForm.reset();
  } catch (error) {
    errorNote?.classList.remove('hidden');
  } finally {
    turnstileReady = false;
    resetTurnstile();
    submitButton.disabled = false;
    submitButton.textContent = '送出合作需求';
  }
});
