import '../src/styles/app.scss';
import './studio.scss';
import './select.scss';

import base from '../src/styles/app.scss?inline';
import { canvas } from './canvas.mjs';
import dictionary from './es.json';
import { compose, studioTexts } from './library.mjs';
import { catalog, colorReferences, readCatalog } from './samples.mjs';
import selectStyles from './select.scss?inline';
import tokenCss from './tokens.scss?inline';

const texts = studioTexts(
  dictionary,
  import.meta.glob('./components/*/es.json', {
    eager: true,
    import: 'default',
  }),
);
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
const themes = Object.entries(styles)
  .filter(([path]) => /^\.\/components\/[^/]+\/tokens\.scss$/.test(path))
  .map(([, css]) => css);
const sheet = new globalThis.CSSStyleSheet();
sheet.replaceSync([...themes, tokenCss].join('\n'));
const tokens = readCatalog(sheet, ui);
document.adoptedStyleSheets.push(sheet);
const dialog = $('dialog');
const menu = $('#studio-btn-menu');
const search = $('#studio-input-search');
const timers = new Map();
const helpers = { $, element, button, copy };
const showTokens = catalog(tokens, ui, helpers);
const showCanvas = canvas(ui, colorReferences(tokens), helpers);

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

const icons = {
  colors: 'M12 3a9 9 0 1 0 0 18c5 0-2-7 5-7 7 0 4-11-5-11ZM7 12h1m1-4h1m4 0h1',
  type: 'M3 6V4h12v2M9 4v16m-4 0h8m0-8v-2h8v2m-4-2v10m-2 0h4',
  spacing: 'M3 4v16M21 4v16M6 12h12m-9-3-3 3 3 3m6-6 3 3-3 3',
  borders: 'M4 20V10a6 6 0 0 1 6-6h10M4 4h.1M12 20h.1M20 20h.1M20 12h.1',
  effects:
    'm10 4 2 6 6 2-6 2-2 6-2-6-6-2 6-2Zm9-2v5m-2.5-2.5h5M19 17v5m-2.5-2.5h5',
  controls: 'M4 4h6v6H4zM14 14h6v6h-6zM14 4h6v6h-6zM4 14h6v6H4z',
  components: 'm12 3 10 5-10 5L2 8ZM2 12l10 5 10-5M2 16l10 5 10-5',
  pages: 'M5 3h10l4 4v14H5ZM14 3v5h5M9 12h6m-6 4h4',
  layout: 'M3 4h18v16H3ZM3 9h18M9 9v11',
};

function icon(key) {
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('aria-hidden', 'true');
  const path = document.createElementNS(ns, 'path');
  path.setAttribute('d', icons[key] ?? icons.layout);
  svg.append(path);
  return svg;
}

function addSection(section, items) {
  if (!items.length) {
    return;
  }
  const group = element('div', '');
  const heading = element('h2', ui[section]);
  heading.append(element('small', items.length));
  group.append(heading);
  for (const [id, title] of items) {
    const link = element('a', title);
    link.prepend(icon(section === 'tokens' ? id.split('/')[1] : section));
    link.title = id;
    link.href = `#${id}`;
    link.id = `studio-link-${id.replaceAll('/', '-')}`;
    link.onclick = () => {
      menu.setAttribute('aria-expanded', 'false');
      $('main').focus();
    };
    group.append(link);
  }
  $('nav').append(group);
}

function searchLibrary() {
  const query = search.value.trim().toLowerCase();
  for (const group of document.querySelectorAll('nav > div')) {
    const links = [...group.querySelectorAll('a')];
    for (const link of links) {
      link.hidden = !`${link.textContent} ${link.title}`
        .toLowerCase()
        .includes(query);
    }
    const count = links.filter((link) => !link.hidden).length;
    group.hidden = !count;
    group.querySelector('small').textContent = count;
  }
  $('.not-found').hidden = Boolean($('nav a:not([hidden])'));
}

function showCode(ids) {
  $('#source-title').textContent = ui.code;
  $('#studio-btn-spec').hidden = true;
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
  showCanvas(page, title);
  $('#studio-btn-code').onclick = () => showCode(ids);
}

function render() {
  dialog.close();
  showCanvas(null);
  const id = location.hash.slice(1) || 'tokens/colors';
  const group = id.slice('tokens/'.length);
  const isGroup = id.startsWith('tokens/') && Object.hasOwn(ui.groups, group);
  const title = isGroup ? ui.groups[group] : library.get(id)?.title;
  document.title = `${title ?? ui.missing} · ${ui.title}`;
  $('h1').textContent = title ?? ui.missing;
  $('.category').textContent = isGroup
    ? ui.tokens
    : (ui[library.get(id)?.section] ?? '');
  $('main').scrollTop = 0;
  $('.tokens').hidden = !isGroup;
  $('[role=alert]').textContent = '';
  for (const link of document.querySelectorAll('nav a')) {
    if (link.hash === `#${id}`) {
      link.setAttribute('aria-current', 'page');
      link.scrollIntoView({ block: 'nearest' });
    } else {
      link.removeAttribute('aria-current');
    }
  }
  if (isGroup) {
    showTokens(group);
    return;
  }
  if (!library.has(id)) {
    $('[role=alert]').textContent = `${ui.missing}: ${id}`;
    return;
  }
  try {
    preview(id, title);
  } catch (error) {
    $('[role=alert]').textContent = error.message;
    console.error(error);
  }
}

for (const node of document.querySelectorAll('[data-label]')) {
  node.textContent = ui[node.dataset.label];
}
for (const node of document.querySelectorAll('[data-tip]')) {
  node.title = ui[node.dataset.tip];
}
search.placeholder = ui.search;
search.oninput = searchLibrary;
globalThis.addEventListener('keydown', (event) => {
  if (dialog.open || !$('nav').getClientRects().length) {
    return;
  }
  if (event.key === '/' && !event.target.matches('input, select, textarea')) {
    event.preventDefault();
    search.focus();
  }
  if (event.key === 'Escape' && event.target === search) {
    search.value = '';
    searchLibrary();
  }
});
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
$('#studio-btn-close').onclick = () => dialog.close();
globalThis.addEventListener('hashchange', render);
render();
