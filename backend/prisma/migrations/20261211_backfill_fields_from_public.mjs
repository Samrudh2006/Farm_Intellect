/**
 * Backfill farm_backend.fields and farm_backend.sensors from the app's own
 * tables in the public schema (crop_plans, field_events).
 *
 * The app the farmer actually uses is Supabase-native and keeps its records in
 * public.crop_plans (a planned crop on an area) and public.field_events (a log
 * of things that happened on a named field). The Express backend on Render
 * serves /api/farm/fields and /api/farm/sensors from the Prisma tables in the
 * farm_backend schema, so those two views have to be projected across.
 *
 * Idempotent: every row is keyed by a deterministic id and upserted, so running
 * this twice does not duplicate anything.
 *
 * Usage: DATABASE_URL=... node prisma/migrations/20261211_backfill_fields_from_public.mjs
 */
import prisma from '../../src/config/database.js';

const idFor = (prefix, value) => `${prefix}-${value}`;

const run = async () => {
  // app users, keyed by email, so a public row lands on the right Prisma user
  const users = await prisma.$queryRaw`SELECT id, email FROM farm_backend.users`;
  const userByEmail = new Map(users.map((u) => [u.email.toLowerCase(), u.id]));

  const profiles = await prisma.$queryRaw`
    SELECT p.email, p.user_id FROM public.profiles p WHERE p.email IS NOT NULL
  `;
  const ownerByAuthId = new Map(
    profiles
      .map((p) => [p.user_id, userByEmail.get(String(p.email).toLowerCase())])
      .filter(([, ownerId]) => Boolean(ownerId)),
  );

  const fields = new Map();

  // 1. crop_plans -> one field per plan
  const plans = await prisma.$queryRaw`
    SELECT id, user_id, crop_name, season, area_acres, status, notes, updated_at
    FROM public.crop_plans
  `;
  for (const plan of plans) {
    const ownerId = ownerByAuthId.get(plan.user_id);
    if (!ownerId) continue; // no matching backend user: leave it for a later pass
    fields.set(idFor('plan', plan.id), {
      id: idFor('plan', plan.id),
      ownerId,
      name: plan.notes || `${plan.crop_name}${plan.season ? ` (${plan.season})` : ''}`,
      area: plan.area_acres === null ? null : String(plan.area_acres),
      crop: plan.crop_name,
      health: 75,
      lastUpdated: plan.updated_at ?? new Date(),
    });
  }

  // 2. field_events -> one field per distinct (user, field_name)
  const events = await prisma.$queryRaw`
    SELECT user_id, field_name, max(event_date) AS last_event
    FROM public.field_events
    WHERE field_name IS NOT NULL AND trim(field_name) <> ''
    GROUP BY user_id, field_name
  `;
  for (const ev of events) {
    const ownerId = ownerByAuthId.get(ev.user_id);
    if (!ownerId) continue;
    const key = `${ev.user_id}:${ev.field_name}`;
    const id = idFor('field', Buffer.from(key).toString('hex').slice(0, 24));
    if (fields.has(id)) continue;
    fields.set(id, {
      id,
      ownerId,
      name: ev.field_name,
      area: null,
      crop: null,
      health: 75,
      lastUpdated: ev.last_event ?? new Date(),
    });
  }

  let written = 0;
  for (const f of fields.values()) {
    await prisma.$executeRaw`
      INSERT INTO farm_backend.fields (id, "ownerId", name, area, crop, health, "lastUpdated", coordinates, "createdAt", "updatedAt")
      VALUES (${f.id}, ${f.ownerId}, ${f.name}, ${f.area}, ${f.crop}, ${f.health}, ${f.lastUpdated}, '[]'::jsonb, now(), now())
      ON CONFLICT (id) DO UPDATE SET
        "ownerId" = EXCLUDED."ownerId",
        name = EXCLUDED.name,
        area = EXCLUDED.area,
        crop = EXCLUDED.crop,
        "lastUpdated" = EXCLUDED."lastUpdated",
        "updatedAt" = now()
    `;
    written += 1;
  }

  // Neither public table carries sensor telemetry, so sensors are only reported,
  // never invented. If a sensor table appears in public later, map it here.
  const sensorCount = await prisma.$queryRaw`SELECT count(*)::int AS n FROM farm_backend.sensors`;

  console.log(JSON.stringify({
    cropPlans: plans.length,
    fieldEvents: events.length,
    fieldsUpserted: written,
    sensors: sensorCount[0]?.n ?? 0,
  }, null, 2));
};

run()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
