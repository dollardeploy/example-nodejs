const crypto = require('node:crypto');
const express = require('express');
const router = express.Router();

// Health check for uptime monitors
router.get('/health', (req, res) => {
  res.json({ ok: true, uptime: Math.round(process.uptime()) });
});

// Cron endpoint. DollarDeploy calls it with "Authorization: Bearer $CRON_SECRET".
router.all('/cron', (req, res) => {
  const secret = process.env.CRON_SECRET;
  if (!secret) {
    console.error('CRON_SECRET is not set');
    return res.status(503).json({ ok: false });
  }

  // Constant-time compare so the response time does not leak the secret
  const expected = Buffer.from(`Bearer ${secret}`);
  const actual = Buffer.from(req.get('authorization') || '');
  if (actual.length !== expected.length || !crypto.timingSafeEqual(actual, expected)) {
    return res.status(401).json({ ok: false, error: 'Unauthorized' });
  }

  // Stand-in for real scheduled work, e.g. cleaning up expired sessions
  res.json({ ok: true, cronId: req.get('x-dollardeploy-cron-id') || null, at: new Date().toISOString() });
});

module.exports = router;
