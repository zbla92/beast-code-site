const mac = /Mac|iPhone|iPad/.test(navigator.platform);

for (const button of document.querySelectorAll('[data-copy]')) {
  const text = button.closest('[data-command]').querySelector('[data-command-text]');
  const label = button.textContent;
  let timer;

  const say = word => {
    clearTimeout(timer);
    button.textContent = word;
    timer = setTimeout(() => {
      button.textContent = label;
    }, 2000);
  };

  button.setAttribute('aria-live', 'polite');
  button.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(text.textContent.trim());
      say('Copied');
    } catch {
      getSelection().selectAllChildren(text);
      say(mac ? 'Press ⌘C' : 'Press Ctrl+C');
    }
  });
}

const send = document.querySelector('[data-send]');

if (send && navigator.share && matchMedia('(max-width: 720px)').matches) {
  send.hidden = false;
  send.addEventListener('click', () => {
    navigator.share({ title: document.title, url: location.href }).catch(() => {});
  });
}
