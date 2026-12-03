import { joinPosix } from '../paths';

/** Runs git in a folder and returns its standard output. */
export type GitRunner = (args: string[], cwd: string, input?: string) => Promise<string>;

const LFS_FILTER = 'lfs';
const FIELDS_PER_RECORD = 3;

/**
 * Absolute paths (forward slashes) of the files under `dir` that Git LFS stores,
 * found by asking git which tracked files have `filter=lfs`. Git applies its own
 * `.gitattributes` rules, so they are never re-implemented here. Run from `dir`
 * itself, git lists only files below it, relative to it, so the paths match the
 * folder as the editor opened it even through symlinks.
 */
export async function lfsFiles(git: GitRunner, dir: string): Promise<string[]> {
  const tracked = await git(['ls-files', '-z'], dir);
  if (tracked.length === 0) return [];
  const attrs = await git(['check-attr', '-z', '--stdin', 'filter'], dir, tracked);
  return lfsPathsFromCheckAttr(attrs).map((rel) => joinPosix(dir, rel));
}

/** Parses `git check-attr -z filter` output into the paths whose filter is `lfs`. */
export function lfsPathsFromCheckAttr(output: string): string[] {
  const fields = output.split('\0');
  const paths: string[] = [];
  for (let i = 0; i + FIELDS_PER_RECORD - 1 < fields.length; i += FIELDS_PER_RECORD) {
    if (fields[i + 2] === LFS_FILTER) paths.push(fields[i]);
  }
  return paths;
}
