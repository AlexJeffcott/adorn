const wordCharacter = /[\p{L}\p{M}\p{N}\p{Pc}]/u;
const writtenWithoutSpaces =
	/[\p{scx=Han}\p{scx=Hiragana}\p{scx=Katakana}\p{scx=Thai}\p{scx=Lao}\p{scx=Khmer}\p{scx=Myanmar}]/u;

const isWordCodePoint = (codePoint: number | undefined): boolean => {
	if (codePoint === undefined) return false;
	const char = String.fromCodePoint(codePoint);
	return wordCharacter.test(char) && !writtenWithoutSpaces.test(char);
};

export const isWordCharAt = (text: string, index: number): boolean =>
	isWordCodePoint(text.codePointAt(index));

export const isWordCharBefore = (text: string, index: number): boolean => {
	const pair = text.codePointAt(index - 2);
	return isWordCodePoint(pair !== undefined && pair > 0xffff ? pair : text.codePointAt(index - 1));
};

export const getSkipChars = (): Set<string> => new Set(['\t', '\n', '\v', '\f', '\r']);

export const replacer = (key: any, value: any): any => {
	if (value instanceof Map) {
		return Array.from(value.entries()); // or with spread: value: [...value]
	} else {
		return value;
	}
};

export const mapLogger = (label: string, mapToLog: Map<any, any>) =>
	console.log(`|> ${label} ===>`, getMapAsString(mapToLog));

export const getMapAsString = (map: Map<any, any>, pretty?: boolean) =>
	JSON.stringify(map, replacer, pretty ? 2 : 0);

export const dedupList = (list: string[]) => Array.from(new Set(list));

export const diffLists = (dedupedList: string[], list: string[]) =>
	list.filter((s, i) => s !== dedupedList[i]);
