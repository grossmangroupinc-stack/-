const form = document.getElementById('request-form');
const statusEl = document.getElementById('status');

form.addEventListener('submit', async (event) => {
  event.preventDefault();

  const data = Object.fromEntries(new FormData(form).entries());
  statusEl.textContent = 'Отправка...';

  try {
    const response = await fetch('/api/requests', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });

    const payload = await response.json();

    if (!response.ok) {
      throw new Error(payload.error || 'Не удалось отправить форму');
    }

    form.reset();
    statusEl.textContent = payload.message;
  } catch (error) {
    statusEl.textContent = error.message;
  }
});
