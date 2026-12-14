// @ts-check
import eslint from '@eslint/js';
import vitest from '@vitest/eslint-plugin';
import angular from 'angular-eslint';
import { defineConfig, globalIgnores } from 'eslint/config';
import prettier from 'eslint-config-prettier';
import playwright from 'eslint-plugin-playwright';
import simpleImportSort from 'eslint-plugin-simple-import-sort';
import sonarjs from 'eslint-plugin-sonarjs';
import tseslint from 'typescript-eslint';

/**
 * Quality gate for humans and AI agents alike. Every rule here is an error:
 * `npm run lint` runs with --max-warnings=0 and is part of `npm run check`.
 */

const NODE_GLOBALS = {
  console: 'readonly',
  process: 'readonly',
  URL: 'readonly',
};

// `skipIf`/`runIf` skip silently depending on a condition: also forbidden
const FOCUSED_OR_SKIPPED_TESTS = {
  selector:
    'CallExpression[callee.object.name=/^(describe|it|test)$/][callee.property.name=/^(only|skip|todo|skipIf|runIf)$/]',
  message: 'Focused, skipped, conditional or todo tests must not be committed.',
};

// Import order (docs/architecture/overview.md §4): side effects, Node
// built-ins, framework, third party, path aliases, relative. `--fix` sorts them.
const IMPORT_GROUPS = [
  [String.raw`^\u0000`],
  ['^node:'],
  ['^@angular/'],
  [String.raw`^@?\w`],
  ['^@(core|shared|pages)/'],
  [String.raw`^\.`],
];

/** Plugin presets mix `warn` and `error`: here every rule is an error. */
function asErrors(rules) {
  return Object.fromEntries(
    Object.entries(rules).map(([rule, level]) => [
      rule,
      level === 'warn' ? 'error' : level,
    ]),
  );
}

const PLAYWRIGHT_RECOMMENDED = playwright.configs['flat/recommended'];

