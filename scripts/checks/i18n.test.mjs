import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  flattenTranslations,
  hardcodedAttributes,
  hardcodedBindings,
  hardcodedTexts,
  i18nProblems,
  usedKeys,
} from './i18n.mjs';

describe('flattenTranslations', () => {
  it('flattens the leaves and reports keys and values out of convention', () => {
    const { keys, problems } = flattenTranslations(
      { main: { title: 'Inicio', 'bad-key': 'x', empty: ' ' } },
      'es.json',
    );

    assert.deepEqual(
      [...keys],
      [
        ['main.title', 'Inicio'],
        ['main.bad-key', 'x'],
      ],
    );
    assert.deepEqual(problems, [
      'es.json: "main.bad-key" is not camelCase',
      'es.json: "main.empty" must be a non-empty string',
    ]);
  });
});

describe('usedKeys', () => {
  it('finds the keys of pipes, translateText() and route titles', () => {
    const source = [
      `{{ 'main.title' | translate }}`,
      `[placeholder]="'main.search' | translate"`,
      `translateText(this.translate, 'main.error', { id })`,
      `{ path: 'x', title: 'main.page' }`,
    ].join('\n');

    assert.deepEqual(
      usedKeys(source, { isRoutes: true }).map(
        ({ key, line }) => `${key}:${line}`,
      ),
      ['main.title:1', 'main.search:2', 'main.error:3', 'main.page:4'],
    );
    assert.equal(usedKeys(source).length, 3);
  });
});

describe('hardcodedTexts', () => {
  it('ignores tags, interpolations, control flow, entities and comments', () => {
    const template = [
      '<!-- a comment -->',
      '<h1>{{ "main.title" | translate }}</h1>',
      '@if (items().length > 0) {',
      '  @for (item of items(); track item.id) {',
      '    <li [title]="item.name">{{ item.name }}</li>',
      '  } @empty {',
      '    <li>&times;</li>',
      '  }',
      '} @else if (isLoading()) {',
      '  @let total = items().length;',
      '}',
    ].join('\n');

    assert.deepEqual(hardcodedTexts(template), []);
  });

  it('reports visible text written in the template', () => {
    const template = '<p>\n  Hola {{ name }}\n</p>\n@if (x) {\n  Cargando…\n}';

    assert.deepEqual(hardcodedTexts(template), [
      { text: 'Hola', line: 2 },
      { text: 'Cargando…', line: 5 },
    ]);
  });
});

describe('hardcodedAttributes', () => {
  it('reports static text attributes but not bindings nor decorative alt', () => {
    const template = [
      '<img alt="" ngSrc="a.png" width="1" height="1" />',
      '<input placeholder="Buscar" [title]="\'k\' | translate" />',
      '<button type="button" aria-label="Cerrar">x</button>',
    ].join('\n');

    assert.deepEqual(hardcodedAttributes(template), [
      { text: 'placeholder="Buscar"', line: 2 },
      { text: 'aria-label="Cerrar"', line: 3 },
    ]);
  });
});

describe('hardcodedBindings', () => {
  it('reports text literals in bindings and interpolations without translate', () => {
    const template = [
      `<input [placeholder]="'Escribe tu nombre'" />`,
      `<p>{{ 'Texto fijo' }}</p>`,
      `<button type="button" [attr.aria-label]="'Cerrar'">x</button>`,
      `<p>{{ 'main.welcome' | translate: { name: 'Ana' } }}</p>`,
    ].join('\n');

    assert.deepEqual(hardcodedBindings(template), [
      { text: 'Texto fijo', line: 2 },
      { text: 'Ana', line: 4 },
      { text: 'Escribe tu nombre', line: 1 },
      { text: 'Cerrar', line: 3 },
    ]);
  });

  it('accepts translated keys, technical values and pipe formats', () => {
    const template = [
      `<h1>{{ 'main.title' | translate: { app: 'app.name' | translate } }}</h1>`,
      `<input [placeholder]="'main.search' | translate" />`,
      `<span [attr.aria-invalid]="isInvalid() ? 'true' : 'false'"></span>`,
      `<p>{{ today | date: 'EEEE d MMMM' }}</p>`,
    ].join('\n');

    assert.deepEqual(hardcodedBindings(template), []);
  });
});

describe('i18nProblems', () => {
  const languages = new Map([
    [
      'es.json',
      { common: { close: 'Cerrar' }, main: { title: 'T', unused: 'U' } },
    ],
    ['en.json', { common: { close: 'Close' }, main: { title: 'T' } }],
  ]);

  it('reports missing, unused and unmatched keys', () => {
    const sources = new Map([
      [
        'a.component.html',
        `<h1>{{ 'main.title' | translate }}</h1>\n<p>{{ 'main.nope' | translate }}</p>`,
      ],
    ]);

    assert.deepEqual(i18nProblems(languages, sources), [
      'en.json: missing "main.unused" (it is in es.json)',
      'a.component.html:2: "main.nope" is not in es.json',
      'es.json: "main.unused" is not used',
    ]);
  });

  it('counts a key as used when it is a quoted literal (typed maps of keys)', () => {
    const spanish = new Map([...languages].slice(0, 1));
    const sources = new Map([
      ['a.ts', `const KEYS = { a: 'main.title', b: 'main.unused' };`],
    ]);

    assert.deepEqual(i18nProblems(spanish, sources), []);
  });
});
