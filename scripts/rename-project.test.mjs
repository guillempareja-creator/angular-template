import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  isValidSlug,
  NAME_PLACEHOLDER,
  renameLockfile,
  replacePlaceholders,
  SLUG_PLACEHOLDER,
  slugify,
  stripTemplateSections,
} from './rename-project.mjs';

describe('slugify', () => {
  it('builds a kebab-case slug without accents', () => {
    assert.equal(slugify('Gestión de Expedientes'), 'gestion-de-expedientes');
    assert.equal(slugify('  ¡App 2.0!  '), 'app-2-0');
    assert.equal(isValidSlug(slugify('Gestión de Expedientes')), true);
    assert.equal(isValidSlug('-bad'), false);
  });
});

describe('replacePlaceholders', () => {
  it('replaces the visible name and the slug', () => {
    const text = `# ${NAME_PLACEHOLDER}\n"name": "${SLUG_PLACEHOLDER}"`;

    assert.equal(
      replacePlaceholders(text, { name: 'Expedientes', slug: 'exp' }),
      '# Expedientes\n"name": "exp"',
    );
  });
});

describe('stripTemplateSections', () => {
  it('removes the sections that only make sense in the template', () => {
    const markdown = [
      '# App',
      '',
      '<!-- template:start -->',
      '## Start a project from the template',
      '<!-- template:end -->',
      '',
      '## Development',
    ].join('\n');

    assert.equal(stripTemplateSections(markdown), '# App\n\n## Development');
  });
});

describe('renameLockfile', () => {
  it('renames the root package and keeps the npm format', () => {
    const lockfile = `${JSON.stringify(
      { name: SLUG_PLACEHOLDER, packages: { '': { name: SLUG_PLACEHOLDER } } },
      null,
      2,
    )}\n`;

    assert.equal(
      renameLockfile(lockfile, 'exp'),
      `${JSON.stringify({ name: 'exp', packages: { '': { name: 'exp' } } }, null, 2)}\n`,
    );
  });
});
