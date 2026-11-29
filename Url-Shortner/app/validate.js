// Checks that the user typed a real http/https link before we store it.
function validateUrl(input) {
  if (typeof input !== 'string' || input.trim() === '') {
    return { ok: false, error: 'URL is required' };
  }
  if (input.length > 2048) {
    return { ok: false, error: 'URL is too long (max 2048 characters)' };
  }
  let parsed;
  try {
    parsed = new URL(input.trim());
  } catch (err) {
    return { ok: false, error: 'Please enter a valid URL' };
  }
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    return { ok: false, error: 'Only http and https links are allowed' };
  }
  return { ok: true, url: parsed.href };
}

module.exports = { validateUrl };
