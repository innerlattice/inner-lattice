#!/usr/bin/env node
/**
 * Pre-push gate: every post changed by a push must raise its `version` and
 * set `updated` to the time of the revision.
 *
 * Versions follow the growth stages in src/lib/growth.ts:
 *   0.0.x  sprout     raise the patch for each revision
 *   0.x.y  sapling    raise the minor as the piece takes shape, the patch for small fixes
 *   x.y.z  evergreen  semantic versioning: major for a rewrite of the argument,
 *                     minor for new material, patch for small fixes
 *
 * The check compares each post with the version already on the remote, so a
 * push with several commits to one post needs only one bump.
 *
 * Run by .githooks/pre-push, which git feeds one line per pushed ref on stdin:
 *   <local ref> <local sha> <remote ref> <remote sha>
 */
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const POSTS = 'src/content/posts/';
const ZERO = /^0+$/;
const VERSION = /^\d+(\.\d+){0,2}$/;

function field(source, name) {
  const frontmatter = source.match(/^---\r?\n([\s\S]*?)\r?\n---/)?.[1] ?? '';
  const value = frontmatter
    .match(new RegExp(`^${name}:[ \\t]*(.*)$`, 'm'))?.[1]
    .trim()
    .replace(/^(["'])(.*)\1$/, '$2');
  return value || undefined;
}

/** Parses "1.2.3", counting missing parts as zero, as growth.ts does. */
export function parseVersion(version) {
  if (!VERSION.test(version)) return undefined;
  const [major = 0, minor = 0, patch = 0] = version.split('.').map(Number);
  return [major, minor, patch];
}

/** Negative when a is lower than b, zero when equal, positive when higher. */
export function compareVersions(a, b) {
  const [x, y] = [parseVersion(a), parseVersion(b)];
  for (let i = 0; i < 3; i++) if (x[i] !== y[i]) return x[i] - y[i];
  return 0;
}

/**
 * Returns the problems with one post's change, or an empty list.
 * `before` is the post's source on the remote, undefined for a new post.
 */
export function checkPost(path, before, after) {
  const problems = [];
  const version = field(after, 'version');

  if (!version) return [`${path}: add a \`version\`, such as "0.0.1" for a sprout`];
  if (!parseVersion(version)) {
    return [`${path}: \`version\` must be major.minor.patch, such as "0.2.0" (found "${version}")`];
  }
  if (before === undefined) return problems;

  const previous = field(before, 'version');
  if (previous && parseVersion(previous) && compareVersions(version, previous) <= 0) {
    problems.push(
      `${path}: raise \`version\` above ${previous} (the patch for a small revision, the minor as the piece takes shape, the major once it's established)`
    );
  }

  const updated = field(after, 'updated');
  const previousUpdated = field(before, 'updated') ?? field(before, 'date');
  if (!updated || (previousUpdated && Date.parse(updated) <= Date.parse(previousUpdated))) {
    problems.push(`${path}: set \`updated\` to the time of this revision`);
  }
  return problems;
}

function git(...args) {
  return execFileSync('git', args, { encoding: 'utf8' });
}

function show(sha, path) {
  try {
    return git('show', `${sha}:${path}`);
  } catch {
    return undefined;
  }
}

/** The commit the remote already has for this push, or undefined to skip it. */
function baseFor(localSha, remoteSha) {
  if (!ZERO.test(remoteSha)) {
    try {
      git('cat-file', '-e', `${remoteSha}^{commit}`);
      return remoteSha;
    } catch {
      // The remote has commits this clone hasn't fetched; compare with what we know.
    }
  }
  try {
    return git('merge-base', localSha, 'origin/main').trim();
  } catch {
    return undefined;
  }
}

/** Checks every post a push changes; returns the problems found. */
export function checkPush(lines) {
  const problems = [];
  for (const line of lines) {
    const [, localSha, , remoteSha] = line.trim().split(/\s+/);
    if (!localSha || ZERO.test(localSha)) continue; // a deleted ref

    const base = baseFor(localSha, remoteSha);
    if (!base) continue;

    const diff = git('diff', '--name-status', '-M', base, localSha, '--', POSTS).trim();
    for (const entry of diff ? diff.split('\n') : []) {
      const [status, from, to = from] = entry.split('\t');
      if (status === 'D' || !to.endsWith('.md')) continue;
      const before = status === 'A' ? undefined : show(base, from);
      problems.push(...checkPost(to, before, show(localSha, to)));
    }
  }
  return [...new Set(problems)];
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const problems = checkPush(readFileSync(0, 'utf8').split('\n').filter(Boolean));
  if (problems.length) {
    console.error('Push blocked: changed posts need a new version (see README, "Versions and growth stages").\n');
    for (const problem of problems) console.error(`  ${problem}`);
    console.error('\nTo push anyway, run git push --no-verify.');
    process.exit(1);
  }
}
