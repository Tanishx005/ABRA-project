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
    errorBox.textContent = err.message;
  } finally {
    button.disabled = false;
  }
});

// Copies text using the modern API when available (https or localhost),
// otherwise falls back to a hidden textarea, which works on plain http too.
async function copyText(text) {
  if (navigator.clipboard && window.isSecureContext) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch (err) {
      // fall through to the fallback below
    }
  }

  const textarea = document.createElement('textarea');
  textarea.value = text;
  textarea.setAttribute('readonly', '');
  textarea.style.position = 'fixed';
  textarea.style.opacity = '0';
  document.body.appendChild(textarea);
  textarea.select();
  textarea.setSelectionRange(0, text.length);

  let ok = false;
  try {
    ok = document.execCommand('copy');
  } catch (err) {
    ok = false;
  }
  document.body.removeChild(textarea);
  return ok;
}

// Highlights the short link so the user can press Ctrl+C if the button fails.
function selectShortLink() {
  const range = document.createRange();
  range.selectNodeContents(shortLink);
  const selection = window.getSelection();
  selection.removeAllRanges();
  selection.addRange(range);
}

copyBtn.addEventListener('click', async () => {
  const ok = await copyText(shortLink.href);
  if (ok) {
    copyBtn.textContent = 'Copied!';
  } else {
    selectShortLink();
    copyBtn.textContent = 'Press Ctrl+C';
  }
  setTimeout(() => (copyBtn.textContent = 'Copy'), 2000);
});

shortLink.addEventListener('click', (event) => {
  // Clicking the link selects it instead of opening it, so you can copy it.
  // Remove this block if you want the link to open on click.
  if (event.ctrlKey || event.metaKey) return;
  event.preventDefault();
  selectShortLink();
});