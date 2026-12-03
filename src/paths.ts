/**
 * Path helpers. Every path inside the extension is absolute and uses forward
 * slashes, so Windows and POSIX paths compare the same way.
 */

export function toPosix(p: string): string {
  return p.replace(/\\/g, '/').replace(/\/+$/, '');
}

export function joinPosix(dir: string, rel: string): string {
  return rel.length === 0 ? dir : `${dir}/${rel}`;
}

/** True when `child` is `parent` or lies below it. */
export function isInside(child: string, parent: string): boolean {
  return child === parent || child.startsWith(`${parent}/`);
}

/** `child` relative to `parent`; `child` must be inside `parent`. */
export function relativeTo(parent: string, child: string): string {
  return child === parent ? '' : child.slice(parent.length + 1);
}

export function dirnamePosix(p: string): string {
  const cut = p.lastIndexOf('/');
  return cut <= 0 ? p.slice(0, cut + 1) : p.slice(0, cut);
}

export function basenamePosix(p: string): string {
  return p.slice(p.lastIndexOf('/') + 1);
}
