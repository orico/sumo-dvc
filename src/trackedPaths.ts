import { trackedOutputs } from './sources/dvc';
import { dvcIgnoreMatcher, type DvcIgnoreFile, type IgnoreMatcher } from './sources/dvcIgnore';
import { basenamePosix, dirnamePosix, isInside, joinPosix } from './paths';

/**
 * `dvc`: tracked by DVC. `lfs`: a file stored in Git LFS.
 * `lfsFolder`: a folder that holds at least one Git LFS file.
 */
export type TrackKind = 'dvc' | 'lfs' | 'lfsFolder';

/** A `.dvc` or `dvc.lock` file: its absolute path and its text. */
export interface TrackingFile {
  path: string;
  text: string;
}

/**
 * Which paths are tracked, and by what. A DVC root covers everything below it,
 * except what `.dvcignore` leaves out; Git LFS covers single files, and their
 * folders up to `top` are marked as holding LFS files. Paths are absolute, with
 * forward slashes.
 */
export class TrackedPaths {
  private readonly lfs: ReadonlySet<string>;
  private readonly lfsFolders: ReadonlySet<string>;

  constructor(
    private readonly dvcRoots: readonly string[],
    private readonly dvcIgnored: IgnoreMatcher,
    lfsFiles: readonly string[],
    top: string,
  ) {
    this.lfs = new Set(lfsFiles);
    this.lfsFolders = foldersHolding(lfsFiles, top);
  }

  kindOf(absPath: string, isDirectory: boolean): TrackKind | undefined {
    if (this.lfs.has(absPath)) return 'lfs';
    const underDvc = this.dvcRoots.some((root) => isInside(absPath, root));
    if (underDvc && !this.dvcIgnored(absPath, isDirectory)) return 'dvc';
    if (isDirectory && this.lfsFolders.has(absPath)) return 'lfsFolder';
    return undefined;
  }
}

/** The folders that hold `files`, from each file's folder up to, but not including, `top`. */
function foldersHolding(files: readonly string[], top: string): Set<string> {
  const folders = new Set<string>();
  for (const file of files) {
    for (let dir = dirnamePosix(file); dir !== top && isInside(dir, top) && !folders.has(dir); dir = dirnamePosix(dir)) {
      folders.add(dir);
    }
  }
  return folders;
}

/** What went wrong reading one tracking file. The rest are still used. */
export interface SkippedFile {
  path: string;
  reason: string;
}

export interface BuildResult {
  tracked: TrackedPaths;
  skipped: SkippedFile[];
}

/** Builds the tracked paths for one workspace folder from what was read off disk and out of git. */
export function buildTrackedPaths(
  top: string,
  trackingFiles: readonly TrackingFile[],
  ignoreFiles: readonly DvcIgnoreFile[],
  lfsFiles: readonly string[],
): BuildResult {
  const roots: string[] = [];
  const skipped: SkippedFile[] = [];
  for (const file of trackingFiles) {
    try {
      const dir = dirnamePosix(file.path);
      roots.push(...trackedOutputs(basenamePosix(file.path), file.text).map((rel) => joinPosix(dir, rel)));
    } catch (error) {
      skipped.push({ path: file.path, reason: error instanceof Error ? error.message : String(error) });
    }
  }
  return { tracked: new TrackedPaths(roots, dvcIgnoreMatcher([...ignoreFiles]), lfsFiles, top), skipped };
}
