import assert from 'node:assert/strict';
import { test } from 'node:test';

import { JSDOM } from 'jsdom';

import { canvasWidth } from '../design/canvas.mjs';
import texts from '../design/es.json' with { type: 'json' };
import {
  compose,
  describeToken,
  groupSamples,
  studioTexts,
} from '../design/library.mjs';
import { contrast, specification } from '../design/measure.mjs';
import { readCatalog } from '../design/samples.mjs';

test('loads removable domain labels and rejects names that would replace the studio', () => {
  const domain = {
    texts: { total: 'Total' },
    components: { 'controls/price': 'Price' },
    pages: { list: 'Orders' },
    roles: { 'color-brand-orders': 'Orders' },
  };
  const labels = studioTexts(texts, { './components/orders/es.json': domain });
  assert.equal(labels.orders.total, 'Total');
  assert.equal(labels.components['orders/controls/price'], 'Price');
  assert.equal(labels.pages['orders/list'], 'Orders');
  assert.equal(labels.studio.roles['color-brand-orders'], 'Orders');
  assert.throws(
    () => studioTexts(texts, { './components/studio/es.json': domain }),
    /studio/,
  );
  assert.throws(
    () => studioTexts(labels, { './components/cart/es.json': domain }),
    /color-brand-orders/,
  );
});

test('keeps token references unambiguous across theme and base styles', () => {
  const rule = 'span { --name: color-brand-action; --sample: #abcd00; }';
  const sheet = (css) =>
    new JSDOM(`<style>${css}</style>`).window.document.styleSheets[0];
  assert.equal(
    readCatalog(sheet(rule), texts.studio)[0].reference,
    '$color-brand-action',
  );
  assert.throws(
    () => readCatalog(sheet(rule + rule), texts.studio),
    /color-brand-action/,
  );
});

test('uses unrounded contrast for WCAG thresholds and does not guess an alpha backdrop', () => {
  const white = 'rgb(255, 255, 255)';
  assert.deepEqual(contrast(white, 'rgb(0, 0, 0)'), {
    ratio: 21,
    normal: 'AAA',
    large: 'AAA',
  });
  assert.equal(contrast('rgb(118, 118, 118)', white).normal, 'AA');
  const below = contrast(white, 'rgb(119, 119, 119)');
  assert.equal(below.normal, null);
  assert.equal(below.large, 'AA');
  assert.equal(contrast(white, 'rgba(0, 0, 0, 0.7)'), null);
});

test('accepts only whole canvas widths in the supported range from shared links', () => {
  assert.equal(canvasWidth('517'), 517);
  for (const value of [null, 'fluid', '-1', '380.5', '390px', '5000']) {
    assert.equal(canvasWidth(value), null);
  }
});

test('identifies nested variants in the handoff and keeps native anchors inside srcdoc', () => {
  const { document } = new JSDOM().window;
  const library = new Map([
    [
      'pages/about',
      {
        html: '<main><template data-use="links" data-variant="home"></template></main>',
      },
    ],
    [
      'components/links',
      { html: '<a href="#home" data-part="home"><span>Home</span></a>' },
    ],
  ]);
  compose(document, 'pages/about', library, texts);
  const link = document.querySelector('a');
  assert.equal(link.getAttribute('href'), 'about:srcdoc#home');
  const ui = texts.studio;
  const spec = Object.fromEntries(
    specification(link.firstChild, ui, 'About', new Map()),
  );
  assert.equal(spec[ui.origin], 'design/components/links.html');
  assert.equal(spec[ui.variant], 'home');
});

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

test('filters the theme by its visible role as well as the Sass value', () => {
  const primary = {
    ...describeToken('color-brand-action', '#abcdef'),
    label: texts.studio.roles['color-primary-500'],
  };
  const tokens = [primary, describeToken('color-primary-500', '#123456')];
  assert.deepEqual(groupSamples(tokens, 'colors', primary.label).brand, [
    primary,
  ]);
  assert.deepEqual(groupSamples(tokens, 'colors', '#abcdef').brand, [primary]);
});

test('composes only the requested variants and rejects missing or ambiguous parts', () => {
  const { document } = new JSDOM().window;
  const library = new Map([
    [
      'components/controls',
      {
        html: '<main><button data-part="copy">Copy</button><button data-part="other"></button><button data-part="other"></button></main>',
        css: 'button{}',
      },
    ],
  ]);
  const render = (variant) => {
    library.set('pages/demo', {
      html: `<template data-use="controls" data-variant="${variant}"></template>`,
    });
    compose(document, 'pages/demo', library, texts);
  };

  render('copy');
  assert.equal(document.body.children.length, 1);
  assert.equal(document.body.firstElementChild.tagName, 'BUTTON');
  assert.equal(document.body.textContent, 'Copy');
  assert.throws(() => render('missing'), /controls → missing/);
  assert.throws(() => render('other'), /controls → other/);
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
    () => render("{{ 'page.unknown' | translate }}"),
    /page\.unknown/,
  );
  assert.throws(() => render('{{ page.unknown }}'), /page\.unknown/);
});
