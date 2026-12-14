import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { requiredLevel } from './dod.mjs';
import { weakenedLines } from './test-integrity.mjs';

describe('weakenedLines', () => {
  it('reports removed or changed assertions and test blocks', () => {
    const lines = weakenedLines({
      removed: [
        '  expect(total).toBe(3);',
        "  it('sums the items', () => {",
        '  const items = [1, 2];',
      ],
      added: ['  expect(total).toBe(4);', '  const items = [1, 2, 3];'],
    });

    assert.deepEqual(lines, [
      '  expect(total).toBe(3);',
      "  it('sums the items', () => {",
    ]);
  });

  it('ignores assertions that are only moved or reformatted', () => {
    const lines = weakenedLines({
      removed: ['expect(a).toBe(1);', 'assert.equal(b, 2);'],
      added: ['assert.equal(b,   2);', '    expect(a).toBe(1);'],
    });

    assert.deepEqual(lines, []);
  });
});

describe('requiredLevel', () => {
  it('asks for the static checks only when every change is Markdown', () => {
    assert.equal(requiredLevel(['README.md', 'docs/a.md']), 'static');
    assert.equal(requiredLevel(['README.md', 'src/main.ts']), 'full');
  });
});
