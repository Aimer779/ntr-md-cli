import path from 'node:path';

export function toPosixPath(value: string): string {
  return value.split(path.sep).join('/');
}

export function toRelativePath(cwd: string, absolutePath: string): string {
  const relativePath = path.relative(cwd, absolutePath);
  return relativePath === '' ? '.' : toPosixPath(relativePath);
}

export function isWithinDirectory(targetPath: string, basePath: string): boolean {
  const relativePath = path.relative(basePath, targetPath);
  return relativePath === '' || (!relativePath.startsWith('..') && !path.isAbsolute(relativePath));
}

export function sortPaths(values: string[]): string[] {
  return [...values].sort((left, right) => left.localeCompare(right));
}
