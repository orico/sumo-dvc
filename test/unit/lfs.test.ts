import { describe, expect, it } from 'vitest';
import { lfsFiles, lfsPathsFromCheckAttr, type GitRunner } from '../../src/sources/lfs';

const record = (path: string, value: string) => `${path}\0filter\0${value}\0`;

describe('lfsPathsFromCheckAttr', () => {
  it('keeps only paths whose filter is lfs', () => {
    const output = record('README.md', 'unspecified') + record('models/w.bin', 'lfs') + record('big.zip', 'lfs');
    expect(lfsPathsFromCheckAttr(output)).toEqual(['models/w.bin', 'big.zip']);
  });

  it('handles empty output', () => {
    expect(lfsPathsFromCheckAttr('')).toEqual([]);
  });

  it('keeps paths with spaces and other filters apart', () => {
    const output = record('my file.bin', 'lfs') + record('x.txt', 'crypt');
    expect(lfsPathsFromCheckAttr(output)).toEqual(['my file.bin']);
  });
});

describe('lfsFiles', () => {
  it('asks git from the folder itself and returns absolute paths', async () => {
    const calls: Array<{ args: string[]; cwd: string; input?: string }> = [];
    const git: GitRunner = async (args, cwd, input) => {
      calls.push({ args, cwd, input });
      if (args[0] === 'ls-files') return 'a.txt\0root.bin\0m/w.bin\0';
      return record('a.txt', 'unspecified') + record('root.bin', 'lfs') + record('m/w.bin', 'lfs');
    };
    expect(await lfsFiles(git, '/repo')).toEqual(['/repo/root.bin', '/repo/m/w.bin']);
    expect(calls.map((c) => c.cwd)).toEqual(['/repo', '/repo']);
    expect(calls[1].input).toBe('a.txt\0root.bin\0m/w.bin\0');
  });

  it('skips check-attr when git tracks nothing', async () => {
    let checkAttrCalled = false;
    const git: GitRunner = async (args) => {
      if (args[0] === 'check-attr') checkAttrCalled = true;
      return '';
    };
    expect(await lfsFiles(git, '/repo')).toEqual([]);
    expect(checkAttrCalled).toBe(false);
  });
});
