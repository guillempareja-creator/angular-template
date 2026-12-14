#!/usr/bin/env node
/**
 * Renames the template: replaces the placeholders of the project with its
 * real name (README.md § Placeholders).
 *
 *   app-template   → technical slug  (package.json, package-lock.json, angular.json, docs)
 *   App Template   → visible name    (index.html, i18n `app.name`, docs)
 *
 * It also removes the README sections that only make sense in the template
 * (between `<!-- template:start -->` and `<!-- template:end -->`). The folder
 * of the repository is not renamed (it is in use while this runs): the
 * command prints the manual steps left.
 *
 * CLI:
 *   npm run rename -- "Gestión de Expedientes"
 *   npm run rename -- "Gestión de Expedientes" --slug expedientes
 *   npm run rename -- "Gestión de Expedientes" --dry
 */

import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { dirname, extname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');

export const SLUG_PLACEHOLDER = 'app-template';
export const NAME_PLACEHOLDER = 'App Template';

const IGNORED_DIRS = new Set([
  'node_modules',
  '.git',
  '.angular',
  '.vscode',
  'dist',
  'coverage',
  'out-tsc',
  'playwright-report',
  'test-results',
  'blob-report',
]);
// The new-project skill documents the placeholders themselves (and is deleted
// when the project starts); the lockfile is updated as JSON
const IGNORED_PATHS = new Set([
  '.claude/skills/new-project',
  'scripts/rename-project.mjs',
  'scripts/rename-project.test.mjs',
  'package-lock.json',
]);
const TEXT_EXTENSIONS = new Set([
  '.json',
  '.ts',
  '.html',
  '.md',
  '.scss',
  '.css',
  '.js',
  '.mjs',
  '.cjs',
  '.yml',
  '.yaml',
]);
const TEMPLATE_SECTION =
  /\n?<!-- template:start -->[\s\S]*?<!-- template:end -->\n?/g;
const README = 'README.md';
const LOCKFILE = 'package-lock.json';

//----------------------------------------------------------------
// TRANSFORMATIONS
//----------------------------------------------------------------

export function slugify(value) {
  return value
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function isValidSlug(slug) {
  return /^[a-z0-9][a-z0-9-]*$/.test(slug);
}

export function replacePlaceholders(text, { name, slug }) {
  return text
    .split(NAME_PLACEHOLDER)
    .join(name)
    .split(SLUG_PLACEHOLDER)
    .join(slug);
}

/** Removes the README sections that only make sense in the template. */
export function stripTemplateSections(markdown) {
  return markdown.replace(TEMPLATE_SECTION, '\n').replace(/\n{3,}/g, '\n\n');
}

/** The lockfile with the project name (root and `packages[""]`), as npm writes it. */
export function renameLockfile(lockfile, slug) {
  const lock = JSON.parse(lockfile);
  lock.name = slug;
  if (lock.packages?.['']) {
    lock.packages[''].name = slug;
  }
  return `${JSON.stringify(lock, null, 2)}\n`;
}

//----------------------------------------------------------------
// FILES
//----------------------------------------------------------------

function textFiles(dir) {
  return readdirSync(dir).flatMap((entry) => {
    const fullPath = join(dir, entry);
    const path = relative(ROOT, fullPath).replaceAll('\\', '/');

    if (IGNORED_PATHS.has(path)) {
      return [];
    }
    if (statSync(fullPath).isDirectory()) {
      return IGNORED_DIRS.has(entry) ? [] : textFiles(fullPath);
    }
    return TEXT_EXTENSIONS.has(extname(entry)) ? [path] : [];
  });
}

function transform(path, content, names) {
  const renamed = replacePlaceholders(content, names);
  return path === README ? stripTemplateSections(renamed) : renamed;
}

function rename(names, isDryRun) {
  const updates = textFiles(ROOT)
    .map((path) => {
      const original = readFileSync(join(ROOT, path), 'utf8');
      return { path, original, updated: transform(path, original, names) };
    })
    .filter(({ original, updated }) => original !== updated);

  const lockfile = readFileSync(join(ROOT, LOCKFILE), 'utf8');
  const updatedLockfile = renameLockfile(lockfile, names.slug);
  if (updatedLockfile !== lockfile) {
    updates.push({ path: LOCKFILE, updated: updatedLockfile });
  }

  if (!isDryRun) {
    for (const { path, updated } of updates) {
      writeFileSync(join(ROOT, path), updated, 'utf8');
    }
  }
  return updates.map(({ path }) => path);
}

//----------------------------------------------------------------
// CLI (messages in Spanish: they are for the user)
//----------------------------------------------------------------

function parseArgs(args) {
  const slugFlagIndex = args.indexOf('--slug');
  const slugValueIndex = slugFlagIndex === -1 ? -1 : slugFlagIndex + 1;
  const name = args.find(
    (arg, index) => !arg.startsWith('--') && index !== slugValueIndex,
  );

  return {
    name,
    explicitSlug: slugFlagIndex === -1 ? null : args[slugValueIndex],
    isDryRun: args.includes('--dry'),
  };
}

function fail(message) {
  console.error(message);
  process.exit(1);
}

function main() {
  const { name, explicitSlug, isDryRun } = parseArgs(process.argv.slice(2));
  if (!name) {
    fail(
      'Falta el nombre del proyecto.\n' +
        'Uso: npm run rename -- "Nombre Visible" [--slug nombre-tecnico] [--dry]',
    );
  }

  const slug = explicitSlug ?? slugify(name);
  if (!isValidSlug(slug)) {
    fail(
      `El slug "${slug}" no es válido: usa minúsculas, números y guiones (npm/angular.json).`,
    );
  }

  const touched = rename({ name, slug }, isDryRun);
  console.log(
    `\n${isDryRun ? '[dry-run] ' : ''}Renombrado "${NAME_PLACEHOLDER}" → "${name}" | "${SLUG_PLACEHOLDER}" → "${slug}"`,
  );
  console.log(
    touched.length > 0
      ? `Ficheros actualizados (${touched.length}):\n  ${touched.join('\n  ')}`
      : 'No se ha encontrado ningún placeholder. ¿Ya se había renombrado el proyecto?',
  );
  console.log(
    '\nPendiente a mano:\n' +
      `  1. Renombrar la carpeta del repo a "${slug}" (con el editor cerrado).\n` +
      '  2. URLs de cada API en src/environments/environment.{tst,prod}.ts.\n' +
      '  3. Favicon en src/assets/images/ y paleta en src/styles/base/_variables.scss.\n' +
      '  4. Responsables técnicos en .github/CODEOWNERS.\n' +
      '  5. `npm run format` y `npm run check`.',
  );
}

const isCli =
  Boolean(process.argv[1]) &&
  resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isCli) {
  main();
}
