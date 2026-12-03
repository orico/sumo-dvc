import * as vscode from 'vscode';
import { decorationSpec } from './decorationSpec';
import { isKindEnabled, type Settings } from './config';
import type { WorkspaceIndex } from './workspaceIndex';

/** Colours and badges tracked paths in the Explorer, tabs and anywhere else VS Code shows file decorations. */
export class TrackedDecorationProvider implements vscode.FileDecorationProvider, vscode.Disposable {
  private readonly changed = new vscode.EventEmitter<undefined>();
  readonly onDidChangeFileDecorations = this.changed.event;

  constructor(
    private readonly index: WorkspaceIndex,
    private readonly settings: () => Settings,
  ) {}

  async provideFileDecoration(uri: vscode.Uri): Promise<vscode.FileDecoration | undefined> {
    if (uri.scheme !== 'file') return undefined;
    const kind = this.index.kindOf(uri, await isDirectory(uri));
    const settings = this.settings();
    if (!kind || !isKindEnabled(kind, settings)) return undefined;
    const spec = decorationSpec(kind, settings.showBadges);
    return new vscode.FileDecoration(spec.badge, spec.tooltip, new vscode.ThemeColor(spec.colorId));
  }

  /** Asks VS Code to redraw every decoration, after a rebuild or a settings change. */
  refresh(): void {
    this.changed.fire(undefined);
  }

  dispose(): void {
    this.changed.dispose();
  }
}

async function isDirectory(uri: vscode.Uri): Promise<boolean> {
  try {
    return ((await vscode.workspace.fs.stat(uri)).type & vscode.FileType.Directory) !== 0;
  } catch {
    return false;
  }
}
