import * as vscode from 'vscode';
import { lfsFiles, type GitRunner } from './sources/lfs';
import type { DvcIgnoreFile } from './sources/dvcIgnore';
import { buildTrackedPaths, type BuildResult, type TrackingFile } from './trackedPaths';
import { dirnamePosix, toPosix } from './paths';

/** Files that say what DVC tracks, and what it leaves out. */
export const DVC_TRACKING_GLOB = '**/{*.dvc,dvc.lock}';
export const DVC_IGNORE_GLOB = '**/.dvcignore';
/** Never searched: dependencies, git's and DVC's own folders. */
const SCAN_EXCLUDE = '{**/node_modules/**,**/.git/**,**/.dvc/**}';

export interface ScanLog {
  warn(message: string): void;
}

/** Reads one workspace folder's DVC files and asks git for its LFS files, then builds its tracked paths. */
export async function scanFolder(folder: vscode.WorkspaceFolder, git: GitRunner, log: ScanLog): Promise<BuildResult> {
  const top = toPosix(folder.uri.fsPath);
  const [trackingFiles, ignoreFiles, lfs] = await Promise.all([
    readMatching(folder, DVC_TRACKING_GLOB, log),
    readMatching(folder, DVC_IGNORE_GLOB, log),
    lfsFiles(git, top).catch((error: unknown) => {
      log.warn(`Git LFS skipped for ${folder.name}: ${error instanceof Error ? error.message : String(error)}`);
      return [];
    }),
  ]);
  const ignores: DvcIgnoreFile[] = ignoreFiles.map((file) => ({ dir: dirnamePosix(file.path), text: file.text }));
  return buildTrackedPaths(top, trackingFiles, ignores, lfs);
}

async function readMatching(folder: vscode.WorkspaceFolder, glob: string, log: ScanLog): Promise<TrackingFile[]> {
  const uris = await vscode.workspace.findFiles(new vscode.RelativePattern(folder, glob), SCAN_EXCLUDE);
  const files = await Promise.all(
    uris.map(async (uri) => {
      try {
        const bytes = await vscode.workspace.fs.readFile(uri);
        return { path: toPosix(uri.fsPath), text: new TextDecoder().decode(bytes) };
      } catch (error) {
        log.warn(`Could not read ${uri.fsPath}: ${error instanceof Error ? error.message : String(error)}`);
        return undefined;
      }
    }),
  );
  return files.filter((file): file is TrackingFile => file !== undefined);
}
