import assert from 'node:assert/strict';
import { test } from 'node:test';

import { JSDOM } from 'jsdom';

import texts from '../design/es.json' with { type: 'json' };
import { compose, describeToken, groupSamples } from '../design/library.mjs';

test('filters tokens by reference or evaluated value within the selected family', () => {
  const token = describeToken('color-brand-100', '#abcdef');
  const tokens = [token, describeToken('spacing-md', '1rem')];

  assert.deepEqual(groupSamples(tokens, 'colors', ' BRAND ').brand, [token]);
  assert.deepEqual(groupSamples(tokens, 'colors', '#ABC').brand, [token]);
  assert.deepEqual(Object.keys(groupSamples(tokens, 'spacing', 'brand')), []);
});

test('provides a copyable map lookup and keeps new token families discoverable', () => {
  const token = describeToken('custom--header--height', '4rem');

  assert.equal(token.reference, "map.get($custom, 'header', 'height')");
  assert.deepEqual(groupSamples([token], 'other', 'height')[''], [token]);
});

test('composes nested parts, escapes translations and applies each stylesheet once', () => {
  const { document } = new JSDOM().window;
  const library = new Map([
    [
      'pages/list',
      { html: '<template data-use="pair"></template>', css: 'list{}' },
    ],
    [
      'components/pair',
      {
        html: '<template data-use="label"></template>'.repeat(2),
        css: 'pair{}',
      },
    ],
    [
      'components/label',
      { html: "<p>{{ 'label' | translate }}</p>", css: 'p{}' },
    ],
  ]);

  const ids = compose(document, 'pages/list', library, { label: '<b>&</b>' });

  assert.deepEqual(ids, ['pages/list', 'components/pair', 'components/label']);
  assert.equal(document.querySelectorAll('p').length, 2);
  assert.equal(document.querySelector('p').textContent, '<b>&</b>');
  assert.equal(
    document.querySelector('style').textContent,
    'p{}\npair{}\nlist{}',
  );
});

test('supports plain translation keys in text and attributes without a framework', () => {
  const { document } = new JSDOM().window;
  const id = 'pages/first';
  const html = '<p title="{{ page.tip }}">{{page.title}}</p>';
  const page = { tip: '"quoted"', title: '<strong>Title</strong>' };

  compose(document, id, new Map([[id, { html }]]), { page });

  assert.equal(document.querySelector('p').title, page.tip);
  assert.equal(document.querySelector('p').textContent, page.title);
  assert.equal(document.querySelector('strong'), null);
});

test('reports missing components, circular references and unknown translations', () => {
  const { document } = new JSDOM().window;
  const id = 'components/card';
  const render = (html) =>
    compose(document, id, new Map([[id, { html }]]), texts);

  assert.throws(
    () => render('<template data-use="missing"></template>'),
    /components\/missing/,
  );
  assert.throws(
    () => render('<template data-use="card"></template>'),
    /card → components\/card/,
  );
  assert.throws(
    () => render("{{ 'shop.unknown' | translate }}"),
    /shop\.unknown/,
  );
  assert.throws(() => render('{{ page.unknown }}'), /page\.unknown/);
});
