import * as assert from 'assert';
import { join } from 'path';
import * as vscode from 'vscode';

const EXTENSION_ID = 'orico.sumo-dvc';
const fixture = process.env.SUMO_FIXTURE ?? '';

/** The part of the extension's exports these tests use (see `SumoDvcApi` in src/extension.ts). */
interface SumoDvcApi {
  provider: {
    provideFileDecoration(uri: vscode.Uri): Promise<vscode.FileDecoration | undefined>;
    onDidChangeFileDecorations: vscode.Event<undefined>;
  };
  ready: Promise<void>;
}

async function api(): Promise<SumoDvcApi> {
  const extension = vscode.extensions.getExtension<SumoDvcApi>(EXTENSION_ID);
  assert.ok(extension, `${EXTENSION_ID} is not loaded`);
  const exports = await extension.activate();
  await exports.ready;
  return exports;
}

async function decorationOf(path: string): Promise<vscode.FileDecoration | undefined> {
  const { provider } = await api();
  return provider.provideFileDecoration(vscode.Uri.file(join(fixture, path)));
}

function colorId(decoration: vscode.FileDecoration | undefined): string | undefined {
  // ThemeColor has an `id` at run time; the 1.85 typings do not declare it.
  return (decoration?.color as unknown as { id: string } | undefined)?.id;
}

describe('Sumo DVC decorations', () => {
  const expectations: Array<[path: string, badge: string | undefined, color: string | undefined]> = [
    ['data', 'DV', 'sumoDvc.dvcForeground'],
    ['data/raw/a.csv', 'DV', 'sumoDvc.dvcForeground'],
    ['big.duckdb', 'DV', 'sumoDvc.dvcForeground'],
    ['model.pkl', 'DV', 'sumoDvc.dvcForeground'],
    ['root.bin', 'LF', 'sumoDvc.lfsForeground'],
    ['models/deep/w.bin', 'LF', 'sumoDvc.lfsForeground'],
    ['models', undefined, 'sumoDvc.lfsForeground'],
    ['models/deep', undefined, 'sumoDvc.lfsForeground'],
  ];

  for (const [path, badge, color] of expectations) {
    it(`${path} is coloured ${color}${badge ? ` with ${badge}` : ''}`, async () => {
      const decoration = await decorationOf(path);
      assert.strictEqual(decoration?.badge, badge);
      assert.strictEqual(colorId(decoration), color);
    });
  }

  for (const path of ['data/skip', 'data/skip/s.txt', 'other', 'README.md', 'big.duckdb.dvc']) {
    it(`${path} is left alone`, async () => {
      assert.strictEqual(await decorationOf(path), undefined);
    });
  }

  it('drops badges when the setting is off, and keeps the colour', async () => {
    const config = vscode.workspace.getConfiguration('sumoDvc');
    await config.update('badges', false, vscode.ConfigurationTarget.Global);
    try {
      const decoration = await decorationOf('data');
      assert.strictEqual(decoration?.badge, undefined);
      assert.strictEqual(colorId(decoration), 'sumoDvc.dvcForeground');
    } finally {
      await config.update('badges', undefined, vscode.ConfigurationTarget.Global);
    }
  });

  it('picks up a new .dvc file without a reload', async () => {
    const { provider } = await api();
    const changed = new Promise<void>((done) => {
      const subscription = provider.onDidChangeFileDecorations(() => {
        subscription.dispose();
        done();
      });
    });
    await vscode.workspace.fs.writeFile(vscode.Uri.file(join(fixture, 'other.dvc')), Buffer.from('outs:\n- path: other\n'));
    await changed;
    assert.strictEqual(colorId(await decorationOf('other/b.txt')), 'sumoDvc.dvcForeground');
  });
});
