import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { satisfiesRange } from './node-version.mjs';

const ENGINES = '^22.22.3 || ^24.15.0 || >=26.0.0';

describe('satisfiesRange', () => {
  for (const [version, expected] of [
    ['24.15.0', true],
    ['24.22.3', true],
    ['v24.13.0', false],
    ['22.22.3', true],
    ['22.21.9', false],
    ['23.11.0', false],
    ['25.0.0', false],
    ['26.0.0', true],
    ['27.4.1', true],
  ]) {
    it(`${version} → ${String(expected)}`, () => {
      assert.equal(satisfiesRange(version, ENGINES), expected);
    });
  }

  it('supports tilde and exact versions, and never fails on unknown syntax', () => {
    assert.equal(satisfiesRange('1.2.9', '~1.2.3'), true);
    assert.equal(satisfiesRange('1.3.0', '~1.2.3'), false);
    assert.equal(satisfiesRange('1.2.3', '1.2.3'), true);
    assert.equal(satisfiesRange('1.0.0', '>= 1.x'), true);
  });
});
