import { describe, expect, it } from 'vitest';
import { buildTrackedPaths } from '../../src/trackedPaths';

const top = '/repo';
const { tracked, skipped } = buildTrackedPaths(
  top,
  [
    { path: '/repo/data.dvc', text: 'outs:\n- path: data\n' },
    { path: '/repo/imdb.duckdb.dvc', text: 'outs:\n- path: imdb.duckdb\n' },
    { path: '/repo/experiments/jev/calls.jsonl.dvc', text: 'outs:\n- path: calls.jsonl\n' },
    { path: '/repo/dvc.lock', text: 'stages:\n  train:\n    outs:\n    - path: model.pkl\n' },
    { path: '/repo/broken.dvc', text: 'outs: [' },
  ],
  [{ dir: '/repo', text: 'data/external/imdb/\n' }],
  ['/repo/root.bin', '/repo/models/deep/w.bin'],
);

describe('TrackedPaths', () => {
  it('colours a DVC folder and everything below it', () => {
    expect(tracked.kindOf('/repo/data', true)).toBe('dvc');
    expect(tracked.kindOf('/repo/data/raw/a.csv', false)).toBe('dvc');
  });

  it('colours single files tracked by DVC at the root', () => {
    expect(tracked.kindOf('/repo/imdb.duckdb', false)).toBe('dvc');
  });

  it('resolves outputs against the folder of their .dvc file', () => {
    expect(tracked.kindOf('/repo/experiments/jev/calls.jsonl', false)).toBe('dvc');
    expect(tracked.kindOf('/repo/calls.jsonl', false)).toBeUndefined();
  });

  it('reads dvc.lock outputs', () => {
    expect(tracked.kindOf('/repo/model.pkl', false)).toBe('dvc');
  });

  it('leaves out what .dvcignore excludes', () => {
    expect(tracked.kindOf('/repo/data/external/imdb', true)).toBeUndefined();
    expect(tracked.kindOf('/repo/data/external/imdb/x.gz', false)).toBeUndefined();
    expect(tracked.kindOf('/repo/data/external/tmdb', true)).toBe('dvc');
  });

  it('does not colour a sibling whose name starts the same', () => {
    expect(tracked.kindOf('/repo/data2', true)).toBeUndefined();
    expect(tracked.kindOf('/repo/imdb.duckdb.dvc', false)).toBeUndefined();
  });

  it('colours single LFS files, at the root and deep down', () => {
    expect(tracked.kindOf('/repo/root.bin', false)).toBe('lfs');
    expect(tracked.kindOf('/repo/models/deep/w.bin', false)).toBe('lfs');
  });

  it('marks every folder that holds an LFS file, but not the workspace root', () => {
    expect(tracked.kindOf('/repo/models', true)).toBe('lfsFolder');
    expect(tracked.kindOf('/repo/models/deep', true)).toBe('lfsFolder');
    expect(tracked.kindOf('/repo', true)).toBeUndefined();
  });

  it('leaves untracked paths alone', () => {
    expect(tracked.kindOf('/repo/README.md', false)).toBeUndefined();
    expect(tracked.kindOf('/repo/src', true)).toBeUndefined();
  });

  it('reports a broken .dvc file and keeps the rest', () => {
    expect(skipped.map((s) => s.path)).toEqual(['/repo/broken.dvc']);
  });
});
