import { resolve } from 'path';
import Mocha from 'mocha';

const TEST_TIMEOUT_MS = 30_000;

export function run(): Promise<void> {
  const mocha = new Mocha({ ui: 'bdd', color: true, timeout: TEST_TIMEOUT_MS });
  mocha.addFile(resolve(__dirname, 'decorations.test'));
  return new Promise((done, fail) => {
    mocha.run((failures) => (failures > 0 ? fail(new Error(`${failures} integration test(s) failed`)) : done()));
  });
}
