import path from 'node:path';
import fg from 'fast-glob';
import type { ResolvedConfig } from '../types/config.js';
import type { ScanResult, ScannedDirectory } from '../types/operations.js';
import { readTextIfExists } from '../utils/fs.js';
import { isWithinDirectory, sortPaths, toRelativePath } from '../utils/path.js';

async function resolveIncludeRoots(cwd: string, includePatterns: string[]): Promise<string[]> {
  const patterns = includePatterns.length > 0 ? includePatterns : ['.'];
  const roots = new Set<string>();

  for (const pattern of patterns) {
    if (pattern === '.') {
      roots.add(path.resolve(cwd));
      continue;
    }

    const matches = await fg(pattern, {
      cwd,
      onlyDirectories: true,
      unique: true,
      dot: true,
    });

    for (const match of matches) {
      roots.add(path.resolve(cwd, match));
    }
  }

  if (roots.size === 0) {
    roots.add(path.resolve(cwd));
  }

  return sortPaths([...roots]);
}

function isWithinIncludeRoots(absoluteDir: string, includeRoots: string[]): boolean {
  return includeRoots.some((includeRoot) => isWithinDirectory(absoluteDir, includeRoot));
}

export async function scanProject(config: ResolvedConfig): Promise<ScanResult> {
  const includeRoots = await resolveIncludeRoots(config.cwd, config.include);
  const matches = await fg([`**/${config.source}`, `**/${config.target}`], {
    cwd: config.cwd,
    absolute: true,
    onlyFiles: true,
    unique: true,
    dot: true,
    ignore: config.exclude,
  });

  const directories = new Map<string, ScannedDirectory>();

  for (const match of matches) {
    const absoluteDir = path.dirname(match);
    if (!isWithinIncludeRoots(absoluteDir, includeRoots)) {
      continue;
    }

    const dir = toRelativePath(config.cwd, absoluteDir);
    const entry = directories.get(dir) ?? {
      dir,
      absoluteDir,
      sourcePath: null,
      targetPath: null,
      sourceExists: false,
      targetExists: false,
      sourceContent: null,
      targetContent: null,
      sameContent: false,
    };

    if (path.basename(match) === config.source) {
      entry.sourcePath = match;
      entry.sourceExists = true;
    }

    if (path.basename(match) === config.target) {
      entry.targetPath = match;
      entry.targetExists = true;
    }

    directories.set(dir, entry);
  }

  const scannedDirectories = sortPaths([...directories.keys()]);
  const resultDirectories: ScannedDirectory[] = [];

  for (const dir of scannedDirectories) {
    const entry = directories.get(dir)!;
    entry.sourceContent = entry.sourcePath ? await readTextIfExists(entry.sourcePath) : null;
    entry.targetContent = entry.targetPath ? await readTextIfExists(entry.targetPath) : null;
    entry.sameContent = entry.sourceExists && entry.targetExists && entry.sourceContent === entry.targetContent;
    resultDirectories.push(entry);
  }

  return {
    cwd: config.cwd,
    source: config.source,
    target: config.target,
    summary: {
      directoriesScanned: resultDirectories.length,
      sourceCount: resultDirectories.filter((entry) => entry.sourceExists).length,
      targetCount: resultDirectories.filter((entry) => entry.targetExists).length,
      bothCount: resultDirectories.filter((entry) => entry.sourceExists && entry.targetExists).length,
    },
    directories: resultDirectories,
    warnings: [],
  };
}
