#!/usr/bin/env node
/**
 * Test integrity check, shared by the Stop hook and the CI
 * (docs/architecture/testing.md §5).
 *
 * An agent that cannot make a test pass may be tempted to weaken it. This
 * compares two states of the repository and reports the assertions and test
 * cases that were removed or changed in test files that already existed.
 * Adding new tests or new assertions is never reported. It is a review
 * signal, not a gate: a behaviour change can legitimately change a test, but
 * a human must know and the change must be explained.
 *
 * CLI:
 *   node scripts/ai/test-integrity.mjs [base]
 *     Compares the working tree with the merge base of `base` (default HEAD).
 *     In GitHub Actions it also writes warning annotations and a job summary.
 *     Always exits 0.
 */

import { appendFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import { fingerprint, git } from './dod.mjs';

const TEST_PATHSPECS = [
  ':(glob)**/*.spec.ts',
  ':(glob)e2e/**/*.ts',
  ':(glob)scripts/**/*.test.mjs',
];
// expect(…), expect.soft(…), expectOne(…), assert(…), httpTesting.verify()…
const ASSERTION = /\b(?:expect|assert)\w*\s*(?:<[^>]*>)?\s*[.(]|\.verify\(\)/;
// it(…), test(…), describe(…), it.each(…)(…), test.describe(…)…
const TEST_BLOCK = /^\s*(?:it|test|describe)\b[\w.]*\s*[(`]/;
const OPENING_BRACKETS = /[([{]/g;
const CLOSING_BRACKETS = /[)\]}]/g;
// Guard against unbalanced brackets: no statement of a test is longer
const STATEMENT_MAX_LINES = 20;
const MAX_LINES_PER_FILE = 5;

//----------------------------------------------------------------
// STATEMENTS
//----------------------------------------------------------------

function isRelevant(line) {
  return ASSERTION.test(line) || TEST_BLOCK.test(line);
}

function bracketDepth(line) {
  return (
    (line.match(OPENING_BRACKETS)?.length ?? 0) -
    (line.match(CLOSING_BRACKETS)?.length ?? 0)
  );
}

/** Whether the statement that reached `lines[end]` with `depth` open brackets is complete. */
function isComplete(lines, end, depth, isBlock) {
  // A test block is reported by its header (name and options), up to its body
  if (isBlock && lines[end].trimEnd().endsWith('{')) {
    return true;
  }
  const next = lines[end + 1]?.trim() ?? '';
  return depth <= 0 && !next.startsWith('.');
}

/** Index of the last line of the statement that starts at `lines[start]`. */
function statementEnd(lines, start) {
  const isBlock = TEST_BLOCK.test(lines[start]);
  const last = Math.min(lines.length - 1, start + STATEMENT_MAX_LINES);
  let end = start;
  let depth = bracketDepth(lines[start]);

  while (end < last && !isComplete(lines, end, depth, isBlock)) {
    end += 1;
    depth += bracketDepth(lines[end]);
  }
  return end;
}

/**
 * Assertions and test-block headers of a test file, whole even when Prettier
 * splits them over several lines (`expect(x).toContain(\n  'value',\n);`).
 */
export function relevantStatements(source) {
  const lines = source.split('\n');
  const statements = [];

  for (let index = 0; index < lines.length; index += 1) {
    if (isRelevant(lines[index])) {
      const end = statementEnd(lines, index);
      statements.push(lines.slice(index, end + 1).join('\n'));
      index = end;
    }
  }
  return statements;
}

/** Comparison key: insensitive to whitespace and to the trailing commas Prettier adds or removes. */
function normalize(statement) {
  return statement.replace(/\s+/g, '').replace(/,(?=[)\]}])/g, '');
}

function oneLine(statement) {
  return statement.replace(/\s+/g, ' ').trim();
}

/** Relevant statements of `before` missing from `after` (moves and reformatting are ignored). */
export function weakenedStatements(before, after) {
  const pending = new Map();
  for (const statement of relevantStatements(after)) {
    const key = normalize(statement);
    pending.set(key, (pending.get(key) ?? 0) + 1);
  }

  return relevantStatements(before).filter((statement) => {
    const key = normalize(statement);
    const count = pending.get(key) ?? 0;
    pending.set(key, count - 1);
    return count <= 0;
  });
}

//----------------------------------------------------------------
// REPOSITORY
//----------------------------------------------------------------

/** Test files that existed in `fromTree` and changed: `{ path, oldPath, isDeleted }`. */
function changedTestFiles(fromTree, toTree) {
  const fields = git([
    'diff',
    '--name-status',
    '-z',
    '--find-renames',
    '--diff-filter=DMR',
    fromTree,
    toTree,
    '--',
    ...TEST_PATHSPECS,
  ])
    .split('\0')
    .filter(Boolean);
  const files = [];

  for (let index = 0; index < fields.length;) {
    const status = fields[index];
    const isRename = status.startsWith('R');
    const oldPath = fields[index + 1];
    const path = isRename ? fields[index + 2] : oldPath;
    files.push({ path, oldPath, isDeleted: status === 'D' });
    index += isRename ? 3 : 2;
  }
  return files;
}

function contentAt(tree, path) {
  return git(['show', `${tree}:${path}`]);
}

/**
 * Assertions and test cases removed or changed between two tree-ish (trees or
 * commits) in test files that existed in `fromTree`.
 */
export function weakenedTests(fromTree, toTree) {
  return changedTestFiles(fromTree, toTree)
    .map(({ path, oldPath, isDeleted }) => ({
      path,
      lines: weakenedStatements(
        contentAt(fromTree, oldPath),
        isDeleted ? '' : contentAt(toTree, path),
      ).map(oneLine),
    }))
    .filter((file) => file.lines.length > 0);
}

/** Human-readable list, one block per file. */
export function formatReport(report) {
  return report.flatMap(({ path, lines }) => {
    const listed = lines
      .slice(0, MAX_LINES_PER_FILE)
      .map((line) => `      ${line}`);
    const rest = lines.length - listed.length;
    return [
      `  - ${path}`,
      ...listed,
      ...(rest > 0 ? [`      … y ${rest} más`] : []),
    ];
  });
}

//----------------------------------------------------------------
// CLI
//----------------------------------------------------------------

function escapeAnnotation(text) {
  return text
    .replaceAll('%', '%25')
    .replaceAll('\r', '%0D')
    .replaceAll('\n', '%0A');
}

function reportToGitHub(report) {
  for (const { path, lines } of report) {
    const message = `Removed or changed in an existing test (explain it in the PR):\n${lines.join('\n')}`;
    console.log(
      `::warning file=${path},title=Existing test weakened?::${escapeAnnotation(message)}`,
    );
  }

  const summaryFile = process.env['GITHUB_STEP_SUMMARY'];
  if (summaryFile) {
    const rows = report.flatMap(({ path, lines }) =>
      lines.map(
        (line) => `| \`${path}\` | \`${line.replaceAll('|', '\\|')}\` |`,
      ),
    );
    appendFileSync(
      summaryFile,
      [
        '## ⚠️ Assertions or test cases removed or changed',
        '',
        'Check that each change reflects an intended behaviour change and not a test weakened to pass.',
        '',
        '| File | Line |',
        '| --- | --- |',
        ...rows,
        '',
      ].join('\n'),
    );
  }
}

function main(base = 'HEAD') {
  const from = git(['merge-base', base, 'HEAD']);
  const report = weakenedTests(from, fingerprint());

  if (report.length === 0) {
    console.log(
      `✔ Test integrity: no existing assertion or test case removed or changed since ${base}.`,
    );
    return;
  }

  console.log(
    `⚠️ Test integrity: assertions or test cases removed or changed since ${base}:`,
  );
  console.log(formatReport(report).join('\n'));
  if (process.env['GITHUB_ACTIONS'] === 'true') {
    reportToGitHub(report);
  }
}

const isCli =
  Boolean(process.argv[1]) &&
  resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isCli) {
  main(process.argv[2]);
}
