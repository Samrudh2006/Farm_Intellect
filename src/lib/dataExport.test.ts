import { beforeEach, describe, expect, it } from 'vitest';
import { backupFilename, buildBackup, readLastExport, rememberExport } from './dataExport';

describe('data export', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('packages the records this browser holds, and nothing else', () => {
    const backup = buildBackup('records', new Date('2026-12-11T05:00:00.000Z'));

    expect(backup.app).toBe('farm-intellect');
    expect(backup.scope).toBe('records');
    expect(backup.exportedAt).toBe('2026-12-11T05:00:00.000Z');
    expect(Object.keys(backup.records).sort()).toEqual(
      ['cropPlans', 'fieldHistory', 'forumComments', 'forumPosts', 'polls'].sort(),
    );
    expect(backup.records.cropPlans).toEqual([]);
    expect(backup.records.polls).toEqual([]);
  });

  it('adds the location and booking records to a full backup', () => {
    const backup = buildBackup('full', new Date('2026-12-11T05:00:00.000Z'));
    expect(Object.keys(backup.records)).toContain('expertBookings');
    expect(Object.keys(backup.records)).toContain('geoPreference');
  });

  it('names the file with the scope and the day', () => {
    expect(backupFilename('full', new Date('2026-12-11T05:00:00.000Z'))).toBe(
      'farm-intellect-backup-2026-12-11.json',
    );
    expect(backupFilename('records', new Date('2026-12-11T05:00:00.000Z'))).toBe(
      'farm-intellect-records-2026-12-11.json',
    );
  });

  it('remembers when the last export happened', () => {
    expect(readLastExport()).toBeNull();
    rememberExport('2026-12-11T05:00:00.000Z');
    expect(readLastExport()).toBe('2026-12-11T05:00:00.000Z');
  });
});
