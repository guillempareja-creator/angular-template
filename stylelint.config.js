/**
 * Style gate (`npm run lint:styles`). Besides the standard SCSS rules it
 * enforces the design tokens: raw colors and px values only live in the token
 * file, and spacing, typography, layers, shadows and radii only take
 * variables (docs/architecture/styles.md §5).
 */

// A Sass variable (a token or a mixin parameter), optionally negated
const VARIABLE = /^-?\$[\w-]+$/;
// One to four spacing values: variables (optionally `* n`), `0` or `auto`
const SPACING =
  /^(?:(?:-?\$[\w-]+(?:\s*\*\s*\d+(?:\.\d+)?)?|0|auto)(?:\s+|$)){1,4}$/;
const RADIUS = /^(?:(?:\$[\w-]+|0|50%)(?:\s+|$)){1,4}$/;
const COLOR_FUNCTIONS = [
  'rgb',
  'rgba',
  'hsl',
  'hsla',
  'hwb',
  'lab',
  'lch',
  'oklab',
  'oklch',
  'color',
];

/** @type {import('stylelint').Config} */
export default {
  extends: ['stylelint-config-standard-scss', 'stylelint-prettier/recommended'],
  // No escape hatches: `stylelint-disable` comments are ignored (docs/architecture/quality.md)
  ignoreDisables: true,
  rules: {
    'prettier/prettier': true,
    'rule-empty-line-before': [
      'always',
      { except: ['first-nested'], ignore: ['after-comment'] },
    ],
    'length-zero-no-unit': true,
    'no-empty-source': null,
    'declaration-no-important': true,
    'max-nesting-depth': 3,
    'selector-max-id': 0,
    'selector-max-compound-selectors': 4,

    // Design tokens: no raw values outside src/styles/base/_variables.scss
    'color-named': 'never',
    'color-no-hex': true,
    'function-disallowed-list': COLOR_FUNCTIONS,
    'unit-disallowed-list': ['px'],
    'declaration-property-value-allowed-list': {
      '/^(margin|padding)(-(top|right|bottom|left|inline|block)(-(start|end))?)?$/':
        [SPACING, 'inherit'],
      '/^(row-|column-)?gap$/': [SPACING, 'inherit'],
      'z-index': [VARIABLE, 'auto', '0', '1', '-1'],
      'font-family': [VARIABLE, 'inherit'],
      'font-size': [
        VARIABLE,
        'inherit',
        'smaller',
        'larger',
        /^\d+(\.\d+)?(%|em)$/,
      ],
      'font-weight': [VARIABLE, 'inherit', 'normal', 'bolder', 'lighter'],
      'line-height': [VARIABLE, 'inherit', 'normal', '0', '1'],
      'box-shadow': [VARIABLE, 'none'],
      '/^border(-(top|bottom)-(left|right)|-(start|end)-(start|end))?-radius$/':
        [RADIUS, 'inherit'],
    },
  },
  overrides: [
    {
      // The only place where the raw values of the design are written
      files: ['src/styles/base/_variables.scss'],
      rules: {
        'color-no-hex': null,
        'function-disallowed-list': null,
        'unit-disallowed-list': null,
      },
    },
    {
      // rem() converts px values
      files: ['src/styles/utils/_functions.scss'],
      rules: { 'unit-disallowed-list': null },
    },
  ],
};
