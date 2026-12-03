import * as vscode from 'vscode';
import type { GitRunner } from './sources/lfs';
import { scanFolder, type ScanLog } from './folderScan';
import { TrackedPaths, type TrackKind } from './trackedPaths';
import { isInside, toPosix } from './paths';

/** Changes that can alter what is tracked. Git's HEAD and index cover commits, checkouts and `git add`. */
const WATCHED_IN_WORKSPACE = '**/{*.dvc,dvc.lock,.dvcignore,.gitattributes}';
const WATCHED_IN_GIT_DIR = '{HEAD,index}';
/** Bursts of changes (a checkout, `dvc add` of many files) cause one rebuild. */
const REBUILD_DELAY_MS = 500;

/** The tracked paths of every workspace folder, kept up to date. */
export class WorkspaceIndex implements vscode.Disposable {
  private readonly folders = new Map<string, TrackedPaths>();
  private readonly changed = new vscode.EventEmitter<void>();
  private readonly disposables: vscode.Disposable[] = [this.changed];
  private gitDirWatchers: vscode.Disposable[] = [];
  private timer: ReturnType<typeof setTimeout> | undefined;

  /** Fires after a rebuild. */
  readonly onDidChange = this.changed.event;

  constructor(
    private readonly git: GitRunner,
    private readonly log: ScanLog,
  ) {
    const watcher = vscode.workspace.createFileSystemWatcher(WATCHED_IN_WORKSPACE);
    this.disposables.push(
      watcher,
      watcher.onDidCreate(() => this.scheduleRebuild()),
      watcher.onDidChange(() => this.scheduleRebuild()),
      watcher.onDidDelete(() => this.scheduleRebuild()),
      vscode.workspace.onDidChangeWorkspaceFolders(() => this.scheduleRebuild()),
    );
  }

  /** What tracks a path, from the innermost workspace folder that holds it. */
  kindOf(uri: vscode.Uri, isDirectory: boolean): TrackKind | undefined {
    const path = toPosix(uri.fsPath);
    let best: { top: string; tracked: TrackedPaths } | undefined;
    for (const [top, tracked] of this.folders) {
      if (isInside(path, top) && (!best || top.length > best.top.length)) best = { top, tracked };
    }
    return best?.tracked.kindOf(path, isDirectory);
  }

  async rebuild(): Promise<void> {
    const folders = vscode.workspace.workspaceFolders ?? [];
    const results = await Promise.all(folders.map(async (folder) => ({ folder, result: await scanFolder(folder, this.git, this.log) })));
    this.folders.clear();
    for (const { folder, result } of results) {
      this.folders.set(toPosix(folder.uri.fsPath), result.tracked);
      for (const skipped of result.skipped) this.log.warn(`Skipped ${skipped.path}: ${skipped.reason}`);
    }
    await this.watchGitDirs(folders);
    this.changed.fire();
  }

  private scheduleRebuild(): void {
    if (this.timer) clearTimeout(this.timer);
    this.timer = setTimeout(() => {
      this.timer = undefined;
      this.rebuild().catch((error: unknown) => this.log.warn(`Rebuild failed: ${String(error)}`));
    }, REBUILD_DELAY_MS);
  }

  /** Watches each repository's git folder, which can sit outside the workspace (worktrees, submodules). */
  private async watchGitDirs(folders: readonly vscode.WorkspaceFolder[]): Promise<void> {
    vscode.Disposable.from(...this.gitDirWatchers).dispose();
    const gitDirs = await Promise.all(
      folders.map((folder) =>
        this.git(['rev-parse', '--absolute-git-dir'], folder.uri.fsPath).then(
          (out) => out.trim(),
          () => undefined,
        ),
      ),
    );
    this.gitDirWatchers = [...new Set(gitDirs.filter((dir): dir is string => !!dir))].flatMap((dir) => {
      const watcher = vscode.workspace.createFileSystemWatcher(new vscode.RelativePattern(vscode.Uri.file(dir), WATCHED_IN_GIT_DIR));
      return [watcher, watcher.onDidChange(() => this.scheduleRebuild()), watcher.onDidCreate(() => this.scheduleRebuild())];
    });
  }

  dispose(): void {
    if (this.timer) clearTimeout(this.timer);
    vscode.Disposable.from(...this.gitDirWatchers, ...this.disposables).dispose();
  }
}
