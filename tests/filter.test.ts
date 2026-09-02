import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildFilter,
  chunkRange,
  normalizeTopic,
  parseBlockRange,
  parseTopicSpec,
  topicsFromSpecs,
  toHexQuantity,
} from '../src/filter.ts';
import { run } from '../src/cli.ts';

test('parse decimal and hex block ranges', () => {
  assert.deepEqual(parseBlockRange('18000000-18001000'), { from: 18000000, to: 18001000 });
  assert.deepEqual(parseBlockRange('0x10-0x12'), { from: 16, to: 18 });
  assert.equal(toHexQuantity(16), '0x10');
});

test('reject inverted ranges', () => {
  assert.throws(() => parseBlockRange('10-9'), /range start exceeds end/);
  assert.throws(() => parseBlockRange('10'), /invalid block range/);
});

test('normalize short topics to 32 bytes', () => {
  assert.equal(normalizeTopic('0xDD'), `0x${'0'.repeat(62)}dd`);
  assert.throws(() => normalizeTopic('dd'), /invalid topic/);
});

test('build topic slots with wildcards', () => {
  assert.deepEqual(parseTopicSpec('1:*', 0), { position: 1, value: null });
  assert.deepEqual(topicsFromSpecs(['0xaa', '1:*']), [
    `0x${'0'.repeat(62)}aa`,
    null,
  ]);
  assert.throws(() => topicsFromSpecs(['0:0xaa', '0:0xbb']), /already set/);
});

test('build filter JSON', () => {
  const filter = buildFilter(
    { from: 16, to: 18 },
    topicsFromSpecs(['0xdd']),
    '0x00000000000000000000000000000000000000aa',
  );
  assert.deepEqual(filter, {
    fromBlock: '0x10',
    toBlock: '0x12',
    address: '0x00000000000000000000000000000000000000aa',
    topics: [`0x${'0'.repeat(62)}dd`],
  });
});

test('split ranges into chunks', () => {
  assert.deepEqual(chunkRange({ from: 10, to: 17 }, 4), [
    { from: 10, to: 13 },
    { from: 14, to: 17 },
  ]);
  assert.throws(() => chunkRange({ from: 1, to: 2 }, 0), /invalid chunk size/);
});

test('cli emits a single filter', () => {
  let out = '';
  let err = '';
  const code = run(['16-18', '--topic', '0xdd'], {
    stdout: (text) => { out += text; },
    stderr: (text) => { err += text; },
  });
  assert.equal(code, 0);
  assert.equal(err, '');
  const filter = JSON.parse(out);
  assert.equal(filter.fromBlock, '0x10');
  assert.equal(filter.toBlock, '0x12');
  assert.equal(filter.topics[0], `0x${'0'.repeat(62)}dd`);
});

test('cli reports bad input', () => {
  let err = '';
  const code = run(['10-9'], {
    stdout: () => {},
    stderr: (text) => { err += text; },
  });
  assert.equal(code, 2);
  assert.match(err, /range start exceeds end/);
});
