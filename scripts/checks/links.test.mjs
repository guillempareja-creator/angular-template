import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  headingAnchors,
  linkProblems,
  relativeLinks,
  slugify,
} from './links.mjs';

describe('slugify', () => {
  it('builds the GitHub anchor of a heading', () => {
    assert.equal(slugify('3. Capas'), '3-capas');
    assert.equal(
      slugify('12. Reglas de lint de Angular'),
      '12-reglas-de-lint-de-angular',
    );
    assert.equal(
      slugify('🚀 Arrancar un proyecto nuevo'),
      '-arrancar-un-proyecto-nuevo',
    );
    assert.equal(
      slugify('7. Checklist de revisión (PR o generación de IA)'),
      '7-checklist-de-revisión-pr-o-generación-de-ia',
    );
    assert.equal(
      slugify('`base/_variables.scss` — tokens'),
      'base_variablesscss--tokens',
    );
  });
});

describe('headingAnchors', () => {
  it('numbers duplicated headings and ignores code blocks', () => {
    const markdown = [
      '# Title',
      '## Steps',
      '```',
      '## Not a heading',
      '```',
      '## Steps',
    ].join('\n');

    assert.deepEqual(
      [...headingAnchors(markdown)],
      ['title', 'steps', 'steps-1'],
    );
  });
});

describe('relativeLinks', () => {
  it('returns relative links with their line, skipping external links and code', () => {
    const markdown = [
      '[doc](../docs/a.md#intro) and [web](https://example.com)',
      '`[not](a-link.md)`',
      '```md',
      '[example](missing.md)',
      '```',
      '[spaces](<../my file.md>)',
    ].join('\n');

    assert.deepEqual(relativeLinks(markdown), [
      { target: '../docs/a.md#intro', line: 1 },
      { target: '../my file.md', line: 6 },
    ]);
  });
});

describe('linkProblems', () => {
  const files = {
    'docs/a.md': '# A\n## Intro\n',
    'docs/b.md': '# B\n',
    'src/code.ts': 'line 1\nline 2\n',
  };
  const fs = {
    read: (path) => files[path],
    exists: (path) => path in files,
  };

  it('accepts existing files, headings and lines', () => {
    const markdown = '[a](a.md#intro) [code](../src/code.ts#L2) [self](#b)';

    assert.deepEqual(linkProblems('docs/b.md', markdown, fs), []);
  });

  it('reports missing files, headings and lines', () => {
    const markdown = '[x](missing.md)\n[y](a.md#nope)\n[z](../src/code.ts#L9)';

    assert.deepEqual(linkProblems('docs/b.md', markdown, fs), [
      'docs/b.md:1 → missing.md: docs/missing.md does not exist',
      'docs/b.md:2 → a.md#nope: heading #nope does not exist',
      'docs/b.md:3 → ../src/code.ts#L9: line 9 does not exist',
    ]);
  });
});
