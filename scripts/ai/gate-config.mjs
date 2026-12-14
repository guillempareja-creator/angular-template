#!/usr/bin/env node
/**
 * Configuration of the quality gates: the files that decide what "green"
 * means, which an agent must never change to get a green check without the
 * user knowing. Shared by the PreToolUse hook (asks before an edit), the Stop
 * hook (reports changes made by any means, shell commands included) and the
 * CI (review annotation). .github/CODEOWNERS lists the same files.
 * docs/ai/workflow.md §5.
 *
 * CLI:
 *   node scripts/ai/gate-config.mjs [base]
 *     Lists the gate files changed since the merge base of `base` (default
 *     HEAD), working tree included. In GitHub Actions it also writes warning
 *     annotations and a job summary. Always exits 0.
 */

import { appendFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import { changedPaths, fingerprint, git } from './dod.mjs';

export const PROTECTED_PATHS = [
  /^eslint\.config\.mjs$/,
  /^stylelint\.config\.js$/,
  /^\.stylelintignore$/,
  /^knip\.json$/,
  /^\.dependency-cruiser\.cjs$/,
  /^(e2e\/)?tsconfig(\.[\w-]+)?\.json$/,
  /^angular\.json$/,
  /^playwright\.config\.ts$/,
  /^package\.json$/,
  /^\.prettier(rc|ignore)$/,
  /^\.npmrc$/,
  /^\.husky\//,
  /^\.github\/workflows\//,
  /^\.github\/hooks\//,
  /^\.github\/CODEOWNERS$/,
  /^\.claude\/settings(\.local)?\.json$/,
  /^scripts\/ai\//,
  /^scripts\/checks\//,
];

export function isProtectedPath(path) {
  return PROTECTED_PATHS.some((pattern) => pattern.test(path));
}

/** Gate files that differ between two tree-ish (trees or commits). */
export function changedGateFiles(fromTree, toTree) {
  return changedPaths(fromTree, toTree).filter(isProtectedPath);
}

//----------------------------------------------------------------
// CLI
//----------------------------------------------------------------

function reportToGitHub(files) {
  for (const file of files) {
    console.log(
      `::warning file=${file},title=Quality gate configuration changed::Explain in the PR why this gate changes: a gate is never relaxed to get a green check.`,
    );
  }

  const summaryFile = process.env['GITHUB_STEP_SUMMARY'];
  if (summaryFile) {
    appendFileSync(
      summaryFile,
      [
        '## ⚠️ Quality gate configuration changed',
        '',
        'Check that no rule, threshold or budget was relaxed to get a green check.',
        '',
        ...files.map((file) => `- \`${file}\``),
        '',
      ].join('\n'),
    );
  }
}

function main(base = 'HEAD') {
  const from = git(['merge-base', base, 'HEAD']);
  const files = changedGateFiles(from, fingerprint());

  if (files.length === 0) {
    console.log(`✔ Gate configuration: unchanged since ${base}.`);
    return;
  }

  console.log(`⚠️ Gate configuration changed since ${base}:`);
  console.log(files.map((file) => `  - ${file}`).join('\n'));
  if (process.env['GITHUB_ACTIONS'] === 'true') {
    reportToGitHub(files);
  }
}

const isCli =
  Boolean(process.argv[1]) &&
  resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isCli) {
  main(process.argv[2]);
}
