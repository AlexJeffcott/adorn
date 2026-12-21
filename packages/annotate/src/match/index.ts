import {
	getMapAsString,
	dedupList,
	diffLists,
	getSkipChars,
	isWordCharAt,
	isWordCharBefore
} from './utils';

type Trie = Map<string, Trie | string>;
type KwListMap = Map<string, string[]>;
type Opts = {
	tag: string;
	element?: CustomElementConstructor;
	elementMethods?: Array<[string, (args: any) => void]>;
	getAttrs?: (id: string) => Array<[string, string]>;
	shouldSkipChars?: boolean;
};

export class Match {
	private readonly _kw: '_kw_';
	private skipChars: Set<string>;
	private readonly trieCI: Trie;
	private readonly trieCS: Trie;
	readonly opts: Opts;

	constructor(insensitive: KwListMap | null, sensitive: KwListMap | null, opts: Opts) {
		this._kw = '_kw_';
		this.skipChars = getSkipChars();
		this.trieCI = new Map();
		this.trieCS = new Map();
		this.areKwListMapsValid(insensitive, sensitive);
		this.addKws(insensitive, false);
		this.addKws(sensitive, true);
		this.opts = {
			// @ts-ignore
			tag: 'span',
			// @ts-ignore
			getAttrs: (id) => [['data-match-id', id]],
			shouldSkipChars: true,
			...opts
		};

		if (
			typeof window !== 'undefined' &&
			window.customElements &&
			opts.element !== undefined &&
			!window.customElements.get(opts.tag)
		) {
			if (Array.isArray(opts.elementMethods) && opts.elementMethods.length) {
				const { element } = opts;
				// eslint-disable-next-line @typescript-eslint/no-unsafe-member-access
				opts.elementMethods.forEach(([methodName, fn]) => (element.prototype[methodName] = fn));
			}
			window.customElements.define(opts.tag, opts.element);
		}
	}

	getDetails() {
		return {
			trieAsString: `CI ===> ${getMapAsString(this.trieCI)} || CS ===> ${getMapAsString(
				this.trieCS
			)}`
		};
	}

	/**
	 * @param id is the associated id
	 * @param keyword is the target text to match against
	 * @param caseSensitive is whether to ONLY map the chars with their given case
	 */
	addKw(id: string, keyword: string, caseSensitive: boolean) {
		let currentTrie = caseSensitive ? this.trieCS : this.trieCI;

		keyword.split('').forEach((char) => {
			if (caseSensitive) {
				if (!currentTrie.get(char)) currentTrie.set(char, new Map());
				currentTrie = currentTrie.get(char) as Trie; // trust that the value to the key char is always a Trie
			} else {
				const lowercaseChar = char.toLowerCase();
				const uppercaseChar = char.toUpperCase();
				let lowercaseTrie = currentTrie.get(lowercaseChar) as Trie | undefined;
				if (!lowercaseTrie) {
					lowercaseTrie = new Map();
					currentTrie.set(lowercaseChar, lowercaseTrie);
				}
				if (!currentTrie.get(uppercaseChar)) currentTrie.set(uppercaseChar, lowercaseTrie);
				currentTrie = lowercaseTrie;
			}
		});
		currentTrie.set(this._kw, id);
	}

	areKwListMapsValid = (insensitive: KwListMap | null, sensitive: KwListMap | null) => {
		if (insensitive === null && sensitive === null)
			throw new Error('please provide a case-sensitive and/or case-insensitive kw map');

		const cs: string[] = [];
		if (sensitive !== null) sensitive.forEach((strList) => strList.forEach((s) => cs.push(s)));
		// check for duplicates in cs as there should be none
		// duplicates in lowerCaseCs CAN exist (checking for ['AbcD', 'abCD'] but not ['abcd'])
		const dedupedCS = dedupList(cs);
		if (dedupedCS.length !== cs.length) {
			throw new Error(
				`case-sensitive map contains duplicates => ${JSON.stringify(diffLists(dedupedCS, cs))}`
			);
		}

		const lowercaseCi: string[] = [];
		if (insensitive !== null)
			insensitive.forEach((strList) => strList.forEach((s) => lowercaseCi.push(s.toLowerCase())));
		// check for duplicates in lowercaseCi as there should be none
		const dedupedLowercaseCi = dedupList(lowercaseCi);
		if (dedupedLowercaseCi.length !== lowercaseCi.length) {
			throw new Error(
				`lower-cased case-insensitive map contains duplicates => ${JSON.stringify(
					diffLists(dedupedLowercaseCi, lowercaseCi)
				)}`
			);
		}

		const lowercaseCs = cs.map((s) => s.toLowerCase());
		const mergedLists = [...dedupList(lowercaseCs), ...lowercaseCi];
		// check for duplicates in merged lowercaseCi and dedupedLowercaseCs as there should be none
		const dedupedMergedLists = dedupList(mergedLists);
		if (dedupedMergedLists.length !== mergedLists.length) {
			throw new Error(
				`merged lower-cased case-insensitive list and deduped lower-cased case-sensitive map contains duplicates => ${JSON.stringify(
					diffLists(dedupedMergedLists, mergedLists)
				)}`
			);
		}
		return true;
	};

