/**
 * Helpers shared by the repository checks of scripts/checks/: the files of
 * the repository, line numbers and the report of the problems found.
 */

import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = resolve(
  dirname(fileURLToPath(import.meta.url)),
  '..',
  '..',
);

/**
 * Files of the repository, relative to its root and with `/`: tracked and
 * new ones, `.gitignore` respected, deleted ones excluded.
 */
export function repoFiles() {
  return execFileSync(
    'git',
    ['ls-files', '--cached', '--others', '--exclude-standard'],
    { cwd: ROOT, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 },
  )
    .split('\n')
    .filter((path) => path !== '' && existsSync(join(ROOT, path)));
}

export function readRepoFile(path) {
  return readFileSync(join(ROOT, path), 'utf8');
}

export function existsInRepo(path) {
  return existsSync(join(ROOT, path));
}

/** 1-based line number of a character offset of `text`. */
export function lineAt(text, offset) {
  return text.slice(0, offset).split('\n').length;
}

/** Replaces every character but the line breaks, so offsets and lines keep. */
export function blankOut(text) {
  return text.replace(/[^\n]/g, ' ');
}

/** Prints the result of a check and makes the process fail if there are problems. */
export function report(title, problems) {
  if (problems.length === 0) {
    console.log(`✔ ${title}: OK`);
    return;
  }

  console.error(`✖ ${title}: ${problems.length} problem(s)`);
  for (const problem of problems) {
    console.error(`  - ${problem}`);
  }
  process.exitCode = 1;
}

/** Whether the module at `moduleUrl` is the script being run (not imported). */
export function isMainModule(moduleUrl) {
  return (
    Boolean(process.argv[1]) &&
    resolve(process.argv[1]) === fileURLToPath(moduleUrl)
  );
}
