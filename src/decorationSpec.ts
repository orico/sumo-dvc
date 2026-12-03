import type { TrackKind } from './trackedPaths';

/** What a tracked path looks like in the Explorer, free of the VS Code API so it can be tested. */
export interface DecorationSpec {
  badge?: string;
  tooltip: string;
  colorId: string;
}

export const DVC_COLOR_ID = 'sumoDvc.dvcForeground';
export const LFS_COLOR_ID = 'sumoDvc.lfsForeground';

const SPECS: Record<TrackKind, DecorationSpec> = {
  dvc: { badge: 'DV', tooltip: 'Tracked by DVC', colorId: DVC_COLOR_ID },
  lfs: { badge: 'LF', tooltip: 'Stored in Git LFS', colorId: LFS_COLOR_ID },
  // No badge on folders: VS Code badges are for the item itself, and the colour already says it.
  lfsFolder: { tooltip: 'Holds files stored in Git LFS', colorId: LFS_COLOR_ID },
};

export function decorationSpec(kind: TrackKind, showBadges: boolean): DecorationSpec {
  const spec = SPECS[kind];
  return showBadges ? spec : { tooltip: spec.tooltip, colorId: spec.colorId };
}
