import express from 'express';
import { authenticate } from '../middleware/auth.js';
import prisma from '../config/database.js';
import { getDatasetMetadata } from '../services/datasets.js';

const router = express.Router();

// A field the farmer has not measured yet has no health reading. The column is
// not nullable, so -1 means "not measured" and the UI renders it as a dash
// instead of inventing a number.
const UNMEASURED_HEALTH = -1;

const asText = (value) => (typeof value === 'string' ? value.trim() : '');

router.get('/fields', authenticate, async (req, res) => {
  const fields = await prisma.field.findMany({
    where: {
      OR: [{ ownerId: req.user?.id || undefined }, { ownerId: null }],
    },
    orderBy: { lastUpdated: 'desc' },
  });
  const metadata = await getDatasetMetadata('farm-fields');
  res.json({ metadata, fields });
});

router.post('/fields', authenticate, async (req, res, next) => {
  const name = asText(req.body?.name);
  if (!name) {
    return res.status(400).json({ error: 'Field name is required' });
  }
  if (name.length > 120) {
    return res.status(400).json({ error: 'Field name must be 120 characters or fewer' });
  }

  const area = asText(req.body?.area);
  const crop = asText(req.body?.crop);
  const coordinates = Array.isArray(req.body?.coordinates) ? req.body.coordinates : [];
  const requestedHealth = Number(req.body?.health);
  const health = Number.isFinite(requestedHealth) && requestedHealth >= 0 && requestedHealth <= 100
    ? Math.round(requestedHealth)
    : UNMEASURED_HEALTH;

  try {
    const field = await prisma.field.create({
      data: {
        ownerId: req.user.id,
        name,
        area,
        crop,
        health,
        lastUpdated: new Date(),
        coordinates,
      },
    });
    return res.status(201).json({ field });
  } catch (error) {
    return next(error);
  }
});

router.get('/sensors', authenticate, async (req, res) => {
  const sensors = await prisma.sensor.findMany({
    where: {
      OR: [{ field: { ownerId: req.user?.id || undefined } }, { fieldId: null }],
    },
    orderBy: { lastReading: 'desc' },
  });
  const metadata = await getDatasetMetadata('farm-sensors');
  res.json({ metadata, sensors });
});

router.post('/sensors', authenticate, async (req, res, next) => {
  const name = asText(req.body?.name);
  if (!name) {
    return res.status(400).json({ error: 'Sensor name is required' });
  }
  if (name.length > 120) {
    return res.status(400).json({ error: 'Sensor name must be 120 characters or fewer' });
  }

  const type = asText(req.body?.type) || 'soil_moisture';
  const unit = asText(req.body?.unit);
  const location = asText(req.body?.location);
  const fieldId = asText(req.body?.fieldId) || null;

  if (fieldId) {
    const field = await prisma.field.findFirst({
      where: { id: fieldId, ownerId: req.user.id },
      select: { id: true },
    });
    if (!field) {
      return res.status(400).json({ error: 'That field does not belong to you' });
    }
  }

  try {
    const sensor = await prisma.sensor.create({
      data: {
        fieldId,
        name,
        type,
        location,
        status: 'offline',
        battery: 0,
        value: 0,
        unit,
      },
    });
    return res.status(201).json({ sensor });
  } catch (error) {
    return next(error);
  }
});

export default router;
