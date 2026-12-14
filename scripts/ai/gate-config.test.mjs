import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { readRepoFile, repoFiles } from '../checks/repo.mjs';
import { isProtectedPath } from './gate-config.mjs';

/** CODEOWNERS pattern → RegExp (only the syntax used in that file). */
function ownersPattern(pattern) {
  const body = pattern
    .replace(/^\//, '')
    .replace(/[.+?^${}()|[\]\\]/g, '\\$&')
    .replace(/\*/g, '[^/]*');
  return new RegExp(`^${body}${pattern.endsWith('/') ? '' : '$'}`);
}

const owned = readRepoFile('.github/CODEOWNERS')
  .split('\n')
  .map((line) => line.trim())
  .filter((line) => line !== '' && !line.startsWith('#'))
  .map((line) => ownersPattern(line.split(/\s+/)[0]));

describe('isProtectedPath', () => {
  it('protects the gate configuration and nothing else', () => {
    for (const path of [
      'eslint.config.mjs',
      'tsconfig.spec.json',
      'e2e/tsconfig.json',
      '.husky/pre-push',
      '.github/workflows/ci.yml',
      '.github/CODEOWNERS',
      'scripts/ai/hooks/stop.mjs',
      'scripts/checks/i18n.mjs',
    ]) {
      assert.equal(isProtectedPath(path), true, path);
    }
    for (const path of [
      'src/app/app.component.ts',
      'e2e/specs/app/navigation.spec.ts',
      'scripts/rename-project.mjs',
      'docs/architecture/quality.md',
    ]) {
      assert.equal(isProtectedPath(path), false, path);
    }
  });
});

describe('.github/CODEOWNERS', () => {
  const files = repoFiles();

  it('owns every protected file of the repository', () => {
    const unowned = files
      .filter(isProtectedPath)
      .filter((file) => !owned.some((pattern) => pattern.test(file)));

    assert.deepEqual(unowned, []);
  });

  it('owns only protected files', () => {
    const extra = files
      .filter((file) => owned.some((pattern) => pattern.test(file)))
      .filter((file) => !isProtectedPath(file));

    assert.deepEqual(extra, []);
  });
});
