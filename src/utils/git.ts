import path from 'node:path';
import { pathExists } from './fs.js';

export async function findGitRoot(startDir: string): Promise<string | null> {
  let currentDir = path.resolve(startDir);

  while (true) {
    if (await pathExists(path.join(currentDir, '.git'))) {
      return currentDir;
    }

    const parentDir = path.dirname(currentDir);
    if (parentDir === currentDir) {
      return null;
    }

    currentDir = parentDir;
  }
}

export async function isInsideGitRepo(startDir: string): Promise<boolean> {
  return (await findGitRoot(startDir)) !== null;
}
