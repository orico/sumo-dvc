import { describe, expect, it } from 'vitest';
import { decorationSpec, DVC_COLOR_ID, LFS_COLOR_ID } from '../../src/decorationSpec';

describe('decorationSpec', () => {
  it('gives DVC paths the yellow colour and a DV badge', () => {
    expect(decorationSpec('dvc', true)).toEqual({ badge: 'DV', tooltip: 'Tracked by DVC', colorId: DVC_COLOR_ID });
  });

  it('gives LFS files the teal colour and an LF badge', () => {
    expect(decorationSpec('lfs', true)).toEqual({ badge: 'LF', tooltip: 'Stored in Git LFS', colorId: LFS_COLOR_ID });
  });

  it('gives folders holding LFS files the colour without a badge', () => {
    expect(decorationSpec('lfsFolder', true).badge).toBeUndefined();
    expect(decorationSpec('lfsFolder', true).colorId).toBe(LFS_COLOR_ID);
  });

  it('drops badges when they are turned off', () => {
    expect(decorationSpec('dvc', false).badge).toBeUndefined();
    expect(decorationSpec('dvc', false).colorId).toBe(DVC_COLOR_ID);
  });

  it('keeps badges within VS Code’s two-character limit', () => {
    for (const kind of ['dvc', 'lfs', 'lfsFolder'] as const) {
      expect((decorationSpec(kind, true).badge ?? '').length).toBeLessThanOrEqual(2);
    }
  });
});
