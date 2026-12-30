import { dimensions, specification } from './measure.mjs';

const MIN_WIDTH = 240;
const MAX_WIDTH = 3840;
const RETURN_DELAY = 3200;
const REVEAL_EDGE = 12;

export function canvasWidth(value) {
  const width = Number(value);
  return Number.isInteger(width) && width >= MIN_WIDTH && width <= MAX_WIDTH
    ? width
    : null;
}

export function canvas(ui, colors, { $, element, copy }) {
  const { location, history, document } = globalThis;
  const board = $('.board');
  const frame = $('iframe');
  const dialog = $('dialog');
  const size = $('#studio-select-size');
  const width = $('#studio-input-width');
  const inspect = $('#studio-btn-inspect');
  const grid = $('#studio-btn-grid');
  const highlight = $('.highlight');
  const back = $('#studio-btn-return');
  const present = $('#studio-link-present');
  const spec = $('#studio-btn-spec');
  const replay = $('#studio-btn-replay');
  width.min = MIN_WIDTH;
  width.max = MAX_WIDTH;
  let hideTimer;

  function reveal() {
    back.classList.add('visible');
    globalThis.clearTimeout(hideTimer);
    hideTimer = globalThis.setTimeout(
      () => back.classList.remove('visible'),
      RETURN_DELAY,
    );
  }

  function measure() {
    const root = frame.contentDocument?.documentElement;
    if (!root || !frame.clientWidth) {
      return;
    }
    $('.dimensions').textContent = dimensions(frame);
    $('.overflow').hidden = root.scrollWidth <= root.clientWidth;
    highlight.hidden = true;
  }
  const observer = new globalThis.ResizeObserver(measure);

  function resize(value) {
    const url = new URL(location.href);
    if (value) {
      url.searchParams.set('width', value);
    } else {
      url.searchParams.delete('width');
    }
    history.replaceState(null, '', url);
    url.searchParams.set('preview', '');
    present.href = url.href;
    $('.custom').hidden = size.value !== 'custom';
    board.style.width = value && back.hidden ? `${value}px` : '100%';
    $('.stage').scrollLeft = 0;
    measure();
  }

  function configure() {
    const url = new URL(location.href);
    const value = canvasWidth(url.searchParams.get('width'));
    size.value = value ? String(value) : 'fluid';
    if (!size.value) {
      size.value = 'custom';
    }
    width.value = value ?? '';
    back.hidden = !url.searchParams.has('preview');
    document.body.classList.toggle('present', !back.hidden);
    if (!back.hidden) {
      reveal();
    }
    resize(value);
  }

  function leavePresentation() {
    const url = new URL(location.href);
    url.searchParams.delete('preview');
    history.replaceState(null, '', url);
    configure();
    present.focus();
  }

  function inspecting(active) {
    inspect.setAttribute('aria-pressed', String(active));
    $('.inspect-hint').hidden = !active;
    highlight.hidden = true;
  }

  function showSpec(target) {
    const screen = `${location.hash} · ${dimensions(frame)}`;
    const rows = specification(target, ui, screen, colors);
    const list = element('dl', '');
    for (const [term, value] of rows) {
      list.append(element('dt', term), element('dd', value));
    }
    $('.files').replaceChildren(list);
    $('#source-title').textContent = ui.inspectTitle;
    spec.hidden = false;
    spec.onclick = () =>
      copy(rows.map(([term, value]) => `${term}: ${value}`).join('\n'));
    inspecting(false);
    inspect.focus({ preventScroll: true });
    dialog.showModal();
  }

  function escape(event) {
    if (event.key !== 'Escape' || dialog.open || event.defaultPrevented) {
      return;
    }
    if (!back.hidden) {
      leavePresentation();
    } else if (inspect.ariaPressed === 'true') {
      inspecting(false);
      inspect.focus();
    }
  }

  function point(event) {
    if (
      !back.hidden &&
      (event.clientY < REVEAL_EDGE || event.pointerType === 'touch')
    ) {
      reveal();
    }
    if (inspect.ariaPressed !== 'true') {
      return;
    }
    const rect = event.target.getBoundingClientRect();
    highlight.hidden = false;
    Object.assign(highlight.style, {
      left: `${rect.left}px`,
      top: `${rect.top}px`,
      width: `${rect.width}px`,
      height: `${rect.height}px`,
    });
  }

  function activate(event) {
    if (inspect.ariaPressed === 'true') {
      event.preventDefault();
      showSpec(event.target);
      return;
    }
    const link = event.target.closest(
      'a[href^="#pages/"], a[href^="#components/"]',
    );
    if (link) {
      event.preventDefault();
      location.hash = link.hash;
    }
  }

  frame.onload = () => {
    observer.disconnect();
    const doc = frame.contentDocument;
    if (!doc) {
      return;
    }
    observer.observe(frame);
    observer.observe(doc.documentElement);
    doc.addEventListener('click', activate, true);
    doc.addEventListener('pointermove', point);
    doc.addEventListener('pointerdown', point);
    doc.addEventListener(
      'scroll',
      () => {
        highlight.hidden = true;
      },
      true,
    );
    doc.addEventListener('keydown', (event) => {
      if (event.key === 'Enter' && inspect.ariaPressed === 'true') {
        activate(event);
        return;
      }
      escape(event);
    });
  };
  board.onpointerleave = () => {
    highlight.hidden = true;
  };
  globalThis.addEventListener('keydown', escape);
  back.onclick = leavePresentation;
  inspect.onclick = () => inspecting(inspect.ariaPressed !== 'true');
  grid.onclick = () =>
    grid.setAttribute('aria-pressed', String(board.classList.toggle('guides')));
  $('#studio-btn-link').onclick = () => copy(location.href);
  width.onchange = () => {
    if (width.reportValidity()) {
      resize(width.valueAsNumber);
    }
  };
  size.onchange = () => {
    if (size.value === 'custom') {
      width.value = Math.max(MIN_WIDTH, Math.min(MAX_WIDTH, frame.clientWidth));
      resize(width.valueAsNumber);
      width.focus();
      width.select();
      return;
    }
    resize(canvasWidth(size.value));
  };

  return (page, title) => {
    inspecting(false);
    for (const selector of [
      '.toolbar .actions',
      '.stage',
      '.canvas-tools',
      '.readout',
    ]) {
      $(selector).hidden = !page;
    }
    if (!page) {
      back.hidden = true;
      document.body.classList.remove('present');
      observer.disconnect();
      return;
    }
    frame.title = title;
    const source = `<!doctype html>${page.documentElement.outerHTML}`;
    replay.onclick = () => {
      inspecting(false);
      frame.srcdoc = source;
    };
    frame.srcdoc = source;
    configure();
  };
}
