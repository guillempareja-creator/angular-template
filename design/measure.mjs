const CHANNEL_MAX = 255;
const LUMINANCE_OFFSET = 0.05;
const TEXT_AA = 4.5;
const LARGE_AA = 3;
const TEXT_AAA = 7;

// Use the browser's resolved opaque sRGB values, not the original Sass notation.
function luminance(color) {
  const match = /^rgb\((\d+), (\d+), (\d+)\)$/.exec(color);
  if (!match) {
    return null;
  }
  const [red, green, blue] = match.slice(1).map((channel) => {
    const value = Number(channel) / CHANNEL_MAX;
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  });
  return red * 0.2126 + green * 0.7152 + blue * 0.0722;
}

export function contrast(foreground, background) {
  const first = luminance(foreground);
  const second = luminance(background);
  if (first === null || second === null) {
    return null;
  }
  const ratio =
    (Math.max(first, second) + LUMINANCE_OFFSET) /
    (Math.min(first, second) + LUMINANCE_OFFSET);
  return {
    ratio,
    normal: ratio >= TEXT_AAA ? 'AAA' : ratio >= TEXT_AA ? 'AA' : null,
    large: ratio >= TEXT_AA ? 'AAA' : ratio >= LARGE_AA ? 'AA' : null,
  };
}

export function dimensions(target) {
  const { width, height } = target.getBoundingClientRect();
  return `${Number(width.toFixed(2))} × ${Number(height.toFixed(2))} px`;
}

export function specification(target, ui, screen, colors) {
  const doc = target.ownerDocument;
  const styles = doc.defaultView.getComputedStyle(target);
  const source = target.closest('[data-studio-source]')?.dataset.studioSource;
  const part = target.closest('[data-part]')?.dataset.part;
  const rows = [
    [ui.screen, screen],
    [ui.element, target.localName],
    [ui.dimensions, dimensions(target)],
  ];
  if (source) {
    rows.push([ui.origin, `design/${source}.html`]);
  }
  if (part) {
    rows.push([ui.variant, part]);
  }
  for (const [key, title] of Object.entries(ui.properties)) {
    const value = styles[key];
    if (value) {
      const tokens = colors.get(value);
      rows.push([title, tokens ? `${value} · ${tokens.join(', ')}` : value]);
    }
  }
  return rows;
}
