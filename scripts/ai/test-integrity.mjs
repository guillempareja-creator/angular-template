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
const NO_FILE = '/dev/null';
const MAX_LINES_PER_FILE = 5;

//----------------------------------------------------------------
// DIFF
//----------------------------------------------------------------

function isRelevant(line) {
  return ASSERTION.test(line) || TEST_BLOCK.test(line);
}

function normalize(line) {
  return line.replace(/\s+/g, '');
}

function stripPrefix(header) {
  const path = header.trim();
  return path === NO_FILE ? null : path.replace(/^[ab]\//, '');
}

/** Removed and added lines of every test file that already existed. */
function parseDiff(diff) {
  const files = [];
  let current = null;
  let isHeader = false;

  for (const line of diff.split('\n')) {
    if (line.startsWith('diff --git ')) {
      current = { path: null, removed: [], added: [] };
      files.push(current);
      isHeader = true;
    } else if (isHeader && line.startsWith('--- ')) {
      current.path = stripPrefix(line.slice(4));
    } else if (isHeader && line.startsWith('+++ ')) {
      current.path = stripPrefix(line.slice(4)) ?? current.path;
    } else if (line.startsWith('@@')) {
      isHeader = false;
    } else if (!isHeader && current && line.startsWith('-')) {
      current.removed.push(line.slice(1));
    } else if (!isHeader && current && line.startsWith('+')) {
      current.added.push(line.slice(1));
    }
  }

  return files.filter((file) => file.path);
}

/** Relevant removed lines that do not reappear unchanged (moves and reformatting are ignored). */
export function weakenedLines({ removed, added }) {
  const pending = new Map();
  for (const line of added.filter(isRelevant)) {
    const key = normalize(line);
    pending.set(key, (pending.get(key) ?? 0) + 1);
  }

  return removed.filter(isRelevant).filter((line) => {
    const key = normalize(line);
    const count = pending.get(key) ?? 0;
    pending.set(key, count - 1);
    return count === 0;
  });
}

/**
 * Assertions and test cases removed or changed between two tree-ish (trees or
 * commits) in test files that existed in `fromTree`.
 */
export function weakenedTests(fromTree, toTree) {
  const diff = git([
    '-c',
    'core.quotePath=false',
    'diff',
    '--unified=0',
    '--no-color',
    '--find-renames',
    '--diff-filter=DMR',
    fromTree,
    toTree,
    '--',
    ...TEST_PATHSPECS,
  ]);

  return parseDiff(diff)
    .map((file) => ({
      path: file.path,
      lines: weakenedLines(file).map((line) => line.trim()),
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
