import { describe, expect, it } from 'vitest';
import { dvcIgnoreMatcher } from '../../src/sources/dvcIgnore';

describe('dvcIgnoreMatcher', () => {
  const matcher = dvcIgnoreMatcher([
    { dir: '/repo', text: '# comment\ndata/external/imdb/\n.DS_Store\n*.tmp\n' },
    { dir: '/repo/runs', text: 'scratch/\n' },
  ]);

  it('leaves out a folder named with a trailing slash, and what is inside it', () => {
    expect(matcher('/repo/data/external/imdb', true)).toBe(true);
    expect(matcher('/repo/data/external/imdb/name.tsv.gz', false)).toBe(true);
  });

  it('does not apply a folder-only rule to a file of the same name', () => {
    expect(matcher('/repo/data/external/imdb', false)).toBe(false);
  });

  it('matches name patterns at any depth', () => {
    expect(matcher('/repo/data/.DS_Store', false)).toBe(true);
    expect(matcher('/repo/data/x/y.tmp', false)).toBe(true);
  });

  it('applies a nested .dvcignore only under its own folder', () => {
    expect(matcher('/repo/runs/scratch', true)).toBe(true);
    expect(matcher('/repo/data/scratch', true)).toBe(false);
  });

  it('keeps everything else', () => {
    expect(matcher('/repo/data/external/tmdb', true)).toBe(false);
    expect(matcher('/repo', true)).toBe(false);
    expect(matcher('/elsewhere/a.tmp', false)).toBe(false);
  });
});
