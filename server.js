const express = require('express');
const cors = require('cors');
const { Pool } = require('pg');

const app = express();
app.use(cors());
app.use(express.json());

let ready = false;
let pool = null;

async function connectWithRetry() {
  const deadline = Date.now() + 120000;
  while (Date.now() < deadline) {
    let p = null;
    try {
      p = new Pool({ connectionString: process.env.DATABASE_URL });
      p.on('error', () => {});
      await p.query('CREATE TABLE IF NOT EXISTS feedback (id SERIAL PRIMARY KEY, name TEXT NOT NULL, message TEXT NOT NULL, created_at TIMESTAMPTZ NOT NULL DEFAULT NOW())');
      pool = p;
      ready = true;
      console.log('database ready');
      return;
    } catch (e) {
      console.error('database not ready: ' + e.message);
      if (p) { try { await p.end(); } catch (_) {} }
      await new Promise(r => setTimeout(r, 2000));
    }
  }
  console.error('gave up connecting to database');
}

app.get('/health', (req, res) => {
  if (ready) return res.status(200).json({ ok: true });
  res.status(503).json({ ok: false });
});

app.get('/', (req, res) => {
  res.json({
    service: 'api',
    description: 'Collects feedback entries',
    endpoints: [
      { method: 'GET', path: '/' },
      { method: 'GET', path: '/health' },
      { method: 'POST', path: '/feedback' },
      { method: 'GET', path: '/feedback' }
    ]
  });
});

function requireDb(req, res, next) {
  if (!ready) return res.status(503).json({ error: 'database not ready' });
  next();
}

function nonEmpty(v) {
  return typeof v === 'string' && v.trim().length > 0;
}

app.post('/feedback', requireDb, async (req, res) => {
  const body = req.body;
  if (!body || typeof body !== 'object' || !nonEmpty(body.name) || !nonEmpty(body.message)) {
    return res.status(400).json({ error: 'name and message must be non-empty strings' });
  }
  try {
    const r = await pool.query(
      'INSERT INTO feedback (name, message) VALUES ($1, $2) RETURNING id, name, message, created_at',
      [body.name, body.message]
    );
    res.status(201).json(r.rows[0]);
  } catch (e) {
    res.status(500).json({ error: 'internal error' });
  }
});

app.get('/feedback', requireDb, async (req, res) => {
  try {
    const r = await pool.query('SELECT id, name, message, created_at FROM feedback ORDER BY created_at DESC, id DESC');
    res.json(r.rows);
  } catch (e) {
    res.status(500).json({ error: 'internal error' });
  }
});

app.use((err, req, res, next) => {
  if (err && err.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'invalid JSON' });
  }
  res.status(500).json({ error: 'internal error' });
});

const port = parseInt(process.env.PORT, 10) || 3000;
app.listen(port, '0.0.0.0', () => console.log('listening on ' + port));

connectWithRetry();
