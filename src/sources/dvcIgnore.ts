import ignore, { type Ignore } from 'ignore';
import { isInside, relativeTo } from '../paths';

/** One `.dvcignore` file: the folder it sits in and its text. */
export interface DvcIgnoreFile {
  dir: string;
  text: string;
}

/** Says whether DVC leaves a path out. Paths are absolute, with forward slashes. */
export type IgnoreMatcher = (absPath: string, isDirectory: boolean) => boolean;

/** Builds one matcher from every `.dvcignore` file; each applies only under its own folder. */
export function dvcIgnoreMatcher(files: DvcIgnoreFile[]): IgnoreMatcher {
  const rules = files.map((file) => ({ dir: file.dir, rules: ignore().add(file.text) as Ignore }));
  return (absPath, isDirectory) =>
    rules.some(({ dir, rules: ig }) => {
      if (!isInside(absPath, dir) || absPath === dir) return false;
      const rel = relativeTo(dir, absPath);
      return ig.ignores(isDirectory ? `${rel}/` : rel);
    });
}
