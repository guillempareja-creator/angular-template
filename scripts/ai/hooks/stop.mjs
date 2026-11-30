#!/usr/bin/env node
/**
 * Stop hook (Claude Code `Stop`, GitHub Copilot `agentStop`). Compares the
 * files with their state when the session started and, once per turn, blocks
 * the end of the turn when:
 *
 * - the changes have no green `npm run check` stamp (Definition of Done), or
 * - assertions or test cases of existing tests were removed or changed
 *   (test-integrity.mjs): the agent must explain them to the user. The user
 *   also gets a warning that does not depend on the agent. Each report is
 *   raised once per session.
 *
 * If the agent stops again (e.g. it is waiting for the user), it is let go and
 * the user sees a warning. docs/ai/workflow.md §5.
 */

import { createHash } from 'node:crypto';
import {
  changedPaths,
  fingerprint,
  headTree,
  isVerified,
  readState,
  requiredLevel,
  writeState,
} from '../dod.mjs';
import { formatReport, weakenedTests } from '../test-integrity.mjs';
import { runHook, sessionIdOf } from './io.mjs';

const COMMANDS = { full: 'npm run check', static: 'npm run check:static' };
const MAX_LISTED_FILES = 10;

function listFiles(paths) {
  const listed = paths.slice(0, MAX_LISTED_FILES).map((path) => `  - ${path}`);
  const rest = paths.length - listed.length;
  return rest > 0 ? [...listed, `  - … y ${rest} más`] : listed;
}

/** Weakened tests not reported yet in this session, or `null`. */
function newTestsReport(state, id, baseline, tree) {
  const report = weakenedTests(baseline, tree);
  if (report.length === 0) {
    return null;
  }

  const signature = createHash('sha1')
    .update(JSON.stringify(report))
    .digest('hex');
  return state.sessions?.[id]?.testsReport === signature
    ? null
    : { report, signature };
}

function rememberTestsReport(state, id, signature) {
  const session = state.sessions?.[id];
  writeState({
    ...state,
    sessions: {
      ...state.sessions,
      [id]: {
        ...session,
        at: session?.at ?? Date.now(),
        testsReport: signature,
      },
    },
  });
}

function dodReason(changed, command) {
  return [
    `Definition of Done pendiente: en esta sesión han cambiado ${changed.length} fichero(s) y no hay un \`${command}\` en verde para su estado actual:`,
    ...listFiles(changed),
    '',
    `- Si la tarea está terminada: usa la skill \`verify\` (ejecuta \`${command}\`, corrige y repite hasta verde) y después termina.`,
    '- Si NO has terminado (esperas una respuesta del usuario o queda trabajo): díselo explícitamente al usuario y termina el turno; no se volverá a bloquear.',
    '- Nunca relajes un gate para conseguir el verde (AGENTS.md).',
  ];
}

function testsReason(report) {
  return [
    'Tests existentes debilitados: en esta sesión se han borrado o cambiado aserciones o casos de test que ya existían:',
    ...formatReport(report),
    '',
    '- Nunca se modifica un test existente para que pase (AGENTS.md). Si lo hiciste para conseguir el verde, restáuralo y arregla el código.',
    '- Si el cambio es intencionado (cambió el comportamiento esperado), explícale al usuario, test por test, qué has cambiado y por qué, y termina.',
  ];
}

function testsWarning(report) {
  return `⚠️ Revisa los tests: se han borrado o cambiado aserciones o casos de test existentes en ${report.map(({ path }) => path).join(', ')}.`;
}

runHook((input) => {
  const id = sessionIdOf(input);
  const state = readState();
  const tree = fingerprint();
  const baseline = state.sessions?.[id]?.tree ?? headTree();

  if (tree === baseline) {
    return {};
  }

  const changed = changedPaths(baseline, tree);
  const level = requiredLevel(changed);
  const command = isVerified(state, tree, level) ? null : COMMANDS[level];
  const tests = newTestsReport(state, id, baseline, tree);

  if (!command && !tests) {
    return {};
  }
  if (tests) {
    rememberTestsReport(state, id, tests.signature);
  }

  const warnings = [
    ...(tests ? [testsWarning(tests.report)] : []),
    ...(command && input.stop_hook_active === true
      ? [
          `⚠️ Cambios sin verificar: no hay un \`${command}\` en verde para el estado actual (${changed.length} fichero(s) cambiados en esta sesión).`,
        ]
      : []),
  ];
  const systemMessage = warnings.length > 0 ? warnings.join('\n') : undefined;

  if (input.stop_hook_active === true) {
    return { systemMessage };
  }

  return {
    decision: 'block',
    systemMessage,
    reason: [
      ...(tests ? [...testsReason(tests.report), ''] : []),
      ...(command ? dodReason(changed, command) : []),
    ].join('\n'),
  };
});