export default defineConfig([
  globalIgnores([
    'dist/',
    'coverage/',
    'out-tsc/',
    '.angular/',
    'playwright-report/',
    'test-results/',
    'src/fake-backend/mockServiceWorker.js',
  ]),

  // No escape hatches: inline `eslint-disable` / `eslint` comments are ignored
  // and reported, so a rule can only change here (docs/architecture/quality.md).
  {
    linterOptions: {
      noInlineConfig: true,
      reportUnusedDisableDirectives: 'error',
    },
  },

  // Import order of every source file (TypeScript and tooling)
  {
    files: ['**/*.{ts,js,mjs,cjs}'],
    plugins: { 'simple-import-sort': simpleImportSort },
    rules: {
      'simple-import-sort/imports': ['error', { groups: IMPORT_GROUPS }],
      'simple-import-sort/exports': 'error',
    },
  },

  // TypeScript (application, specs, fake backend, e2e)
  {
    files: ['**/*.ts'],
    extends: [
      eslint.configs.recommended,
      tseslint.configs.strictTypeChecked,
      tseslint.configs.stylisticTypeChecked,
      angular.configs.tsRecommended,
      sonarjs.configs.recommended,
    ],
    languageOptions: {
      parserOptions: {
        projectService: true,
        tsconfigRootDir: import.meta.dirname,
      },
    },
    processor: angular.processInlineTemplates,
    rules: {
      // Base quality
      curly: 'error',
      eqeqeq: ['error', 'always', { null: 'ignore' }],
      'no-console': ['error', { allow: ['warn', 'error'] }],
      'no-else-return': ['error', { allowElseIf: false }],
      'no-nested-ternary': 'error',
      'no-param-reassign': 'error',
      'object-shorthand': 'error',
      'prefer-template': 'error',
      // Numbers with a meaning get a name (constant or enum): docs/architecture/overview.md §4
      '@typescript-eslint/no-magic-numbers': [
        'error',
        {
          ignore: [-1, 0, 1],
          enforceConst: true,
          ignoreDefaultValues: true,
          ignoreEnums: true,
          ignoreNumericLiteralTypes: true,
          ignoreReadonlyClassProperties: true,
          ignoreTypeIndexes: true,
        },
      ],

      // Metrics: keep functions small, flat and simple
      complexity: ['error', 10],
      'max-depth': ['error', 3],
      'max-params': ['error', 4],
      'max-nested-callbacks': ['error', 4],
      'max-lines': [
        'error',
        { max: 300, skipBlankLines: true, skipComments: true },
      ],
      'max-lines-per-function': [
        'error',
        { max: 60, skipBlankLines: true, skipComments: true },
      ],
      'sonarjs/cognitive-complexity': ['error', 10],
      // TODOs are allowed but must be tracked in docs/project/TODOS.md (skill track-todos)
      'sonarjs/todo-tag': 'off',
      // Semantic atoms (`type Token = string`) in shared/models are an architecture convention
      'sonarjs/redundant-type-aliases': 'off',

      // TypeScript conventions
      '@typescript-eslint/ban-ts-comment': [
        'error',
        {
          'ts-check': false,
          'ts-expect-error': true,
          'ts-ignore': true,
          'ts-nocheck': true,
        },
      ],
      '@typescript-eslint/consistent-type-definitions': ['error', 'type'],
      '@typescript-eslint/consistent-type-imports': [
        'error',
        { fixStyle: 'inline-type-imports' },
      ],
      '@typescript-eslint/no-import-type-side-effects': 'error',
      '@typescript-eslint/no-unused-vars': [
        'error',
        { argsIgnorePattern: '^_', varsIgnorePattern: '^_' },
      ],
      '@typescript-eslint/no-misused-promises': [
        'error',
        { checksVoidReturn: { inheritedMethods: false } },
      ],
      '@typescript-eslint/no-extraneous-class': [
        'error',
        { allowWithDecorator: true },
      ],
      '@typescript-eslint/restrict-template-expressions': [
        'error',
        { allowNumber: true },
      ],
      '@typescript-eslint/switch-exhaustiveness-check': 'error',
      '@typescript-eslint/explicit-member-accessibility': [
        'error',
        { accessibility: 'explicit', overrides: { constructors: 'no-public' } },
      ],
      // Angular's static `Validators.*` are designed to be passed by reference (false positives)
      '@typescript-eslint/unbound-method': 'off',
      '@typescript-eslint/explicit-module-boundary-types': 'error',
      // Injected dependencies and other fields never reassigned are `readonly`
      '@typescript-eslint/prefer-readonly': 'error',
      '@typescript-eslint/naming-convention': [
        'error',
        {
          selector: ['variable', 'classProperty'],
          types: ['boolean'],
          format: ['PascalCase'],
          prefix: ['is', 'has', 'should', 'can'],
          filter: { regex: '^(_|[A-Z_]+$)', match: false },
        },
        { selector: 'typeLike', format: ['PascalCase'] },
        { selector: 'enumMember', format: ['UPPER_CASE', 'PascalCase'] },
      ],

      // Modern Angular only (no legacy APIs)
      '@angular-eslint/component-selector': [
        'error',
        { type: 'element', prefix: 'app', style: 'kebab-case' },
      ],
      '@angular-eslint/directive-selector': [
        'error',
        { type: 'attribute', prefix: 'app', style: 'camelCase' },
      ],
      '@angular-eslint/prefer-on-push-component-change-detection': 'error',
      '@angular-eslint/prefer-signals': 'error',
      '@angular-eslint/prefer-signal-model': 'error',
      '@angular-eslint/prefer-output-emitter-ref': 'error',
      '@angular-eslint/prefer-output-readonly': 'error',
      '@angular-eslint/no-uncalled-signals': 'error',
      '@angular-eslint/computed-must-return': 'error',
      '@angular-eslint/reactive-context-must-read-signal': 'error',
      '@angular-eslint/no-async-lifecycle-method': 'error',
      '@angular-eslint/no-lifecycle-call': 'error',
      '@angular-eslint/require-lifecycle-on-prototype': 'error',
      '@angular-eslint/no-attribute-decorator': 'error',
      '@angular-eslint/no-duplicates-in-metadata-arrays': 'error',
      '@angular-eslint/consistent-component-styles': 'error',
      '@angular-eslint/sort-lifecycle-methods': 'error',
      '@angular-eslint/use-component-view-encapsulation': 'error',
      '@angular-eslint/use-injectable-provided-in': 'error',
      '@angular-eslint/use-lifecycle-interface': 'error',
      // `inject()` first (the "Injections" section of docs/stack/angular.md §3)
      '@angular-eslint/inject-at-top': 'error',
      '@angular-eslint/no-global-document': 'error',
      // Stable APIs only: experimental and developer-preview APIs may change or disappear
      '@angular-eslint/no-experimental': 'error',
      '@angular-eslint/no-developer-preview': 'error',

      // Architecture: async/await instead of subscribe() (interceptors excepted)
      'no-restricted-syntax': [
        'error',
        {
          selector: "CallExpression[callee.property.name='subscribe']",
          message:
            'Use async/await (firstValueFrom). subscribe() is only allowed in interceptors.',
        },
      ],
    },
  },

  // Layering (also enforced by dependency-cruiser): core/ and shared/ never depend on pages/
  {
    files: ['src/app/core/**/*.ts', 'src/app/shared/**/*.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['@pages/*'],
              message: 'core/ and shared/ must not depend on pages/.',
            },
          ],
        },
      ],
    },
  },
  {
    files: ['src/app/core/interceptors/**/*.ts'],
    rules: { 'no-restricted-syntax': 'off' },
  },
  {
    files: ['src/fake-backend/**/*.ts'],
    rules: {
      'sonarjs/no-hardcoded-passwords': 'off',
      'sonarjs/pseudo-random': 'off',
    },
  },

  // Specs and e2e: same rigor, relaxed only where test ergonomics require it
  {
    files: ['**/*.spec.ts', 'e2e/**/*.ts'],
    rules: {
      'no-restricted-syntax': ['error', FOCUSED_OR_SKIPPED_TESTS],
      '@typescript-eslint/explicit-member-accessibility': 'off',
      '@typescript-eslint/explicit-module-boundary-types': 'off',
      '@typescript-eslint/naming-convention': 'off',
      '@typescript-eslint/no-non-null-assertion': 'off',
      '@typescript-eslint/no-empty-function': 'off',
      // Partial stubs of framework classes (e.g. route snapshots) are a legitimate test technique
      '@typescript-eslint/no-unsafe-class-instance-assignment': 'off',
      // Counts and sizes are the assertion itself (`toHaveBeenCalledTimes(2)`)
      '@typescript-eslint/no-magic-numbers': 'off',
      'max-lines': 'off',
      'max-lines-per-function': 'off',
      'max-nested-callbacks': 'off',
      'sonarjs/no-duplicate-string': 'off',
      'sonarjs/no-hardcoded-passwords': 'off',
      'sonarjs/no-nested-functions': 'off',
    },
  },

  // Test integrity: every test asserts, unconditionally (docs/architecture/testing.md §5)
  {
    files: ['src/**/*.spec.ts'],
    plugins: { vitest },
    rules: {
      ...asErrors(vitest.configs.recommended.rules),
      'vitest/no-conditional-in-test': 'error',
      'vitest/no-conditional-tests': 'error',
      'vitest/no-test-return-statement': 'error',
    },
  },
  {
    ...PLAYWRIGHT_RECOMMENDED,
    files: ['e2e/**/*.ts'],
    rules: {
      ...asErrors(PLAYWRIGHT_RECOMMENDED.rules),
      'playwright/expect-expect': [
        'error',
        { assertFunctionNames: ['checkAccessibility'] },
      ],
      // Closed tag vocabulary: @integrated = also runs against a real environment (E2E_BASE_URL)
      'playwright/valid-test-tags': ['error', { allowedTags: ['@integrated'] }],
    },
  },
  // Specs use the extended `test` of e2e/fixtures (accessibility, API mock, Page Objects)
  {
    files: ['e2e/specs/**/*.spec.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          paths: [
            {
              name: '@playwright/test',
              importNames: ['test', 'expect'],
              message:
                'Import `test` and `expect` from e2e/fixtures (accessibility check, API mock and Page Objects).',
            },
          ],
        },
      ],
    },
  },
  // Page Objects expose locators and actions; the assertions live in the specs
  {
    files: ['e2e/pages/**/*.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          paths: [
            {
              name: '@playwright/test',
              importNames: ['test', 'expect'],
              message:
                'Page Objects do not assert nor define tests: assert in the spec.',
            },
          ],
        },
      ],
    },
  },

  // Angular templates (external and inline)
  {
    files: ['**/*.html'],
    extends: [
      angular.configs.templateRecommended,
      angular.configs.templateAccessibility,
    ],
    rules: {
      '@angular-eslint/template/button-has-type': 'error',
      '@angular-eslint/template/prefer-control-flow': 'error',
      '@angular-eslint/template/prefer-at-else': 'error',
      '@angular-eslint/template/prefer-at-empty': 'error',
      '@angular-eslint/template/prefer-contextual-for-variables': 'error',
      '@angular-eslint/template/require-switch-default': 'error',
      '@angular-eslint/template/no-empty-control-flow': 'error',
      '@angular-eslint/template/prefer-self-closing-tags': 'error',
      '@angular-eslint/template/prefer-ngsrc': 'error',
      '@angular-eslint/template/prefer-built-in-pipes': 'error',
      '@angular-eslint/template/prefer-class-binding': 'error',
      '@angular-eslint/template/prefer-style-binding': 'error',
      '@angular-eslint/template/prefer-static-string-properties': 'error',
      '@angular-eslint/template/prefer-template-literal': 'error',
      '@angular-eslint/template/no-inline-styles': 'error',
      '@angular-eslint/template/no-any': 'error',
      '@angular-eslint/template/no-non-null-assertion': 'error',
      '@angular-eslint/template/no-nested-tags': 'error',
      '@angular-eslint/template/no-duplicate-attributes': 'error',
      '@angular-eslint/template/no-interpolation-in-attributes': 'error',
      '@angular-eslint/template/no-positive-tabindex': 'error',
      '@angular-eslint/template/conditional-complexity': [
        'error',
        { maxComplexity: 4 },
      ],
      '@angular-eslint/template/cyclomatic-complexity': [
        'error',
        { maxComplexity: 10 },
      ],
      '@angular-eslint/template/eqeqeq': 'error',
    },
  },

  // Plain JS tooling files (configs, scripts)
  {
    files: ['**/*.{js,mjs,cjs}'],
    extends: [eslint.configs.recommended],
    languageOptions: { globals: NODE_GLOBALS },
  },
  {
    files: ['**/*.cjs'],
    languageOptions: {
      sourceType: 'commonjs',
      globals: { ...NODE_GLOBALS, module: 'writable', require: 'readonly' },
    },
  },

  prettier,
]);
