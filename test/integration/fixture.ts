import { execFileSync } from 'child_process';
import { mkdirSync, mkdtempSync, writeFileSync } from 'fs';
import { tmpdir } from 'os';
import { dirname, join } from 'path';

/** Files of a small repository that uses DVC and Git LFS, by path. */
const FILES: Record<string, string> = {
  '.gitignore': '/data\n/big.duckdb\n/other\n',
  '.gitattributes': '*.bin filter=lfs diff=lfs merge=lfs -text\n',
  '.dvcignore': 'data/skip/\n',
  'data.dvc': 'outs:\n- md5: 0.dir\n  path: data\n',
  'big.duckdb.dvc': 'outs:\n- md5: 1\n  path: big.duckdb\n',
  'dvc.lock': 'schema: "2.0"\nstages:\n  train:\n    outs:\n    - path: model.pkl\n',
  'big.duckdb': 'db',
  'model.pkl': 'pickle',
  'data/raw/a.csv': 'a,b\n',
  'data/skip/s.txt': 'skip',
  'other/b.txt': 'b',
  'root.bin': 'lfs pointer',
  'models/deep/w.bin': 'lfs pointer',
  'README.md': 'fixture',
};

/** Creates the repository in a new temporary folder and returns its path. */
export function createFixture(): string {
  const root = mkdtempSync(join(tmpdir(), 'sumo-dvc-fixture-'));
  for (const [path, text] of Object.entries(FILES)) {
    mkdirSync(dirname(join(root, path)), { recursive: true });
    writeFileSync(join(root, path), text);
  }
  const git = (...args: string[]) => execFileSync('git', args, { cwd: root });
  git('init', '-q');
  git('add', '-A');
  // git-lfs need not be installed: filter=lfs only has to be declared for git to report it.
  git('-c', 'user.name=fixture', '-c', 'user.email=fixture@example.invalid', '-c', 'filter.lfs.required=false', 'commit', '-q', '-m', 'fixture');
  return root;
}
