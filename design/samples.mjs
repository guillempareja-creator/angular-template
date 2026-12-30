import { describeToken, groupSamples } from './library.mjs';
import { contrast } from './measure.mjs';

const { document } = globalThis;

export function readCatalog(sheet, ui) {
  const names = new Set();
  const tokens = [...sheet.cssRules].map(({ style }) => {
    const name = style.getPropertyValue('--name').trim();
    if (names.has(name)) {
      throw new Error(`${ui.duplicate}: $${name}`);
    }
    names.add(name);
    const value = style.getPropertyValue('--sample').trim();
    return { ...describeToken(name, value), label: ui.roles[name] };
  });
  return tokens;
}

export function colorReferences(tokens) {
  const colors = new Map();
  const probe = document.createElement('span');
  probe.style.backgroundColor = 'var(--sample)';
  document.body.append(probe);
  for (const token of tokens.filter((item) => item.group === 'colors')) {
    probe.dataset.token = token.name;
    const value = globalThis.getComputedStyle(probe).backgroundColor;
    colors.set(value, [...(colors.get(value) ?? []), token.reference]);
  }
  probe.remove();
  return colors;
}

export function catalog(tokens, ui, { $, element, button, copy }) {
  const filter = $('#studio-input-filter');
  const type = $('#studio-input-sample');
  const compare = $('#studio-checkbox-contrast');
  const panel = $('.contrast');
  const samples = $('.samples');
  filter.placeholder = ui.filter;
  type.placeholder = ui.sample;
  let first;

  function compareColor(swatch, reference) {
    const color = globalThis.getComputedStyle(swatch).backgroundColor;
    if (!first) {
      first = { color, reference };
      panel.replaceChildren(element('code', reference), ui.chooseBackground);
      return;
    }
    const result = contrast(first.color, color);
    const text = first;
    first = null;
    if (!result) {
      panel.textContent = `${ui.opaque} ${ui.chooseAgain}`;
      return;
    }
    const example = element('strong', ui.sample);
    example.style.color = text.color;
    example.style.backgroundColor = color;
    panel.replaceChildren(
      example,
      element('code', `${text.reference} / ${reference}`),
      element('b', `${result.ratio.toFixed(2)}:1`),
      element('span', `${ui.normal}: ${result.normal ?? ui.fail}`),
      element('span', `${ui.large}: ${result.large ?? ui.fail}`),
      element('small', ui.chooseAgain),
    );
  }

  function sample({ name, reference, value, group, label }) {
    const swatch = element('span', '');
    const node = button(name, '', () => {
      if (compare.checked) {
        compareColor(swatch, reference);
        return;
      }
      copy(reference);
    });
    if (group === 'type') {
      const text = type.value.trim() || ui.sample;
      swatch.textContent = name.startsWith('line-height-')
        ? `${text}\n${text}`
        : text;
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

  function show(group) {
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

  compare.onchange = () => {
    first = null;
    panel.hidden = !compare.checked;
    panel.textContent = ui.chooseText;
    $('.tip').hidden = compare.checked;
  };
  return (group) => {
    filter.value = '';
    compare.checked = false;
    compare.onchange();
    $('.compare').hidden = group !== 'colors';
    $('.type-sample').hidden = group !== 'type';
    filter.oninput = type.oninput = () => show(group);
    show(group);
  };
}
