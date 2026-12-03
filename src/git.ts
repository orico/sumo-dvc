import { spawn } from 'child_process';
import type { GitRunner } from './sources/lfs';

/** Runs the `git` on the PATH. Rejects with git's error output when it exits non-zero. */
export const runGit: GitRunner = (args, cwd, input) =>
  new Promise((resolve, reject) => {
    const child = spawn('git', args, { cwd, stdio: [input === undefined ? 'ignore' : 'pipe', 'pipe', 'pipe'] });
    const out: Buffer[] = [];
    const err: Buffer[] = [];
    child.stdout?.on('data', (chunk: Buffer) => out.push(chunk));
    child.stderr?.on('data', (chunk: Buffer) => err.push(chunk));
    child.on('error', reject);
    child.on('close', (code) => {
      if (code === 0) resolve(Buffer.concat(out).toString('utf8'));
      else reject(new Error(`git ${args[0]} failed: ${Buffer.concat(err).toString('utf8').trim()}`));
    });
    if (input !== undefined && child.stdin) {
      // If git exits before reading everything, writing fails with EPIPE; its exit code reports the real outcome.
      child.stdin.on('error', () => undefined);
      child.stdin.end(input);
    }
  });
