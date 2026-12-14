import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { requiredLevel } from './dod.mjs';
import { weakenedStatements } from './test-integrity.mjs';

describe('weakenedStatements', () => {
  it('reports removed or changed assertions and test blocks', () => {
    const lines = weakenedStatements(
      [
        '  expect(total).toBe(3);',
        "  it('sums the items', () => {",
        '  const items = [1, 2];',
      ].join('\n'),
      ['  expect(total).toBe(4);', '  const items = [1, 2, 3];'].join('\n'),
    );

    assert.deepEqual(lines, [
      '  expect(total).toBe(3);',
      "  it('sums the items', () => {",
    ]);
  });

  it('ignores assertions that are only moved or reformatted', () => {
    const lines = weakenedStatements(
      ['expect(a).toBe(1);', 'assert.equal(b, 2);'].join('\n'),
      ['assert.equal(b,   2);', '    expect(a).toBe(1);'].join('\n'),
    );

    assert.deepEqual(lines, []);
  });

  it('reports a change on any line of an assertion split by Prettier', () => {
    const before = [
      '    expect(host.querySelector(\'[role="alert"]\')?.textContent).toContain(',
      "      'main.exampleError',",
      '    );',
    ].join('\n');
    const after = before.replace("'main.exampleError'", "''");

    const lines = weakenedStatements(before, after);

    assert.deepEqual(lines, [before]);
  });

  it('reports a renamed test whose name is on its own line', () => {
    const header = (name) =>
      ['  test(', `    '${name}',`, '    async ({ page }) => {'].join('\n');

    const lines = weakenedStatements(
      header('redirects to the main page'),
      header('works'),
    );

    assert.deepEqual(lines, [header('redirects to the main page')]);
  });

  it('ignores a statement joined or split again by Prettier', () => {
    const lines = weakenedStatements(
      ['expect(value).toEqual(', '  expected,', ');'].join('\n'),
      'expect(value).toEqual(expected);',
    );

    assert.deepEqual(lines, []);
  });
});

describe('requiredLevel', () => {
  it('asks for the static checks only when every change is Markdown', () => {
    assert.equal(requiredLevel(['README.md', 'docs/a.md']), 'static');
    assert.equal(requiredLevel(['README.md', 'src/main.ts']), 'full');
  });
});
