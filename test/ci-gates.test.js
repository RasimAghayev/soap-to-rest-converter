'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');
const read = (rel) => fs.readFileSync(path.join(root, rel), 'utf8');

const CI_FILES = ['.github/workflows/ci.yml', '.gitlab-ci.yml'];

const SWALLOWS = [
  { name: '|| true', pattern: /\|\|\s*true\b/ },
  { name: '|| echo', pattern: /\|\|\s*echo\b/ },
  { name: 'continue-on-error: true', pattern: /continue-on-error:\s*true\b/ },
  { name: 'allow_failure: true', pattern: /allow_failure:\s*true\b/ },
];

for (const file of CI_FILES) {
  test(`${file} does not swallow failures`, () => {
    const lines = read(file).split('\n');
    for (const { name, pattern } of SWALLOWS) {
      const hits = lines
        .map((line, i) => ({ line, n: i + 1 }))
        .filter(({ line }) => pattern.test(line));
      assert.deepEqual(hits, [], `${file} uses "${name}"`);
    }
  });
}

test('.gitlab-ci.yml is multi-line YAML', () => {
  const lines = read('.gitlab-ci.yml').split('\n').filter((l) => l.trim() !== '');
  assert.ok(lines.length > 5, `expected a multi-line file, got ${lines.length} line(s)`);
});

test('package.json test script runs real tests', () => {
  const pkg = JSON.parse(read('package.json').replace(/^\uFEFF/, ''));
  const script = pkg.scripts && pkg.scripts.test;
  assert.equal(typeof script, 'string');
  assert.doesNotMatch(script, /no test specified/);
  assert.doesNotMatch(script, /exit 0/);
});

test('CI runs on every protected branch', () => {
  const ci = read('.github/workflows/ci.yml');
  for (const branch of ['main', 'preview', 'test']) {
    assert.match(ci, new RegExp(`branches:\\s*\\[[^\\]]*\\b${branch}\\b`), `ci.yml must trigger on ${branch}`);
  }
});
