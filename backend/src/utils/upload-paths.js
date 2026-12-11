import fs from 'fs';
import os from 'os';
import path from 'path';

/**
 * Where uploaded files live.
 *
 * The API runs as a serverless function (Vercel, see api/index.js), where the
 * deployment directory is read-only and only the OS temp directory is
 * writable. Writing under process.cwd() therefore failed the whole boot with
 * `ENOENT: mkdir 'logs'`, so every upload path goes through here instead.
 *
 * Files written here last for the life of the instance and are not a store:
 * anything that has to outlive a request belongs in the database or object
 * storage, not on this disk.
 */
const root = () => path.join(os.tmpdir(), 'farm-intellect');

export const uploadDir = (kind) => {
  const dir = path.join(root(), kind);
  fs.mkdirSync(dir, { recursive: true });
  return dir;
};

export const uploadRoot = (kind) => path.join(root(), kind);

export const isEphemeralDisk = true;
