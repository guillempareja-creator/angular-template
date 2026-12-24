import '../src/styles/app.scss';
import './studio.scss';
import './select.scss';

import base from '../src/styles/app.scss?inline';
import texts from './es.json';
import { compose, describeToken, groupSamples } from './library.mjs';
import selectStyles from './select.scss?inline';
import tokenCss from './tokens.scss?inline';

const sources = import.meta.glob('./{components,pages}/**/*.{html,scss}', {
  eager: true,
  query: '?raw',
  import: 'default',
});
const styles = import.meta.glob('./{components,pages}/**/*.scss', {
  eager: true,
  query: '?inline',
  import: 'default',
});
const library = new Map();
for (const [path, html] of Object.entries(sources)) {
  if (!path.endsWith('.html')) {
    continue;
  }
  const id = path.slice(2, -'.html'.length);
  const style = `./${id}.scss`;
  const [section, ...parts] = id.split('/');
  const name = parts.join('/');
  library.set(id, {
    html,
    css: styles[style],
    title: texts[section]?.[name] ?? name,
    section:
      section === 'components' && parts.includes('controls')
        ? 'controls'
        : section,
  });
}

const { document, location, navigator } = globalThis;
const $ = (selector) => document.querySelector(selector);
const ui = texts.studio;
const sheet = new globalThis.CSSStyleSheet();
sheet.replaceSync(tokenCss);
document.adoptedStyleSheets.push(sheet);
const tokens = [...sheet.cssRules].map(({ style }) => {
  const name = style.getPropertyValue('--name').trim();
  const value = style.getPropertyValue('--sample').trim();
  return { ...describeToken(name, value), label: ui.roles[name] };
});
const frame = $('iframe');
const dialog = $('dialog');
const menu = $('#studio-btn-menu');
const filter = $('#studio-input-filter');
const size = $('#studio-select-size');
const presenting = new URL(location.href).searchParams.has('preview');
const timers = new Map();

function element(tag, text) {
  const node = document.createElement(tag);
  node.textContent = text;
  return node;
}

function button(id, label, action) {
  const node = element('button', label);
  node.type = 'button';
  node.id = `studio-btn-${id}`;
  node.onclick = action;
  return node;
}

async function copy(value) {
  const status = $(
    dialog.open ? 'dialog [role=status]' : 'body > [role=status]',
  );
  try {
    await navigator.clipboard.writeText(value);
    status.textContent = ui.copied;
  } catch (error) {
    console.error(error);
    status.textContent = ui.copyError;
  }
  globalThis.clearTimeout(timers.get(status));
  timers.set(
    status,
    globalThis.setTimeout(() => {
      status.textContent = '';
    }, 1800),
  );
}

function addSection(section, items) {
  if (!items.length) {
    return;
  }
  $('nav').append(element('h2', ui[section]));
  for (const [id, title] of items) {
    const link = element('a', title);
    link.href = `#${id}`;
    link.id = `studio-link-${id.replaceAll('/', '-')}`;
    link.onclick = () => menu.setAttribute('aria-expanded', 'false');
    $('nav').append(link);
  }
}

function sample({ name, reference, value, group, label }) {
  const node = button(name, '', () => copy(reference));
  const swatch = element('span', group === 'type' ? ui.sample : '');
  if (name.startsWith('line-height-')) {
    swatch.textContent = `${ui.sample}\n${ui.sample}`;
  }
  swatch.setAttribute('aria-hidden', 'true');
  swatch.dataset.token = name;
  node.append(swatch);
  if (label) {
    node.append(element('strong', label));
  }
  node.append(element('code', reference), element('small', value));
  return node;
}

function showTokens(group) {
  const samples = $('.samples');
  samples.replaceChildren();
  const palettes = groupSamples(tokens, group, filter.value);
  const baseColors = element('details', '');
  const summary = element('summary', ui.baseColors);
  summary.id = 'studio-btn-base-colors';
  baseColors.append(summary);
  for (const [palette, items] of Object.entries(palettes)) {
    const target =
      palettes.brand && palette !== 'brand' && !filter.value.trim()
        ? baseColors
        : samples;
    if (palette) {
      target.append(element('h2', ui.palettes[palette] ?? palette));
    }
    const grid = element('div', '');
    grid.className = group;
    grid.append(...items.map(sample));
    target.append(grid);
  }
  if (baseColors.childElementCount > 1) {
    samples.append(baseColors);
  }
  if (!samples.childElementCount) {
    samples.append(element('p', ui.empty));
  }
}

