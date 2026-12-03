import * as vscode from 'vscode';
import type { TrackKind } from './trackedPaths';

const SECTION = 'sumoDvc';

export interface Settings {
  dvcEnabled: boolean;
  lfsEnabled: boolean;
  showBadges: boolean;
}

export function readSettings(): Settings {
  const config = vscode.workspace.getConfiguration(SECTION);
  return {
    dvcEnabled: config.get<boolean>('dvc.enabled', true),
    lfsEnabled: config.get<boolean>('lfs.enabled', true),
    showBadges: config.get<boolean>('badges', true),
  };
}

export function isKindEnabled(kind: TrackKind, settings: Settings): boolean {
  return kind === 'dvc' ? settings.dvcEnabled : settings.lfsEnabled;
}

/** Calls `listener` whenever one of this extension's settings changes. */
export function onSettingsChanged(listener: () => void): vscode.Disposable {
  return vscode.workspace.onDidChangeConfiguration((event) => {
    if (event.affectsConfiguration(SECTION)) listener();
  });
}
