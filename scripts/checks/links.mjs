#!/usr/bin/env node
/**
 * Link check (`npm run lint:links`): every relative link of the Markdown
 * files (docs, skills, README, AGENTS…) points to an existing file, line
 * (`#L12`) or heading (`#3-capas`, GitHub anchors). Code blocks and inline
 * code are skipped: they hold examples, not links. docs/architecture/quality.md §1.
 *
 * CLI:
 *   node scripts/checks/links.mjs
 */

import { posix } from 'node:path';

import {
  blankOut,
  existsInRepo,
  isMainModule,
  lineAt,
  readRepoFile,
  repoFiles,
  report,
} from './repo.mjs';

const LINK = /!?\[[^\]]*\]\((<[^>]+>|[^)\s]+)(?:\s+"[^"]*")?\)/g;
// http:, https:, mailto:, protocol-relative…
const EXTERNAL = /^(?:[a-z][a-z\d+.-]*:|\/\/)/i;
const LINE_ANCHOR = /^L(\d+)(?:-L(\d+))?$/;
const FENCE = /^\s*(```|~~~)/;
const INLINE_CODE = /(`+)[\s\S]*?[^`]\1(?!`)/g;
const HEADING = /^#{1,6}\s+(.+?)\s*#*\s*$/;

//----------------------------------------------------------------
// MARKDOWN
//----------------------------------------------------------------

/** Blanks the fenced code blocks, keeping the line count. */
export function stripFences(markdown) {
  let fence = null;

  return markdown
    .split('\n')
    .map((line) => {
      const match = FENCE.exec(line);
      if (fence === null && match) {
        fence = match[1];
        return '';
      }
      if (fence !== null) {
        if (match?.[1] === fence) {
          fence = null;
        }
        return '';
      }
      return line;
    })
    .join('\n');
}

export function stripCode(markdown) {
  return stripFences(markdown).replace(INLINE_CODE, blankOut);
}

/** Anchor that GitHub generates for a heading. */
export function slugify(heading) {
  return heading
    .replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/<[^>]+>/g, '')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\p{M}\s_-]/gu, '')
    .replace(/\s/g, '-');
}

/** Anchors of every heading of a Markdown document (duplicates get `-1`, `-2`…). */
export function headingAnchors(markdown) {
  const anchors = new Set();
  const counts = new Map();

  for (const line of stripFences(markdown).split('\n')) {
    const match = HEADING.exec(line);
    if (!match) {
      continue;
    }
    const base = slugify(match[1]);
    const count = counts.get(base) ?? 0;
    counts.set(base, count + 1);
    anchors.add(count === 0 ? base : `${base}-${count}`);
  }

  return anchors;
}

/** Relative links of a Markdown document: `{ target, line }`. */
export function relativeLinks(markdown) {
  const text = stripCode(markdown);

  return [...text.matchAll(LINK)]
    .map((match) => ({
      target: match[1].replace(/^<|>$/g, ''),
      line: lineAt(text, match.index),
    }))
    .filter(({ target }) => !EXTERNAL.test(target));
}

//----------------------------------------------------------------
// CHECK
//----------------------------------------------------------------

function resolveTarget(file, path) {
  if (path === '') {
    return file;
  }
  const decoded = decodeURI(path);
  return decoded.startsWith('/')
    ? decoded.slice(1)
    : posix.normalize(posix.join(posix.dirname(file), decoded));
}

function anchorProblem(target, anchor, read) {
  const lines = LINE_ANCHOR.exec(anchor);
  if (lines) {
    const lineCount = read(target).split('\n').length;
    const last = Number(lines[2] ?? lines[1]);
    return last > lineCount ? `line ${last} does not exist` : null;
  }
  if (!target.endsWith('.md')) {
    return null;
  }
  return headingAnchors(read(target)).has(decodeURI(anchor).toLowerCase())
    ? null
    : `heading #${anchor} does not exist`;
}

/**
 * Problems of the links of `file` (a repository path). `read` and `exists`
 * receive repository paths.
 */
export function linkProblems(file, markdown, { read, exists }) {
  return relativeLinks(markdown).flatMap(({ target, line }) => {
    const [path = '', anchor] = target.split('#');
    const resolved = resolveTarget(file, path);
    const where = `${file}:${line} → ${target}`;

    if (!exists(resolved)) {
      return [`${where}: ${resolved} does not exist`];
    }
    const problem = anchor ? anchorProblem(resolved, anchor, read) : null;
    return problem ? [`${where}: ${problem}`] : [];
  });
}

function main() {
  const problems = repoFiles()
    .filter((file) => file.endsWith('.md'))
    .flatMap((file) =>
      linkProblems(file, readRepoFile(file), {
        read: readRepoFile,
        exists: existsInRepo,
      }),
    );

  report('Markdown links', problems);
}

if (isMainModule(import.meta.url)) {
  main();
}
