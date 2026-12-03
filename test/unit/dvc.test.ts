import { describe, expect, it } from 'vitest';
import { trackedOutputs } from '../../src/sources/dvc';

describe('trackedOutputs', () => {
  it('reads the single output of a .dvc file for a folder', () => {
    const text = 'outs:\n- md5: abc.dir\n  size: 10\n  nfiles: 2\n  hash: md5\n  path: data\n';
    expect(trackedOutputs('data.dvc', text)).toEqual(['data']);
  });

  it('reads a .dvc file that tracks a single file', () => {
    expect(trackedOutputs('imdb.duckdb.dvc', 'outs:\n- md5: abc\n  path: imdb.duckdb\n')).toEqual(['imdb.duckdb']);
  });

  it('reads several outputs', () => {
    const text = 'outs:\n- path: a.csv\n- path: b/\n- path: ./c\n';
    expect(trackedOutputs('x.dvc', text)).toEqual(['a.csv', 'b', 'c']);
  });

  it('reads every stage output of dvc.lock', () => {
    const text = [
      'schema: "2.0"',
      'stages:',
      '  prepare:',
      '    cmd: python prepare.py',
      '    deps:',
      '    - path: raw.csv',
      '    outs:',
      '    - path: data/prepared',
      '  train:',
      '    outs:',
      '    - path: model.pkl',
      '    - path: metrics.json',
      '',
    ].join('\n');
    expect(trackedOutputs('dvc.lock', text)).toEqual(['data/prepared', 'model.pkl', 'metrics.json']);
  });

  it('ignores deps and outputs without a path', () => {
    expect(trackedOutputs('x.dvc', 'deps:\n- path: in.csv\nouts:\n- md5: abc\n')).toEqual([]);
  });

  it('returns nothing for an empty file', () => {
    expect(trackedOutputs('x.dvc', '')).toEqual([]);
  });

  it('throws on malformed YAML', () => {
    expect(() => trackedOutputs('x.dvc', 'outs: [\n- path: a')).toThrow();
  });
});
