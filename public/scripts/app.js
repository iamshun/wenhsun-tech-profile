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

const resetTurnstile = () => {
  if (window.turnstile) window.turnstile.reset();
};

contactForm?.addEventListener('submit', async (event) => {
  event.preventDefault();
  success?.classList.add('hidden');
  errorNote?.classList.add('hidden');
  if (!contactForm || !submitButton) return;

  const token = contactForm.querySelector('input[name="cf-turnstile-response"]')?.value || '';
  if (!token) {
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
    resetTurnstile();
    submitButton.disabled = false;
    submitButton.textContent = '送出合作需求';
  }
});
