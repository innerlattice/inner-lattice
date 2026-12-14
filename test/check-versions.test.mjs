import assert from 'node:assert/strict';
import test from 'node:test';
import { checkPost, compareVersions } from '../scripts/check-versions.mjs';

const post = (version, updated) =>
  `---\ntitle: "A post"\ndate: 2026-12-01T10:00:00-05:00\n${
    updated ? `updated: ${updated}\n` : ''
  }${version ? `version: "${version}"\n` : ''}---\n\nBody.\n`;

test('versions compare by major, then minor, then patch, with missing parts as zero', () => {
  assert.ok(compareVersions('0.0.2', '0.0.1') > 0);
  assert.ok(compareVersions('0.1.0', '0.0.9') > 0);
  assert.ok(compareVersions('1.0.0', '0.12.4') > 0);
  assert.equal(compareVersions('1.0', '1.0.0'), 0);
});

test('a revised post passes once its version is raised and its updated time set', () => {
  assert.deepEqual(checkPost('p.md', post('0.1.0'), post('0.1.1', '2026-12-14T08:00:00-05:00')), []);
  assert.deepEqual(checkPost('p.md', post('0.0.4'), post('0.1.0', '2026-12-14T08:00:00-05:00')), []);
});

test('a revised post without a raised version is blocked', () => {
  const [problem] = checkPost('p.md', post('0.2.0'), post('0.2.0', '2026-12-14T08:00:00-05:00'));
  assert.match(problem, /raise `version` above 0\.2\.0/);
  assert.match(checkPost('p.md', post('1.0.0'), post('0.9.0', '2026-12-14T08:00:00-05:00'))[0], /raise/);
});

test('a revised post without a newer updated time is blocked', () => {
  assert.match(checkPost('p.md', post('0.2.0'), post('0.2.1'))[0], /set `updated`/);
  const before = post('0.2.0', '2026-12-14T08:00:00-05:00');
  assert.match(checkPost('p.md', before, post('0.2.1', '2026-12-14T08:00:00-05:00'))[0], /set `updated`/);
});

test('a new post needs a well-formed version', () => {
  assert.deepEqual(checkPost('p.md', undefined, post('0.0.1')), []);
  assert.match(checkPost('p.md', undefined, post())[0], /add a `version`/);
  assert.match(checkPost('p.md', undefined, post('v1'))[0], /major\.minor\.patch/);
});