function showCode(ids) {
  $('.files').replaceChildren();
  for (const id of ids) {
    for (const ext of ['html', 'scss']) {
      const source = sources[`./${id}.${ext}`];
      if (source) {
        const header = element('header', '');
        header.append(
          element('code', `design/${id}.${ext}`),
          button(`copy-${id.replaceAll('/', '-')}-${ext}`, ui.copy, () =>
            copy(source),
          ),
        );
        $('.files').append(header, element('pre', source));
      }
    }
  }
  dialog.showModal();
}

function preview(id, title) {
  const page = document.implementation.createHTMLDocument(title);
  page.documentElement.lang = document.documentElement.lang;
  const sheet = page.createElement('style');
  const [section, domain] = id.split('/');
  const previewId = `${section}/${domain}/_preview`;
  const previewStyles = styles[`./${previewId}.scss`];
  sheet.textContent = base + selectStyles + (previewStyles ?? '');
  page.head.append(sheet);
  const ids = compose(page, id, library, texts);
  if (previewStyles) {
    ids.push(previewId);
  }
  frame.title = title;
  frame.srcdoc = `<!doctype html>${page.documentElement.outerHTML}`;
  $('#studio-link-present').href = `?preview#${id}`;
  $('#studio-btn-code').onclick = () => showCode(ids);
}

function render() {
  dialog.close();
  const width = new URL(location.href).searchParams.get('width');
  size.value = width ?? 'fluid';
  if (!size.value || presenting) {
    size.value = 'fluid';
  }
  frame.setAttribute('width', size.value === 'fluid' ? '100%' : size.value);
  const id = location.hash.slice(1) || 'tokens/colors';
  const group = id.slice('tokens/'.length);
  const isGroup = id.startsWith('tokens/') && Object.hasOwn(ui.groups, group);
  const title = isGroup ? ui.groups[group] : library.get(id)?.title;
  document.title = `${title ?? ui.missing} · ${ui.title}`;
  $('h1').textContent = title ?? ui.missing;
  $('main').scrollTop = 0;
  $('.stage').hidden = $('.actions').hidden = true;
  $('.tokens').hidden = !isGroup;
  $('body').classList.toggle('present', presenting && library.has(id));
  $('[role=alert]').textContent = '';
  for (const link of document.querySelectorAll('nav a')) {
    if (link.hash === `#${id}`) {
      link.setAttribute('aria-current', 'page');
    } else {
      link.removeAttribute('aria-current');
    }
  }
  if (isGroup) {
    filter.value = '';
    filter.oninput = () => showTokens(group);
    showTokens(group);
    return;
  }
  if (!library.has(id)) {
    $('[role=alert]').textContent = `${ui.missing}: ${id}`;
    return;
  }
  try {
    preview(id, title);
    $('.stage').hidden = $('.actions').hidden = false;
    $('.stage').scrollLeft = 0;
  } catch (error) {
    $('[role=alert]').textContent = error.message;
    console.error(error);
  }
}

for (const node of document.querySelectorAll('[data-label]')) {
  node.textContent = ui[node.dataset.label];
}
filter.placeholder = ui.filter;
addSection(
  'tokens',
  Object.entries(ui.groups)
    .filter(([key]) => tokens.some((item) => item.group === key))
    .map(([key, title]) => [`tokens/${key}`, title]),
);
for (const section of ['controls', 'components', 'pages']) {
  const items = [...library]
    .filter(([, item]) => item.section === section)
    .map(([id, item]) => [id, item.title]);
  addSection(section, items);
}
if (!library.size) {
  $('nav').append(element('h2', ui.start), element('p', ui.startHint));
}
menu.onclick = () =>
  menu.setAttribute(
    'aria-expanded',
    String(menu.getAttribute('aria-expanded') !== 'true'),
  );
$('.skip').onclick = (event) => {
  event.preventDefault();
  $('main').focus();
};
size.onchange = () => {
  const url = new URL(location.href);
  if (size.value === 'fluid') {
    url.searchParams.delete('width');
  } else {
    url.searchParams.set('width', size.value);
  }
  globalThis.history.replaceState(null, '', url);
  frame.setAttribute('width', size.value === 'fluid' ? '100%' : size.value);
};
$('#studio-btn-close').onclick = () => dialog.close();
frame.onload = () => {
  frame.contentDocument.addEventListener('click', (event) => {
    const link = event.target.closest(
      'a[href^="#pages/"], a[href^="#components/"]',
    );
    if (link) {
      event.preventDefault();
      location.hash = link.hash;
    }
  });
};
globalThis.addEventListener('hashchange', render);
render();
