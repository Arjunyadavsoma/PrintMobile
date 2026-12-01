/**
 * Print configuration logic — pure and unit tested.
 *
 * Rules (product decisions, documented):
 *  - Page ranges are 1-based and inclusive (pages 2–5 = 2,3,4,5).
 *  - `mixed` color mode: pages listed in color ranges print in color, pages
 *    listed in B&W ranges print B&W, unlisted pages default to B&W.
 *  - The overall `pageRange` (when set) limits which pages print at all.
 *  - Copies multiply the page counts (the server stays authoritative for
 *    money; these counts drive display and validation only).
 */

import {PaperSize, PrintColorMode, PrintSides} from './types';

export interface PageRange {
  from: number;
  to: number;
}

export interface PrintConfiguration {
  colorMode: PrintColorMode;
  colorRanges: PageRange[];
  bwRanges: PageRange[];
  paperSize: PaperSize;
  sides: PrintSides;
  copies: number;
  orientation: 'portrait' | 'landscape';
  /** Optional overall page range limiting which pages print. */
  pageRange: PageRange | null;
  instructions: string;
}

export const DEFAULT_PRINT_CONFIGURATION: PrintConfiguration = {
  colorMode: 'bw',
  colorRanges: [],
  bwRanges: [],
  paperSize: 'a4',
  sides: 'single',
  copies: 1,
  orientation: 'portrait',
  pageRange: null,
  instructions: '',
};

export type RangeIssueType = 'invalid' | 'out-of-bounds' | 'overlap';

export interface RangeIssue {
  type: RangeIssueType;
  message: string;
  rangeIndex: number;
}

/** Build a normalized range from raw inputs; null when malformed. */
export function parseRange(from: string | number, to: string | number): PageRange | null {
  const fromNum = typeof from === 'number' ? from : Number(from.trim());
  const toNum = typeof to === 'number' ? to : Number(to.trim());
  if (!Number.isInteger(fromNum) || !Number.isInteger(toNum)) {
    return null;
  }
  if (fromNum < 1 || toNum < 1 || toNum < fromNum) {
    return null;
  }
  return {from: fromNum, to: toNum};
}

/**
 * Validate a set of ranges against a known page count.
 * `from > to`, zero or negative values, non-integers → `invalid`.
 * Values beyond pageCount → `out-of-bounds`.
 * Overlapping ranges (within the same set) → `overlap`.
 */
export function validateRanges(ranges: PageRange[], pageCount: number | null): RangeIssue[] {
  const issues: RangeIssue[] = [];
  ranges.forEach((range, index) => {
    if (range.from < 1 || range.to < range.from) {
      issues.push({type: 'invalid', rangeIndex: index, message: 'Range must be page-from ≤ page-to, starting at 1.'});
      return;
    }
    if (pageCount !== null && range.to > pageCount) {
      issues.push({
        type: 'out-of-bounds',
        rangeIndex: index,
        message: `This document has ${pageCount} pages; range ends at ${range.to}.`,
      });
    }
  });
  // Overlap detection (same set only).
  for (let i = 0; i < ranges.length; i += 1) {
    for (let j = i + 1; j < ranges.length; j += 1) {
      const a = ranges[i];
      const b = ranges[j];
      if (a && b && a.from <= b.to && b.from <= a.to) {
        issues.push({
          type: 'overlap',
          rangeIndex: j,
          message: `Ranges ${i + 1} and ${j + 1} overlap.`,
        });
      }
    }
  }
  return issues;
}

/** Pages covered by a set of ranges (set union). */
export function collectPages(ranges: PageRange[]): Set<number> {
  const pages = new Set<number>();
  for (const range of ranges) {
    for (let page = range.from; page <= range.to; page += 1) {
      pages.add(page);
    }
  }
  return pages;
}

/** Number of distinct pages in the union of the ranges. */
export function countPagesInRanges(ranges: PageRange[]): number {
  return collectPages(ranges).size;
}

export interface PageClassification {
  totalPages: number;
  bwPages: number;
  colorPages: number;
}

/**
 * Classify which printed pages are color vs B&W under the given
 * configuration. In `mixed` mode unlisted pages default to B&W.
 */
export function classifyPages(configuration: PrintConfiguration, pageCount: number): PageClassification {
  const selected = configuration.pageRange ? collectPages([configuration.pageRange]) : null;
  const inRange = (page: number): boolean => selected === null || selected.has(page);
  const colorSet = configuration.colorMode === 'color' ? null : collectPages(configuration.colorRanges);
  let bwPages = 0;
  let colorPages = 0;
  for (let page = 1; page <= pageCount; page += 1) {
    if (!inRange(page)) {
      continue;
    }
    if (configuration.colorMode === 'color' || (colorSet !== null && colorSet.has(page))) {
      colorPages += 1;
    } else {
      // 'bw' mode, or mixed with the page not listed as color → B&W.
      bwPages += 1;
    }
  }
  const copies = Math.max(1, configuration.copies);
  return {totalPages: (bwPages + colorPages) * copies, bwPages: bwPages * copies, colorPages: colorPages * copies};
}

/** The page classification for display (per page, before copies). */
export function isColorPage(configuration: PrintConfiguration, page: number): boolean {
  if (configuration.colorMode === 'color') {
    return true;
  }
  if (configuration.colorMode === 'bw') {
    return false;
  }
  return collectPages(configuration.colorRanges).has(page);
}

/** Human-readable summary of a configuration (one line). */
export function describePrintConfiguration(configuration: PrintConfiguration): string {
  const sides = configuration.sides === 'double' ? 'double-sided' : 'single-sided';
  const mode = configuration.colorMode === 'mixed' ? 'mixed color' : configuration.colorMode === 'color' ? 'color' : 'B&W';
  const range = configuration.pageRange ? `, pages ${configuration.pageRange.from}–${configuration.pageRange.to}` : '';
  return `${configuration.copies}× ${configuration.paperSize.toUpperCase()} ${mode} ${sides}${range}`;
}
