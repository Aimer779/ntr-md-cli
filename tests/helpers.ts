import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';

export async function createTempDir(prefix = 'ntr-md-cli-'): Promise<string> {
  return fs.mkdtemp(path.join(os.tmpdir(), prefix));
}

export async function writeFixtureFile(rootDir: string, relativePath: string, content: string): Promise<string> {
  const targetPath = path.join(rootDir, relativePath);
  await fs.mkdir(path.dirname(targetPath), { recursive: true });
  await fs.writeFile(targetPath, content, 'utf8');
  return targetPath;
}

export async function readJsonFile<T>(targetPath: string): Promise<T> {
  const raw = await fs.readFile(targetPath, 'utf8');
  return JSON.parse(raw) as T;
}

export async function captureStdout(run: () => Promise<void>): Promise<string> {
  const chunks: string[] = [];
  const originalLog = console.log;

  console.log = (...args: unknown[]) => {
    chunks.push(args.map(String).join(' '));
  };

  try {
    await run();
  } finally {
    console.log = originalLog;
  }

  return chunks.join('\n');
}
