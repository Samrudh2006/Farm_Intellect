import { describe, expect, it } from 'vitest';
import { dataUrlParts } from './imageData';

describe('dataUrlParts', () => {
  it('splits a png data URL into base64 and mime type', () => {
    expect(dataUrlParts('data:image/png;base64,AAAB')).toEqual({ base64: 'AAAB', mimeType: 'image/png' });
  });

  it('keeps a jpeg mime type', () => {
    expect(dataUrlParts('data:image/jpeg;base64,/9j/4AAQ')).toEqual({ base64: '/9j/4AAQ', mimeType: 'image/jpeg' });
  });

  it('accepts a bare base64 string', () => {
    expect(dataUrlParts('AAAB')).toEqual({ base64: 'AAAB', mimeType: 'image/jpeg' });
  });

  it('handles an empty payload', () => {
    expect(dataUrlParts('data:image/webp;base64,')).toEqual({ base64: '', mimeType: 'image/webp' });
  });
});
