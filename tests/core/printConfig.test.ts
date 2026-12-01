import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_PRINT_CONFIGURATION,
  classifyPages,
  collectPages,
  countPagesInRanges,
  describePrintConfiguration,
  isColorPage,
  parseRange,
  validateRanges,
} from '../../src/core/printConfig';

test('parseRange accepts well-formed ranges and rejects malformed ones', () => {
  assert.deepEqual(parseRange('2', '5'), {from: 2, to: 5});
  assert.deepEqual(parseRange(1, 1), {from: 1, to: 1});
  assert.deepEqual(parseRange(' 3 ', '10'), {from: 3, to: 10});
  assert.equal(parseRange('', '5'), null);
  assert.equal(parseRange('abc', '5'), null);
  assert.equal(parseRange('5', '2'), null, 'from must be <= to');
  assert.equal(parseRange('0', '5'), null, 'pages start at 1');
  assert.equal(parseRange('2.5', '5'), null, 'integer pages only');
});

test('validateRanges flags invalid, out-of-bounds and overlapping ranges', () => {
  const issues = validateRanges(
    [
      {from: 2, to: 5},
      {from: 4, to: 8},
      {from: 1, to: 99},
    ],
    10,
  );
  // Every overlapping pair is flagged: (2–5 × 4–8), (2–5 × 1–99), (4–8 × 1–99).
  assert.equal(issues.filter(issue => issue.type === 'overlap').length, 3);
  assert.equal(issues.filter(issue => issue.type === 'out-of-bounds').length, 1);
  const invalid = validateRanges([{from: 5, to: 2}], null);
  assert.equal(invalid[0]?.type, 'invalid');
  const clean = validateRanges([{from: 1, to: 3}, {from: 5, to: 7}], 10);
  assert.deepEqual(clean, []);
});

test('validateRanges skips bounds check when page count is unknown', () => {
  const issues = validateRanges([{from: 1, to: 999}], null);
  assert.deepEqual(issues, []);
});

test('collectPages and countPagesInRanges union overlapping ranges', () => {
  const ranges = [
    {from: 1, to: 5},
    {from: 4, to: 8},
    {from: 10, to: 10},
  ];
  assert.equal(countPagesInRanges(ranges), 9);
  assert.deepEqual([...collectPages(ranges)].sort((a, b) => a - b), [1, 2, 3, 4, 5, 6, 7, 8, 10]);
});

test('classifyPages: pure B&W and pure color modes', () => {
  const bw = classifyPages({...DEFAULT_PRINT_CONFIGURATION, colorMode: 'bw'}, 12);
  assert.deepEqual(bw, {totalPages: 12, bwPages: 12, colorPages: 0});
  const color = classifyPages({...DEFAULT_PRINT_CONFIGURATION, colorMode: 'color'}, 12);
  assert.deepEqual(color, {totalPages: 12, bwPages: 0, colorPages: 12});
});

test('classifyPages: mixed mode classifies listed color pages, rest B&W', () => {
  const config = {
    ...DEFAULT_PRINT_CONFIGURATION,
    colorMode: 'mixed' as const,
    colorRanges: [
      {from: 1, to: 2},
      {from: 5, to: 6},
    ],
  };
  const result = classifyPages(config, 10);
  assert.equal(result.colorPages, 4);
  assert.equal(result.bwPages, 6);
  assert.equal(result.totalPages, 10);
  assert.equal(isColorPage(config, 1), true);
  assert.equal(isColorPage(config, 3), false);
  assert.equal(isColorPage(config, 5), true);
});

test('classifyPages: overall page range limits printed pages', () => {
  const config = {
    ...DEFAULT_PRINT_CONFIGURATION,
    pageRange: {from: 3, to: 8},
  };
  const result = classifyPages(config, 12);
  assert.deepEqual(result, {totalPages: 6, bwPages: 6, colorPages: 0});
});

test('classifyPages: copies multiply every count', () => {
  const config = {
    ...DEFAULT_PRINT_CONFIGURATION,
    colorMode: 'mixed' as const,
    colorRanges: [{from: 1, to: 4}],
    copies: 3,
  };
  const result = classifyPages(config, 10);
  assert.deepEqual(result, {totalPages: 30, bwPages: 18, colorPages: 12});
});

test('describePrintConfiguration renders a readable summary', () => {
  assert.equal(describePrintConfiguration(DEFAULT_PRINT_CONFIGURATION), '1× A4 B&W single-sided');
  const described = describePrintConfiguration({
    ...DEFAULT_PRINT_CONFIGURATION,
    copies: 2,
    paperSize: 'a3',
    colorMode: 'color',
    sides: 'double',
    pageRange: {from: 1, to: 4},
  });
  assert.equal(described, '2× A3 color double-sided, pages 1–4');
});
