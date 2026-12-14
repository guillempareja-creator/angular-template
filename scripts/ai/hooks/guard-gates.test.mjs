import assert from 'node:assert/strict';
import { join } from 'node:path';
import { describe, it } from 'node:test';

import { ROOT } from '../dod.mjs';
import { guardDecision } from './guard-gates.mjs';

const PATCH = [
  '*** Begin Patch',
  '*** Update File: src/app/app.component.ts',
  '*** Update File: eslint.config.mjs',
  '*** End Patch',
].join('\n');

describe('guardDecision', () => {
  it('asks before an edit tool touches the gate configuration', () => {
    const calls = [
      // Claude Code: absolute path in `tool_input`
      {
        tool_name: 'Edit',
        tool_input: { file_path: join(ROOT, 'eslint.config.mjs') },
      },
      // Copilot (camelCase payload): arguments as a JSON string, relative to `cwd`
      {
        toolName: 'edit',
        toolArgs: JSON.stringify({ path: 'package.json' }),
        cwd: ROOT,
      },
      // apply_patch: the paths travel inside the patch text
      { toolName: 'apply_patch', toolArgs: { input: PATCH } },
      { tool_name: 'create', tool_input: { path: '.github/workflows/x.yml' } },
    ];

    for (const call of calls) {
      const output = guardDecision(call);

      assert.equal(output.permissionDecision, 'ask', JSON.stringify(call));
      assert.equal(output.hookSpecificOutput.permissionDecision, 'ask');
    }
  });

  it('names only the protected files in the reason', () => {
    const { permissionDecisionReason } = guardDecision({
      toolName: 'apply_patch',
      toolArgs: { input: PATCH },
    });

    assert.match(permissionDecisionReason, /\(eslint\.config\.mjs\)/);
    assert.doesNotMatch(permissionDecisionReason, /app\.component\.ts/);
  });

  it('lets other edits and read-only tools through', () => {
    const calls = [
      {
        tool_name: 'Edit',
        tool_input: { file_path: 'src/app/app.component.ts' },
      },
      { tool_name: 'view', tool_input: { path: 'eslint.config.mjs' } },
      { toolName: 'edit', toolArgs: 'not json' },
    ];

    for (const call of calls) {
      assert.deepEqual(guardDecision(call), {}, JSON.stringify(call));
    }
  });
});
