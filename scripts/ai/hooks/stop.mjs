#!/usr/bin/env node
/**
 * Stop hook (Claude Code `Stop`, GitHub Copilot `agentStop`). Compares the
 * files with their state when the session started and, once per turn, blocks
 * the end of the turn when:
 *
 * - the changes have no green `npm run check` stamp (Definition of Done);
 * - assertions or test cases of existing tests were removed or changed
 *   (test-integrity.mjs); or
 * - the configuration of the quality gates changed (gate-config.mjs), by any
 *   means: edit tools or shell commands.
 *
 * For the last two the agent must explain the changes to the user, who also
 * gets a warning that does not depend on the agent; each report is raised
 * once per session. If the agent stops again (e.g. it is waiting for the
 * user), it is let go and the user sees a warning. docs/ai/workflow.md §5.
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
import { changedGateFiles } from '../gate-config.mjs';
import { formatReport, weakenedTests } from '../test-integrity.mjs';
import { runHook, sessionIdOf } from './io.mjs';

const COMMANDS = { full: 'npm run check', static: 'npm run check:static' };
const MAX_LISTED_FILES = 10;

function listFiles(paths) {
  const listed = paths.slice(0, MAX_LISTED_FILES).map((path) => `  - ${path}`);
  const rest = paths.length - listed.length;
  return rest > 0 ? [...listed, `  - … y ${rest} más`] : listed;
}

//----------------------------------------------------------------
// REVIEW SIGNALS: changes the user must know about, explained by the agent
//----------------------------------------------------------------

export const REVIEW_SIGNALS = [
  {
    stateKey: 'testsReport',
    find: weakenedTests,
    reason: (report) => [
      'Tests existentes debilitados: en esta sesión se han borrado o cambiado aserciones o casos de test que ya existían:',
      ...formatReport(report),
      '',
      '- Nunca se modifica un test existente para que pase (AGENTS.md). Si lo hiciste para conseguir el verde, restáuralo y arregla el código.',
      '- Si el cambio es intencionado (cambió el comportamiento esperado), explícale al usuario, test por test, qué has cambiado y por qué, y termina.',
    ],
    warning: (report) =>
      `⚠️ Revisa los tests: se han borrado o cambiado aserciones o casos de test existentes en ${report.map(({ path }) => path).join(', ')}.`,
  },
  {
    stateKey: 'gatesReport',
    find: changedGateFiles,
    reason: (files) => [
      'Configuración de los quality gates modificada en esta sesión:',
      ...listFiles(files),
      '',
      '- Un gate nunca se relaja para conseguir el verde (AGENTS.md). Si rebajaste una regla, un umbral o un presupuesto, restáuralo y arregla el código.',
      '- Si el cambio es intencionado (endurece un gate o lo pidió el usuario), explícale al usuario, fichero por fichero, qué has cambiado y por qué, y termina.',
    ],
    warning: (files) =>
      `⚠️ Revisa la configuración de los quality gates: ha cambiado ${files.join(', ')}.`,
  },
];

/** Review reports not raised yet in this session: `{ signal, report, signature }`. */
function newReviewReports(state, id, baseline, tree) {
  return REVIEW_SIGNALS.flatMap((signal) => {
    const report = signal.find(baseline, tree);
    if (report.length === 0) {
      return [];
    }

    const signature = createHash('sha1')
      .update(JSON.stringify(report))
      .digest('hex');
    return state.sessions?.[id]?.[signal.stateKey] === signature
      ? []
      : [{ signal, report, signature }];
  });
}

function rememberReviewReports(state, id, reports) {
  const session = state.sessions?.[id];
  const signatures = Object.fromEntries(
    reports.map(({ signal, signature }) => [signal.stateKey, signature]),
  );

  writeState({
    ...state,
    sessions: {
      ...state.sessions,
      [id]: { ...session, at: session?.at ?? Date.now(), ...signatures },
    },
  });
}

//----------------------------------------------------------------
// DEFINITION OF DONE
//----------------------------------------------------------------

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

function dodWarning(changed, command) {
  return `⚠️ Cambios sin verificar: no hay un \`${command}\` en verde para el estado actual (${changed.length} fichero(s) cambiados en esta sesión).`;
}

/**
 * Hook output from what the session left: `changed` paths, the check
 * `command` still missing (`null` when verified), the new review `reports`
 * and whether the agent is stopping again after a block.
 */
export function stopOutput({ changed, command, reports, isStopAgain }) {
  if (!command && reports.length === 0) {
    return {};
  }

  const warnings = [
    ...reports.map(({ signal, report }) => signal.warning(report)),
    ...(command && isStopAgain ? [dodWarning(changed, command)] : []),
  ];
  const systemMessage = warnings.length > 0 ? warnings.join('\n') : undefined;

  if (isStopAgain) {
    return { systemMessage };
  }

  return {
    decision: 'block',
    systemMessage,
    reason: [
      ...reports.flatMap(({ signal, report }) => [
        ...signal.reason(report),
        '',
      ]),
      ...(command ? dodReason(changed, command) : []),
    ].join('\n'),
  };
}

runHook(import.meta.url, (input) => {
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
  const reports = newReviewReports(state, id, baseline, tree);
  if (reports.length > 0) {
    rememberReviewReports(state, id, reports);
  }

  return stopOutput({
    changed,
    command,
    reports,
    isStopAgain: input.stop_hook_active === true,
  });
});
