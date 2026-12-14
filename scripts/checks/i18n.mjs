#!/usr/bin/env node
/**
 * i18n check (`npm run lint:i18n`), docs/architecture/i18n.md §6:
 *
 * - every key the app uses exists in every language file;
 * - every key of the language files is used, except the shared `common.*`
 *   (used = it appears as a quoted literal in src/app: pipes,
 *   `translateText()`, route titles or typed maps of keys);
 * - keys are camelCase segments, values are non-empty strings and every
 *   language file has the same keys;
 * - templates have no hardcoded visible text nor text attributes
 *   (`placeholder`, `title`, `alt`, `aria-label`…), not even as a literal
 *   inside a binding or an interpolation without `| translate`.
 *
 * CLI:
 *   node scripts/checks/i18n.mjs
 */

import {
  blankOut,
  isMainModule,
  lineAt,
  readRepoFile,
  repoFiles,
  report,
} from './repo.mjs';

const I18N_DIR = 'src/assets/i18n/';
const DEFAULT_LANGUAGE_FILE = `${I18N_DIR}es.json`;
const APP_DIR = 'src/app/';
const SHARED_KEY_ROOTS = ['common.'];
const KEY_SEGMENT = /^[a-z][a-zA-Z\d]*$/;
const QUOTED_LITERAL = /(['"`])([\w.-]+)\1/g;
const KEY_USAGES = [
  // {{ 'key' | translate }} and [attr]="'key' | translate"
  /(['"`])([\w.-]+)\1\s*\|\s*translate\b/g,
  // translateText(this.translate, 'key')
  /translateText\(\s*[^,()]+,\s*(['"`])([\w.-]+)\1/g,
];
// `title: 'key'` of the routes (TranslatedTitleStrategy)
const ROUTE_TITLE = /\btitle:\s*(['"`])([\w.-]+)\1/g;
const INLINE_TEMPLATE = /\btemplate:\s*`([\s\S]*?)`/g;
const TEXT_ATTRIBUTE =
  /\s(placeholder|title|alt|label|aria-(?:label|description|placeholder|roledescription|valuetext))\s*=\s*(["'])([\s\S]*?)\2/g;
const TAG =
  /<\/?[a-zA-Z][\w:-]*(?:\s+[^\s"'>/=]+(?:\s*=\s*(?:"[^"]*"|'[^']*'|[^\s"'>]+))?)*\s*\/?>/g;
const HTML_COMMENT = /<!--[\s\S]*?-->/g;
const INTERPOLATION = /\{\{[\s\S]*?\}\}/g;
// Property bindings: [placeholder]="…", [attr.aria-label]="…"
const PROPERTY_BINDING = /\[[^\]\s=]+\]\s*=\s*(["'])([\s\S]*?)\1/g;
const EXPRESSION_LITERAL = /(['"])((?:(?!\1)[^\\]|\\.)*)\1/g;
const TRANSLATED_AFTER = /^\s*\|\s*translate\b/;
// Arguments of other pipes are formats, not text: `| date: 'd MMMM y'`
const PIPE_ARGUMENT_BEFORE = /\|\s*\w+\s*:\s*$/;
// Keys and technical values are one lowercase ASCII word; text has spaces, capitals or accents
const TEXT_LIKE = /\s|^\p{Lu}|[^\p{ASCII}]/u;
const ENTITY = /&(?:[a-z]+|#\d+|#x[\da-f]+);/gi;
const BLOCK_START =
  /^@(?:let\b[^;]*;|(?:else\s+if|if|else|for|empty|switch|case|default|defer|placeholder|loading|error)\b)/;
const LETTER = /\p{L}/u;

//----------------------------------------------------------------
// LANGUAGE FILES
//----------------------------------------------------------------

/** Leaves of a translations object: `Map<key, value>`, plus the shape problems. */
export function flattenTranslations(translations, file) {
  const keys = new Map();
  const problems = [];

  const visit = (node, path) => {
    for (const [segment, value] of Object.entries(node)) {
      const key = path === '' ? segment : `${path}.${segment}`;
      if (!KEY_SEGMENT.test(segment)) {
        problems.push(`${file}: "${key}" is not camelCase`);
      }
      if (value !== null && typeof value === 'object') {
        visit(value, key);
      } else if (typeof value !== 'string' || value.trim() === '') {
        problems.push(`${file}: "${key}" must be a non-empty string`);
      } else {
        keys.set(key, value);
      }
    }
  };
  visit(translations, '');

  return { keys, problems };
}

function sameKeysProblems(reference, other, file) {
  const missing = [...reference.keys()].filter((key) => !other.has(key));
  const extra = [...other.keys()].filter((key) => !reference.has(key));

  return [
    ...missing.map((key) => `${file}: missing "${key}" (it is in es.json)`),
    ...extra.map((key) => `${file}: "${key}" is not in es.json`),
  ];
}

//----------------------------------------------------------------
// SOURCES
//----------------------------------------------------------------

/** Keys used through the pipe, `translateText()` or a route title, with their line. */
export function usedKeys(source, { isRoutes = false } = {}) {
  const patterns = isRoutes ? [...KEY_USAGES, ROUTE_TITLE] : KEY_USAGES;

  return patterns.flatMap((pattern) =>
    [...source.matchAll(pattern)].map((match) => ({
      key: match[2],
      line: lineAt(source, match.index),
    })),
  );
}

export function quotedLiterals(source) {
  return [...source.matchAll(QUOTED_LITERAL)].map((match) => match[2]);
}

function skipBalanced(text, start) {
  let depth = 0;
  for (let index = start; index < text.length; index += 1) {
    depth += text[index] === '(' ? 1 : 0;
    depth -= text[index] === ')' ? 1 : 0;
    if (depth === 0) {
      return index + 1;
    }
  }
  return text.length;
}

/** End of the control-flow syntax starting at `start` (`@if (…)`, `@let …;`…), or `start`. */
function blockSyntaxEnd(text, start) {
  const match = BLOCK_START.exec(text.slice(start));
  if (!match) {
    return start;
  }

  const end = start + match[0].length;
  const spaces = text.slice(end).search(/\S/);
  const next = spaces === -1 ? end : end + spaces;
  return text[next] === '(' ? skipBalanced(text, next) : end;
}

/** Blanks `@if (…) {`, `} @else {`, `@for (…)`, `@let x = …;` and braces. */
function blankControlFlow(text) {
  let result = '';
  let index = 0;

  while (index < text.length) {
    const end = text[index] === '@' ? blockSyntaxEnd(text, index) : index;
    if (end > index) {
      result += blankOut(text.slice(index, end));
      index = end;
      continue;
    }
    result += text[index] === '{' || text[index] === '}' ? ' ' : text[index];
    index += 1;
  }

  return result;
}

/** Visible text written directly in a template, with its line. */
export function hardcodedTexts(template) {
  const visible = blankControlFlow(
    template
      .replace(HTML_COMMENT, blankOut)
      .replace(INTERPOLATION, blankOut)
      .replace(TAG, blankOut),
  ).replace(ENTITY, blankOut);

  return visible
    .split('\n')
    .map((line, index) => ({ text: line.trim(), line: index + 1 }))
    .filter(({ text }) => LETTER.test(text));
}

/** Static text attributes of a template (`alt=""` is valid: decorative image). */
export function hardcodedAttributes(template) {
  const withoutComments = template.replace(HTML_COMMENT, blankOut);

  return [...withoutComments.matchAll(TAG)].flatMap((tag) =>
    [...tag[0].matchAll(TEXT_ATTRIBUTE)]
      .filter((attribute) => LETTER.test(attribute[3]))
      .map((attribute) => ({
        text: `${attribute[1]}="${attribute[3]}"`,
        line: lineAt(withoutComments, tag.index + attribute.index),
      })),
  );
}

/** Expressions of a template (interpolations and property bindings) with their offset. */
function templateExpressions(template) {
  return [
    ...[...template.matchAll(INTERPOLATION)].map((match) => ({
      expression: match[0],
      offset: match.index,
    })),
    ...[...template.matchAll(PROPERTY_BINDING)].map((match) => ({
      expression: match[2],
      offset: match.index + match[0].indexOf(match[2]),
    })),
  ];
}

function isUntranslatedText(expression, literal) {
  const before = expression.slice(0, literal.index);
  const after = expression.slice(literal.index + literal[0].length);

  return (
    LETTER.test(literal[2]) &&
    TEXT_LIKE.test(literal[2]) &&
    !TRANSLATED_AFTER.test(after) &&
    !PIPE_ARGUMENT_BEFORE.test(before)
  );
}

/** Text literals inside bindings or interpolations that skip the translate pipe. */
export function hardcodedBindings(template) {
  const source = template.replace(HTML_COMMENT, blankOut);

  return templateExpressions(source).flatMap(({ expression, offset }) =>
    [...expression.matchAll(EXPRESSION_LITERAL)]
      .filter((literal) => isUntranslatedText(expression, literal))
      .map((literal) => ({
        text: literal[2],
        line: lineAt(source, offset + literal.index),
      })),
  );
}

function templatesOf(file, source) {
  if (file.endsWith('.html')) {
    return [{ template: source, firstLine: 1 }];
  }
  return [...source.matchAll(INLINE_TEMPLATE)].map((match) => ({
    template: match[1],
    firstLine: lineAt(source, match.index),
  }));
}

function templateProblems(file, source) {
  return templatesOf(file, source).flatMap(({ template, firstLine }) =>
    [
      ...hardcodedTexts(template),
      ...hardcodedAttributes(template),
      ...hardcodedBindings(template),
    ].map(
      ({ text, line }) =>
        `${file}:${firstLine + line - 1}: hardcoded text "${text}" (use an i18n key)`,
    ),
  );
}

//----------------------------------------------------------------
// CHECK
//----------------------------------------------------------------

/**
 * Every problem of the translations. `languages`: `Map<file, object>` with
 * the default language first; `sources`: `Map<file, text>` of src/app
 * (no specs).
 */
export function i18nProblems(languages, sources) {
  const flattened = [...languages].map(([file, translations]) => ({
    file,
    ...flattenTranslations(translations, file),
  }));
  const [reference] = flattened;
  const literals = new Set();
  const problems = flattened.flatMap((language) => [
    ...language.problems,
    ...(language === reference
      ? []
      : sameKeysProblems(reference.keys, language.keys, language.file)),
  ]);

  for (const [file, source] of sources) {
    quotedLiterals(source).forEach((literal) => literals.add(literal));
    const isRoutes = file.endsWith('.routes.ts');
    for (const { key, line } of usedKeys(source, { isRoutes })) {
      if (!reference.keys.has(key)) {
        problems.push(`${file}:${line}: "${key}" is not in es.json`);
      }
    }
    problems.push(...templateProblems(file, source));
  }

  const unused = [...reference.keys.keys()].filter(
    (key) =>
      !literals.has(key) &&
      !SHARED_KEY_ROOTS.some((root) => key.startsWith(root)),
  );
  problems.push(
    ...unused.map((key) => `${reference.file}: "${key}" is not used`),
  );

  return problems;
}

function main() {
  const files = repoFiles();
  const languageFiles = files
    .filter((file) => file.startsWith(I18N_DIR) && file.endsWith('.json'))
    .sort((a, b) =>
      a === DEFAULT_LANGUAGE_FILE ? -1 : Number(b === DEFAULT_LANGUAGE_FILE),
    );
  const languages = new Map(
    languageFiles.map((file) => [file, JSON.parse(readRepoFile(file))]),
  );
  const sources = new Map(
    files
      .filter(
        (file) =>
          file.startsWith(APP_DIR) &&
          /\.(ts|html)$/.test(file) &&
          !file.endsWith('.spec.ts'),
      )
      .map((file) => [file, readRepoFile(file)]),
  );

  report('i18n', i18nProblems(languages, sources));
}

if (isMainModule(import.meta.url)) {
  main();
}
