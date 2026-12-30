const GROUPS = {
  colors: /^(color-|semantic-colors--)/,
  spacing: /^spacing-/,
  type: /^(font-|line-height-)/,
  borders: /^border-/,
  layout: /^(breakpoints--|page-|bar-)/,
  effects: /^(shadow-|z-index-|transition-)/,
};

export function describeToken(name, value) {
  const group =
    Object.keys(GROUPS).find((key) => GROUPS[key].test(name)) ?? 'other';
  const [variable, ...keys] = name.split('--');
  const reference = keys.length
    ? `map.get($${variable}, ${keys.map((key) => `'${key}'`).join(', ')})`
    : `$${variable}`;
  let palette = '';
  if (group === 'colors') {
    palette = name.split('-')[1];
    if (variable === 'semantic-colors') {
      palette = 'semantic';
    } else if (value.startsWith('var(')) {
      palette = 'runtime';
    }
  }
  return { name, value, reference, group, palette };
}

export function groupSamples(tokens, group, query) {
  const filter = query.trim().toLowerCase();
  const matches = tokens.filter(
    (item) =>
      item.group === group &&
      `${item.reference} ${item.value} ${item.label ?? ''}`
        .toLowerCase()
        .includes(filter),
  );
  return Object.groupBy(matches, (item) => item.palette);
}

export function studioTexts(base, dictionaries) {
  const texts = globalThis.structuredClone(base);
  for (const [path, entries] of Object.entries(dictionaries)) {
    const domain = path.split('/').at(-2);
    if (
      Object.hasOwn(texts, domain) ||
      ['pages', 'components'].includes(domain)
    ) {
      throw new Error(`${texts.studio.duplicate}: ${domain}`);
    }
    texts[domain] = entries.texts;
    for (const section of ['pages', 'components']) {
      texts[section] ??= {};
      for (const [id, label] of Object.entries(entries[section] ?? {})) {
        const key = `${domain}/${id}`;
        if (Object.hasOwn(texts[section], key)) {
          throw new Error(`${texts.studio.duplicate}: ${key}`);
        }
        texts[section][key] = label;
      }
    }
    for (const [name, role] of Object.entries(entries.roles ?? {})) {
      if (Object.hasOwn(texts.studio.roles, name)) {
        throw new Error(`${texts.studio.duplicate}: ${name}`);
      }
      texts.studio.roles[name] = role;
    }
  }
  return texts;
}

// Only static translate expressions are supported. No template code is evaluated.
function translate(source, texts) {
  return source.replace(
    /\{\{\s*(?:([\w.]+)|'([\w.]+)'\s*\|\s*translate)\s*\}\}/g,
    (_, literal, translated) => {
      const key = literal ?? translated;
      const value = key.split('.').reduce((node, part) => node?.[part], texts);
      if (typeof value !== 'string') {
        throw new Error(`${texts.studio.textError}: ${key}`);
      }
      return value
        .replaceAll('&', '&amp;')
        .replaceAll('<', '&lt;')
        .replaceAll('"', '&quot;')
        .replaceAll("'", '&#39;');
    },
  );
}

export function compose(document, id, library, texts) {
  const used = new Set();

  function expand(key, parents, variant) {
    const entry = library.get(key);
    if (!entry || parents.includes(key)) {
      throw new Error(
        `${texts.studio.componentError}: ${[...parents, key].join(' → ')}`,
      );
    }
    const fragment = document.createElement('template');
    fragment.innerHTML = translate(entry.html, texts);
    if (variant) {
      const parts = [
        ...fragment.content.querySelectorAll('[data-part]'),
      ].filter((node) => node.dataset.part === variant);
      if (parts.length !== 1) {
        throw new Error(`${texts.studio.variantError}: ${key} → ${variant}`);
      }
      fragment.content.replaceChildren(parts[0]);
    }
    for (const child of fragment.content.children) {
      if (child.localName !== 'template') {
        child.dataset.studioSource = key;
      }
    }
    for (const slot of fragment.content.querySelectorAll(
      'template[data-use]',
    )) {
      slot.replaceWith(
        expand(
          `components/${slot.dataset.use}`,
          [...parents, key],
          slot.dataset.variant,
        ),
      );
    }
    used.add(key);
    return fragment.content;
  }

  document.body.replaceChildren(expand(id, []));
  // A bare fragment in srcdoc otherwise resolves against the host studio URL.
  for (const link of document.querySelectorAll('a[href^="#"]')) {
    const hash = link.getAttribute('href');
    if (!/^#(pages|components)\//.test(hash)) {
      link.setAttribute('href', `about:srcdoc${hash}`);
    }
  }
  const styles = document.createElement('style');
  styles.textContent = [...used].map((key) => library.get(key).css).join('\n');
  document.head.append(styles);
  return [...used].reverse();
}