	addKws(KwListMap: KwListMap | null, caseSensitive: boolean) {
		if (KwListMap === null) return;
		KwListMap.forEach((kws, id) => {
			kws.forEach((kw) => this.addKw(id, kw, caseSensitive));
		});
	}

	getMatchIndexes(sentence: string) {
		const matches: Array<[string, number, number]> = [];
		this.collectMatches(sentence, this.trieCI, matches);
		this.collectMatches(sentence, this.trieCS, matches);
		return matches.sort((a, b) => a[1] - b[1]);
	}

	private collectMatches(sentence: string, root: Trie, matches: Array<[string, number, number]>) {
		let start = 0;
		while (start < sentence.length) {
			const found =
				root.has(sentence[start]) && !isWordCharBefore(sentence, start)
					? this.longestMatchAt(sentence, start, root)
					: undefined;
			if (found) {
				matches.push(found);
				start = found[2] + 1;
			} else {
				start++;
			}
		}
	}

	private longestMatchAt(
		sentence: string,
		start: number,
		root: Trie
	): [string, number, number] | undefined {
		let trie = root;
		let longest: [string, number, number] | undefined;
		for (let i = start; i < sentence.length; i++) {
			const char = sentence[i];
			if (this.opts.shouldSkipChars && this.skipChars.has(char)) continue;
			const next = trie.get(char);
			if (next === undefined) break;
			trie = next as Trie;
			const id = trie.get(this._kw);
			if (typeof id === 'string' && !isWordCharAt(sentence, i + 1)) longest = [id, start, i];
		}
		return longest;
	}

	extractMatchIds(sentence: string) {
		const ids = this.getMatchIndexes(sentence).map((idWithIndexes) => idWithIndexes[0]);
		return Array.from(new Set(ids));
	}

	extractDirtyMatches(sentence: string) {
		const dirtyMatches: Array<[string, string]> = this.getMatchIndexes(sentence).map((match) => [
			match[0],
			sentence.slice(match[1], match[2] + 1)
		]);

		return new Map(dirtyMatches);
	}

	replaceKws(sentence: string) {
		let lastMatchEndIndex = 0;
		let newSentence = '';

		this.getMatchIndexes(sentence).forEach((match) => {
			newSentence = newSentence + sentence.slice(lastMatchEndIndex, match[1]) + match[0];
			lastMatchEndIndex = match[2] + 1;
		});
		return newSentence + sentence.slice(lastMatchEndIndex);
	}

	wrapKwsWithHtml(sentence: string) {
		const matches = this.getMatchIndexes(sentence);
		if (!matches.length) return sentence;

		let lastMatchEndIndex = 0;
		let newSentence = '';

		matches.forEach((match) => {
			const attrStr: string =
				this.opts
					.getAttrs?.(match[0])
					.reduce((acc, cur, i) => `${acc}${i > 0 ? ' ' : ''}${cur[0]}="${cur[1]}"`, '') || '';

			newSentence = `${newSentence}${sentence.slice(lastMatchEndIndex, match[1])}<${
				this.opts.tag
			} ${attrStr}>${sentence.slice(match[1], match[2] + 1)}</${this.opts.tag}>`;
			lastMatchEndIndex = match[2] + 1;
		});
		return newSentence + sentence.slice(lastMatchEndIndex);
	}
}
