import { execFileSync } from 'child_process';
import { mkdtempSync } from 'fs';
import { tmpdir } from 'os';
import { join, resolve } from 'path';
import { runTests } from '@vscode/test-electron';
import { createFixture } from './fixture';

/**
 * On Apple silicon, Node may itself run under Rosetta (as x64), which would make
 * the test runner download the Intel build of VS Code. Ask for the native one.
 */
function nativePlatform(): string | undefined {
  if (process.platform !== 'darwin') return undefined;
  try {
    return execFileSync('sysctl', ['-n', 'hw.optional.arm64'], { encoding: 'utf8' }).trim() === '1' ? 'darwin-arm64' : undefined;
  } catch {
    return undefined;
  }
}

async function main(): Promise<void> {
  const workspace = createFixture();
  // A fresh settings folder per run, so a setting one run changes cannot leak into the next.
  const userData = mkdtempSync(join(tmpdir(), 'sumo-dvc-user-data-'));
  await runTests({
    platform: nativePlatform(),
    extensionDevelopmentPath: resolve(__dirname, '../../..'),
    extensionTestsPath: resolve(__dirname, 'suite/index'),
    launchArgs: [workspace, '--disable-extensions', `--user-data-dir=${userData}`],
    extensionTestsEnv: { SUMO_FIXTURE: workspace },
  });
}

main().catch((error: unknown) => {
  console.error(error);
  process.exit(1);
});
