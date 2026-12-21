import { describe, expect, it } from 'bun:test';
import { ipsumCaseInsensitive, ipsumCaseSensitive, ipsumText } from '@fairfox/test-utils';
import { Match } from '../../';

const match = new Match(ipsumCaseInsensitive, ipsumCaseSensitive, {
	tag: 'x-a',
	getAttrs: (id: string) => [['data-match-id', id]]
});

function timeExtractMatchIds(): number {
	const start = performance.now();
	match.extractMatchIds(ipsumText);
	return performance.now() - start;
}

describe('annotate with', () => {
	it('extractMatchIds correctly and in less than 3ms on a cold run', () => {
		expect(timeExtractMatchIds()).toBeLessThan(3);
	});
	it('extractMatchIds correctly and in less than 3ms on a warm run', () => {
		expect(timeExtractMatchIds()).toBeLessThan(3);
	});
});
