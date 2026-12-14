#!/usr/bin/env node
/**
 * Pending-work check (`npm run lint:todos`), skill `track-todos`: every
 * commented TO-DO of the code has its row in docs/project/TODOS.md linked to
 * its exact line, and every row points to a line that still holds one (a
 * resolved or moved comment leaves no stale row).
 *
 * CLI:
 *   node scripts/checks/todos.mjs
 */

import { posix } from 'node:path';

import {
  existsInRepo,
  isMainModule,
  readRepoFile,
  repoFiles,
  report,
} from './repo.mjs';

const TODOS_FILE = 'docs/project/TODOS.md';
// Split so that this file does not report itself
const MARKER = ['TO', 'DO'].join('');
const COMMENTED_MARKER = new RegExp(
  String.raw`(?:\/\/|\/\*|<!--|^\s*\*)\s*${MARKER}\b`,
);
const SOURCE_FILE = /\.(?:ts|js|mjs|cjs|html|scss|css)$/;
const IGNORED_FILES = new Set(['src/fake-backend/mockServiceWorker.js']);
const ROW_LINK = /\]\(([^)\s#]+)(?:#L(\d+))?\)/g;

/** Lines (1-based) of `source` with a commented TODO. */
export function todoLines(source) {
  return source
    .split('\n')
    .flatMap((line, index) => (COMMENTED_MARKER.test(line) ? [index + 1] : []));
}

/** Links of the table rows of TODOS.md, resolved to repository paths. */
export function todoRows(markdown) {
  const baseDir = posix.dirname(TODOS_FILE);

  return markdown.split('\n').flatMap((text, index) =>
    text.trimStart().startsWith('|')
      ? [...text.matchAll(ROW_LINK)].map((match) => ({
          path: posix.normalize(posix.join(baseDir, match[1])),
          line: match[2] === undefined ? null : Number(match[2]),
          rowLine: index + 1,
        }))
      : [],
  );
}

/**
 * Problems between the TODOs of the code (`Map<path, lines[]>`) and the rows
 * of TODOS.md. `hasTodoAt(path, line)` tells whether a line holds a TODO.
 */
export function todoProblems(todos, rows, hasTodoAt) {
  const linked = new Set(
    rows.map(({ path, line }) => `${path}#L${String(line)}`),
  );
  const missingRows = [...todos].flatMap(([path, lines]) =>
    lines
      .filter((line) => !linked.has(`${path}#L${line}`))
      .map(
        (line) =>
          `${path}:${line}: TODO without its row in ${TODOS_FILE} (skill track-todos)`,
      ),
  );
  const staleRows = rows
    .filter(({ path, line }) => line === null || !hasTodoAt(path, line))
    .map(({ path, line, rowLine }) =>
      line === null
        ? `${TODOS_FILE}:${rowLine}: the link to ${path} needs the line (#Lnn)`
        : `${TODOS_FILE}:${rowLine}: ${path}#L${line} holds no TODO (resolved or moved?)`,
    );

  return [...missingRows, ...staleRows];
}

function main() {
  const todos = new Map(
    repoFiles()
      .filter((file) => SOURCE_FILE.test(file) && !IGNORED_FILES.has(file))
      .map((file) => [file, todoLines(readRepoFile(file))])
      .filter(([, lines]) => lines.length > 0),
  );
  const rows = existsInRepo(TODOS_FILE)
    ? todoRows(readRepoFile(TODOS_FILE))
    : [];
  const hasTodoAt = (path, line) =>
    existsInRepo(path) && todoLines(readRepoFile(path)).includes(line);

  report('TODOs', todoProblems(todos, rows, hasTodoAt));
}

if (isMainModule(import.meta.url)) {
  main();
}
