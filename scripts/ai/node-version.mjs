/**
 * Minimal check of a Node version against the `engines.node` range of
 * package.json (`^22.22.3 || ^24.15.0 || >=26.0.0`): comparators `^`, `~`,
 * `>=` and exact versions joined by `||`. Unknown syntax never fails.
 */

const COMPARATOR = /^(\^|~|>=)?\s*v?(\d+)\.(\d+)\.(\d+)$/;

function compareVersions(left, right) {
  for (let index = 0; index < left.length; index += 1) {
    if (left[index] !== right[index]) {
      return left[index] - right[index];
    }
  }
  return 0;
}

function satisfiesComparator(version, comparator) {
  const match = COMPARATOR.exec(comparator.trim());
  if (!match) {
    return true;
  }

  const [, operator = '', ...parts] = match;
  const minimum = parts.map(Number);
  const difference = compareVersions(version, minimum);
  if (operator === '') {
    return difference === 0;
  }
  if (difference < 0) {
    return false;
  }
  if (operator === '^') {
    return version[0] === minimum[0];
  }
  if (operator === '~') {
    return version[0] === minimum[0] && version[1] === minimum[1];
  }
  return true;
}

/** Whether `version` (`24.13.0`) satisfies `range`. */
export function satisfiesRange(version, range) {
  const parsed = version.replace(/^v/, '').split('.').map(Number);
  return range
    .split('||')
    .some((comparator) => satisfiesComparator(parsed, comparator));
}
