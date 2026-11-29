const path = require('path');
const crypto = require('crypto');
const express = require('express');
const { createClient } = require('redis');
const { validateUrl } = require('./validate');

const PORT = process.env.PORT || 3000;
const CODE_CHARS = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
const CODE_LENGTH = 7;

// Redis connection. Host and password come from environment variables,
// so the password is never written in the code.
const redis = createClient({
  socket: {
    host: process.env.REDIS_HOST || 'localhost',
    port: Number(process.env.REDIS_PORT || 6379),
  },
  password: process.env.REDIS_PASSWORD || undefined,
});
redis.on('error', (err) => console.error('Redis error:', err.message));

// Creates a random 7-character code such as "aB3xK9q".
function randomCode() {
  const bytes = crypto.randomBytes(CODE_LENGTH);
  let code = '';
  for (const b of bytes) {
    code += CODE_CHARS[b % CODE_CHARS.length];
  }
  return code;
}

const app = express();
app.use(express.json({ limit: '10kb' }));
app.use(express.static(path.join(__dirname, 'public')));

// Used by Kubernetes readiness/liveness probes.
app.get('/healthz', (req, res) => {
  const ok = redis.isReady;
  res.status(ok ? 200 : 503).json({ app: 'ok', redis: ok ? 'ok' : 'down' });
});

// Create a short link.
app.post('/api/shorten', async (req, res) => {
  const result = validateUrl(req.body && req.body.url);
  if (!result.ok) {
    return res.status(400).json({ error: result.error });
  }
  try {
    // SET with NX only writes when the key is new, so two links never share a code.
    for (let attempt = 0; attempt < 5; attempt++) {
      const code = randomCode();
      const saved = await redis.set(`url:${code}`, result.url, { NX: true });
      if (saved === 'OK') {
        return res.status(201).json({
          code,
          longUrl: result.url,
          shortUrl: `${req.protocol}://${req.get('host')}/${code}`,
        });
      }
    }
    return res.status(500).json({ error: 'Could not create a short code, please try again' });
  } catch (err) {
    console.error(err);
    return res.status(503).json({ error: 'Storage is unavailable right now' });
  }
});

// Click count for a short code.
app.get('/api/stats/:code', async (req, res) => {
  try {
    const clicks = await redis.get(`clicks:${req.params.code}`);
    return res.json({ code: req.params.code, clicks: Number(clicks || 0) });
  } catch (err) {
    return res.status(503).json({ error: 'Storage is unavailable right now' });
  }
});

// Open a short link: look up the long URL in Redis and redirect.
app.get('/:code', async (req, res) => {
  try {
    const longUrl = await redis.get(`url:${req.params.code}`);
    if (!longUrl) {
      return res.status(404).send('Short link not found');
    }
    redis.incr(`clicks:${req.params.code}`).catch(() => {});
    return res.redirect(302, longUrl);
  } catch (err) {
    return res.status(503).send('Storage is unavailable right now');
  }
});

async function start() {
  await redis.connect();
  app.listen(PORT, () => console.log(`URL shortener running on port ${PORT}`));
}

start().catch((err) => {
  console.error('Startup failed:', err);
  process.exit(1);
});
