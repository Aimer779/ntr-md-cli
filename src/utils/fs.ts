import { randomUUID } from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { AppError } from '../errors/AppError.js';
import { ERROR_CODES } from '../errors/codes.js';

export async function pathExists(targetPath: string): Promise<boolean> {
  try {
    await fs.access(targetPath);
    return true;
  } catch {
    return false;
  }
}

export async function ensureDirectory(targetPath: string): Promise<void> {
  await fs.mkdir(targetPath, { recursive: true });
}

export async function readTextIfExists(targetPath: string): Promise<string | null> {
  if (!(await pathExists(targetPath))) {
    return null;
  }

  return fs.readFile(targetPath, 'utf8');
}

export async function writeFileAtomic(targetPath: string, content: string): Promise<void> {
  try {
    await ensureDirectory(path.dirname(targetPath));
    const tempPath = `${targetPath}.${randomUUID()}.tmp`;
    await fs.writeFile(tempPath, content, 'utf8');

    if (await pathExists(targetPath)) {
      await fs.unlink(targetPath);
    }

    await fs.rename(tempPath, targetPath);
  } catch (error) {
    throw new AppError(
      ERROR_CODES.FILE_WRITE_ERROR,
      `Failed to write file: ${targetPath}`,
      error,
    );
  }
}

export async function removeFileIfExists(targetPath: string): Promise<void> {
  try {
    if (await pathExists(targetPath)) {
      await fs.unlink(targetPath);
    }
  } catch (error) {
    throw new AppError(
      ERROR_CODES.FILE_DELETE_ERROR,
      `Failed to delete file: ${targetPath}`,
      error,
    );
  }
}

export async function directoryExists(targetPath: string): Promise<boolean> {
  try {
    const stat = await fs.stat(targetPath);
    return stat.isDirectory();
  } catch {
    return false;
  }
}
