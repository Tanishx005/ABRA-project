const form = document.getElementById('shorten-form');
const input = document.getElementById('long-url');
const errorBox = document.getElementById('error');
const resultBox = document.getElementById('result');
const shortLink = document.getElementById('short-link');
const copyBtn = document.getElementById('copy-btn');

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  errorBox.textContent = '';
  resultBox.hidden = true;

  const button = form.querySelector('button');
  button.disabled = true;

  try {
    // Send the long URL to the backend, which saves it in Redis.
    const response = await fetch('/api/shorten', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ url: input.value }),
    });
    const data = await response.json();
    if (!response.ok) {
      throw new Error(data.error || 'Something went wrong');
    }

    shortLink.href = data.shortUrl;
    shortLink.textContent = data.shortUrl;
    resultBox.hidden = false;
  } catch (err) {
    // textContent (not innerHTML) keeps the message safe from script injection.
    errorBox.textContent = err.message;
  } finally {
    button.disabled = false;
  }
});

copyBtn.addEventListener('click', async () => {
  await navigator.clipboard.writeText(shortLink.href);
  copyBtn.textContent = 'Copied!';
  setTimeout(() => (copyBtn.textContent = 'Copy'), 1500);
});
