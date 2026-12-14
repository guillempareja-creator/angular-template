#!/usr/bin/env node
/**
 * SessionStart hook: remembers the state of the files when the agent session
 * starts, so the Stop hook only asks to verify the changes made during the
 * session (not the user's previous work). It also warns the agent when the
 * Node version does not satisfy `engines` (`npm run check` would fail).
 * docs/ai/workflow.md §5.
 *
 * In a Claude Code cloud session it first prepares the machine (setup.mjs),
 * before the baseline is written: `npm ci` wipes node_modules/.cache.
 */

import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { fingerprint, readState, ROOT, writeState } from '../dod.mjs';
import { satisfiesRange } from '../node-version.mjs';
import { prepareMachine } from '../setup.mjs';
import { runHook, sessionIdOf } from './io.mjs';

function isClaudeCloud() {
  return process.env['CLAUDE_CODE_REMOTE'] === 'true';
}

/** Context for the agent when `version` does not satisfy `engines.node` (`range`), or `undefined`. */
export function nodeVersionWarning(version, range) {
  if (typeof range !== 'string' || satisfiesRange(version, range)) {
    return undefined;
  }

  return (
    `Node ${version} no cumple \`engines.node\` de package.json (${range}): \`npm run check\` fallará. ` +
    'Antes de verificar, usa una versión válida (`fnm use` / `nvm use` leen `.nvmrc`) o, si no puedes, díselo al usuario (skill `verify`, §4).'
  );
}

function enginesNodeRange() {
  const { engines } = JSON.parse(
    readFileSync(join(ROOT, 'package.json'), 'utf8'),
  );
  return engines?.node;
}

/** Context for the agent when the cloud machine could not be prepared, or `undefined`. */
function prepareCloudMachine() {
  try {
    prepareMachine();
    return undefined;
  } catch (error) {
    console.error(`[ai hook] machine setup failed: ${String(error)}`);
    return (
      'No se ha podido preparar la máquina cloud (`node scripts/ai/setup.mjs`): `npm run check` puede fallar por el entorno. ' +
      'Reinténtalo una vez; si sigue fallando, explícaselo al usuario (docs/ai/workflow.md §8) y no relajes ningún gate.'
    );
  }
}

/**
 * Hook output with the context for the agent, in both formats: GitHub Copilot
 * reads the top-level `additionalContext`, Claude Code `hookSpecificOutput`.
 */
export function sessionStartOutput(messages) {
  const context = messages.filter(Boolean);
  if (context.length === 0) {
    return {};
  }

  const additionalContext = context.join('\n');
  return {
    additionalContext,
    hookSpecificOutput: { hookEventName: 'SessionStart', additionalContext },
  };
}

runHook(import.meta.url, (input) => {
  const setupError = isClaudeCloud() ? prepareCloudMachine() : undefined;
  const id = sessionIdOf(input);
  const state = readState();

  // Resumed or compacted sessions keep their original baseline
  if (!state.sessions?.[id]) {
    writeState({
      ...state,
      sessions: {
        ...state.sessions,
        [id]: { tree: fingerprint(), at: Date.now() },
      },
    });
  }

  return sessionStartOutput([
    setupError,
    nodeVersionWarning(process.versions.node, enginesNodeRange()),
  ]);
});
