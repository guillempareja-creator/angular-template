import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { nodeVersionWarning, sessionStartOutput } from './session-start.mjs';

const RANGE = '^22.22.3 || ^24.15.0 || >=26.0.0';

describe('nodeVersionWarning', () => {
  it('warns only when the Node version does not satisfy engines.node', () => {
    assert.equal(nodeVersionWarning('24.15.0', RANGE), undefined);
    assert.equal(nodeVersionWarning('24.13.0', undefined), undefined);
    assert.match(
      nodeVersionWarning('24.13.0', RANGE),
      /^Node 24\.13\.0 no cumple `engines\.node`/,
    );
  });
});

describe('sessionStartOutput', () => {
  it('gives the context to GitHub Copilot and to Claude Code', () => {
    const output = sessionStartOutput(['first', undefined, 'second']);

    assert.deepEqual(output, {
      additionalContext: 'first\nsecond',
      hookSpecificOutput: {
        hookEventName: 'SessionStart',
        additionalContext: 'first\nsecond',
      },
    });
  });

  it('returns nothing when there is no context', () => {
    assert.deepEqual(sessionStartOutput([undefined]), {});
  });
});
