import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { REVIEW_SIGNALS, stopOutput } from './stop.mjs';

const [TESTS_SIGNAL, GATES_SIGNAL] = REVIEW_SIGNALS;
const CHANGED = ['src/app/app.component.ts'];
const CHECK = 'npm run check';

describe('stopOutput', () => {
  it('lets the agent stop when the changes are verified and need no review', () => {
    const output = stopOutput({
      changed: CHANGED,
      command: null,
      reports: [],
      isStopAgain: false,
    });

    assert.deepEqual(output, {});
  });

  it('blocks the end of the turn when the changes have no green check', () => {
    const output = stopOutput({
      changed: CHANGED,
      command: CHECK,
      reports: [],
      isStopAgain: false,
    });

    assert.equal(output.decision, 'block');
    assert.match(output.reason, /no hay un `npm run check` en verde/);
    assert.match(output.reason, /src\/app\/app\.component\.ts/);
  });

  it('lets the agent stop again and warns the user instead', () => {
    const output = stopOutput({
      changed: CHANGED,
      command: CHECK,
      reports: [],
      isStopAgain: true,
    });

    assert.equal(output.decision, undefined);
    assert.match(output.systemMessage, /Cambios sin verificar/);
  });

  it('asks to explain weakened tests and gate changes even when verified', () => {
    const output = stopOutput({
      changed: ['eslint.config.mjs', 'src/app/app.component.spec.ts'],
      command: null,
      reports: [
        {
          signal: TESTS_SIGNAL,
          report: [
            {
              path: 'src/app/app.component.spec.ts',
              lines: ['expect(a).toBe(1);'],
            },
          ],
        },
        { signal: GATES_SIGNAL, report: ['eslint.config.mjs'] },
      ],
      isStopAgain: false,
    });

    assert.equal(output.decision, 'block');
    assert.match(output.reason, /Tests existentes debilitados/);
    assert.match(output.reason, /quality gates modificada/);
    assert.match(output.systemMessage, /app\.component\.spec\.ts/);
    assert.match(output.systemMessage, /eslint\.config\.mjs/);
  });
});
