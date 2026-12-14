#!/usr/bin/env node
/**
 * Prepares a machine to pass `npm run check`: npm dependencies and the
 * Playwright browser. Single source for the cloud agents (docs/ai/workflow.md §8):
 *
 * - GitHub Copilot cloud agent: .github/workflows/copilot-setup-steps.yml
 * - Claude Code cloud sessions: SessionStart hook (hooks/session-start.mjs)
 *
 * Dependencies are reinstalled only when package-lock.json changed since the
 * last setup on this machine. Output goes to stderr: stdout belongs to the
 * hooks' JSON response.
 *
 * CLI:
 *   node scripts/ai/setup.mjs
 */

import { execSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import { ROOT } from './dod.mjs';

const LOCK_FILE = join(ROOT, 'package-lock.json');
const MARKER_FILE = join(
  ROOT,
  'node_modules',
  '.cache',
  'ai-setup',
  'lock.sha1',
);
const STDERR = 2;

// Through the shell so `npm` also resolves on Windows (npm.cmd)
function npm(args) {
  execSync(['npm', ...args].join(' '), {
    cwd: ROOT,
    stdio: ['ignore', STDERR, STDERR],
  });
}

function lockHash() {
  return createHash('sha1').update(readFileSync(LOCK_FILE)).digest('hex');
}

function installedLockHash() {
  try {
    return readFileSync(MARKER_FILE, 'utf8').trim();
  } catch {
    return null;
  }
}

export function prepareMachine() {
  const hash = lockHash();
  if (installedLockHash() !== hash) {
    npm(['ci']);
    mkdirSync(dirname(MARKER_FILE), { recursive: true });
    writeFileSync(MARKER_FILE, hash);
  }

  npm(['run', 'e2e:install']);
}

const isCli =
  Boolean(process.argv[1]) &&
  resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isCli) {
  prepareMachine();
}
