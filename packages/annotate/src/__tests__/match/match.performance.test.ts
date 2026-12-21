import { describe, expect, it } from 'bun:test';
import { ipsumCaseInsensitive, ipsumCaseSensitive, ipsumText } from '@fairfox/test-utils';
import { Match } from '../../';

const match = new Match(ipsumCaseInsensitive, ipsumCaseSensitive, {
	tag: 'x-a',
	getAttrs: (id: string) => [['data-match-id', id]]
});

const warmUpRuns = 10;
const timedRuns = 51;
const budgetMs = 3;

function timeExtractMatchIds(): number {
	const start = performance.now();
	match.extractMatchIds(ipsumText);
	return performance.now() - start;
}

function medianMs(runs: number): number {
	const times: number[] = [];
	for (let i = 0; i < runs; i++) times.push(timeExtractMatchIds());
	times.sort((a, b) => a - b);
	return times[Math.floor(runs / 2)];
}

describe('extractMatchIds on the ipsum fixture', () => {
	it(`takes less than ${budgetMs} ms at the median of ${timedRuns} runs after warm-up`, () => {
		for (let i = 0; i < warmUpRuns; i++) match.extractMatchIds(ipsumText);
		expect(medianMs(timedRuns)).toBeLessThan(budgetMs);
	});
});
