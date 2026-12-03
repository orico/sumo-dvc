import * as vscode from 'vscode';
import { onSettingsChanged, readSettings } from './config';
import { TrackedDecorationProvider } from './decorationProvider';
import { runGit } from './git';
import { WorkspaceIndex } from './workspaceIndex';

const OUTPUT_CHANNEL = 'Sumo DVC';

/** What `activate` returns; the integration tests use it to read decorations directly. */
export interface SumoDvcApi {
  provider: TrackedDecorationProvider;
  ready: Promise<void>;
}

export function activate(context: vscode.ExtensionContext): SumoDvcApi {
  const output = vscode.window.createOutputChannel(OUTPUT_CHANNEL);
  const log = { warn: (message: string) => output.appendLine(message) };
  const index = new WorkspaceIndex(runGit, log);
  let settings = readSettings();
  const provider = new TrackedDecorationProvider(index, () => settings);

  context.subscriptions.push(
    output,
    index,
    provider,
    vscode.window.registerFileDecorationProvider(provider),
    index.onDidChange(() => provider.refresh()),
    onSettingsChanged(() => {
      settings = readSettings();
      provider.refresh();
    }),
  );

  const ready = index.rebuild().catch((error: unknown) => log.warn(`First scan failed: ${String(error)}`));
  return { provider, ready };
}

export function deactivate(): void {
  // Everything is disposed through context.subscriptions.
}
