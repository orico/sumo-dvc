import { parse } from 'yaml';

/** File name of DVC's pipeline lock file. Every other tracking file is a `.dvc` file. */
export const DVC_LOCK_FILE = 'dvc.lock';

/**
 * The paths a `.dvc` or `dvc.lock` file tracks, relative to the folder that holds it.
 * Throws when the text is not valid YAML.
 */
export function trackedOutputs(fileName: string, text: string): string[] {
  const doc: unknown = parse(text);
  if (!isRecord(doc)) return [];
  const outs = fileName === DVC_LOCK_FILE ? lockOutputs(doc) : outputList(doc.outs);
  return outs.map(normaliseRelative).filter((p) => p.length > 0);
}

function lockOutputs(doc: Record<string, unknown>): string[] {
  if (!isRecord(doc.stages)) return [];
  return Object.values(doc.stages).flatMap((stage) =>
    isRecord(stage) ? outputList(stage.outs) : [],
  );
}

function outputList(outs: unknown): string[] {
  if (!Array.isArray(outs)) return [];
  return outs
    .map((out: unknown) => (isRecord(out) && typeof out.path === 'string' ? out.path : undefined))
    .filter((p): p is string => p !== undefined);
}

function normaliseRelative(p: string): string {
  return p.replace(/\\/g, '/').replace(/^\.\//, '').replace(/\/+$/, '');
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}
