import express from 'express';
import { runIngestionJobs } from '../jobs/ingestion.js';
import { logger } from '../utils/logger.js';

const router = express.Router();

// A serverless host has no long-lived process, so the hourly timer that used to
// live inside the app cannot fire there. This endpoint is what a platform
// scheduler calls instead: one daily run, which is the cadence the mandi prices
// actually need.
//
// Vercel sends `Authorization: Bearer $CRON_SECRET` when that variable is set,
// so the secret is enforced whenever it exists and logged as absent when it is
// not, rather than silently accepting anonymous calls forever.
router.get('/ingestion', async (req, res) => {
  const secret = process.env.CRON_SECRET;
  if (secret) {
    const header = req.get('authorization') || '';
    if (header !== `Bearer ${secret}`) {
      return res.status(401).json({ error: 'Unauthorized' });
    }
  } else {
    logger.warn('Cron endpoint called without CRON_SECRET configured');
  }

  try {
    await runIngestionJobs();
    return res.json({ status: 'ok', ranAt: new Date().toISOString() });
  } catch (error) {
    logger.error('Cron ingestion failed:', error);
    return res.status(500).json({ status: 'failed' });
  }
});

export default router;
