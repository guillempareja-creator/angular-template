#!/usr/bin/env node
/**
 * SessionStart hook: remembers the state of the files when the agent session
 * starts, so the Stop hook only asks to verify the changes made during the
 * session (not the user's previous work). docs/ai/workflow.md §5.
 *
 * In a Claude Code cloud session it first prepares the machine (setup.mjs),
 * before the baseline is written: `npm ci` wipes node_modules/.cache.
 */

import { fingerprint, readState, writeState } from '../dod.mjs';
import { prepareMachine } from '../setup.mjs';
import { runHook, sessionIdOf } from './io.mjs';

function isClaudeCloud() {
  return process.env['CLAUDE_CODE_REMOTE'] === 'true';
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

runHook((input) => {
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

  return setupError
    ? {
        hookSpecificOutput: {
          hookEventName: 'SessionStart',
          additionalContext: setupError,
        },
      }
    : {};
});
