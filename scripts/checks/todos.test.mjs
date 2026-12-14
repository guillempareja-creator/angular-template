import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { todoLines, todoProblems, todoRows } from './todos.mjs';

const MARKER = ['TO', 'DO'].join('');

describe('todoLines', () => {
  it('finds commented markers in TypeScript, HTML and SCSS', () => {
    const source = [
      `// ${MARKER}: first`,
      `const text = '${MARKER} in a string';`,
      `/* ${MARKER} block */`,
      `<!-- ${MARKER}: html -->`,
      ` * ${MARKER} in a JSDoc`,
      `// ${MARKER}s are not markers`,
    ].join('\n');

    assert.deepEqual(todoLines(source), [1, 3, 4, 5]);
  });
});

describe('todoRows', () => {
  it('resolves the links of the table rows from docs/project/', () => {
    const markdown = [
      '> See [the skill](../../.claude/skills/track-todos/SKILL.md).',
      '| ⏳ | [env.ts](../../src/env.ts#L5) | Replace the URL |',
      '| ⏳ | [api.ts](../../src/api.ts) | No line |',
    ].join('\n');

    assert.deepEqual(todoRows(markdown), [
      { path: 'src/env.ts', line: 5, rowLine: 2 },
      { path: 'src/api.ts', line: null, rowLine: 3 },
    ]);
  });
});

describe('todoProblems', () => {
  const todos = new Map([['src/env.ts', [5, 9]]]);
  const hasTodoAt = (path, line) =>
    path === 'src/env.ts' && [5, 9].includes(line);

  it('accepts every marker linked to its line', () => {
    const rows = [
      { path: 'src/env.ts', line: 5, rowLine: 1 },
      { path: 'src/env.ts', line: 9, rowLine: 2 },
    ];

    assert.deepEqual(todoProblems(todos, rows, hasTodoAt), []);
  });

  it('reports markers without row and stale or line-less rows', () => {
    const rows = [
      { path: 'src/env.ts', line: 5, rowLine: 1 },
      { path: 'src/env.ts', line: 7, rowLine: 2 },
      { path: 'src/api.ts', line: null, rowLine: 3 },
    ];

    assert.deepEqual(todoProblems(todos, rows, hasTodoAt), [
      `src/env.ts:9: ${MARKER} without its row in docs/project/TODOS.md (skill track-todos)`,
      `docs/project/TODOS.md:2: src/env.ts#L7 holds no ${MARKER} (resolved or moved?)`,
      'docs/project/TODOS.md:3: the link to src/api.ts needs the line (#Lnn)',
    ]);
  });
});
