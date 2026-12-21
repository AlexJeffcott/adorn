import AxeBuilder from '@axe-core/playwright';
import { expect, type Page } from '@playwright/test';
import { test as base, createBdd } from 'playwright-bdd';
import { ORIGIN } from './origin';

const WCAG_22_AA = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];
export const TAG = 'x-annotate';

const LANGUAGES: Record<string, string> = {
	Latin: 'la',
	Hebrew: 'he',
	Russian: 'ru',
	Japanese: 'ja'
};
const DIRECTIONS: Record<string, string> = { 'left-to-right': 'ltr', 'right-to-left': 'rtl' };

export type Keyword = { id: string; keyword: string; case: 'any' | 'exact' };
export type Annotation = { text: string; id: string };

const lookUp = (table: Record<string, string>, kind: string, name: string): string => {
	const value = table[name];
	if (value === undefined) throw new Error(`Unknown ${kind} "${name}"`);
	return value;
};

const escapeHtml = (text: string): string =>
	text
		.replaceAll('&', '&amp;')
		.replaceAll('<', '&lt;')
		.replaceAll('>', '&gt;')
		.replaceAll('"', '&quot;');

const scriptJson = (value: unknown): string => JSON.stringify(value).replaceAll('<', '\\u003c');

const keywordEntries = (keywords: Keyword[], wanted: Keyword['case']): Array<[string, string[]]> => {
	const byId = new Map<string, string[]>();
	for (const { id, keyword, case: matchCase } of keywords) {
		if (matchCase === wanted) byId.set(id, [...(byId.get(id) ?? []), keyword]);
	}
	return [...byId];
};

export class AdornPage {
	lang = 'la';
	dir = 'ltr';
	keywords: Keyword[] = [];
	blocks: string[] = [];
	private errors: string[] = [];

	constructor(
		readonly page: Page,
		private readonly browserName: string
	) {
		page.on('pageerror', (error) => this.errors.push(error.message));
	}

	setLanguage(language: string, direction: string): void {
		this.lang = lookUp(LANGUAGES, 'language', language);
		this.dir = lookUp(DIRECTIONS, 'direction', direction);
	}

	addParagraph(text: string, belowTheFirstScreen = false): void {
		const attributes = belowTheFirstScreen ? ' class="below-the-first-screen"' : '';
		this.blocks.push(`<p${attributes}>${escapeHtml(text)}</p>`);
	}

	addButton(text: string): void {
		this.blocks.push(`<button type="button">${escapeHtml(text)}</button>`);
	}

	addLink(text: string): void {
		this.blocks.push(`<p><a href="/notes">${escapeHtml(text)}</a></p>`);
	}

	html(): string {
		const insensitive = scriptJson(keywordEntries(this.keywords, 'any'));
		const sensitive = scriptJson(keywordEntries(this.keywords, 'exact'));
		return `<!doctype html>
<html lang="${this.lang}" dir="${this.dir}">
	<head>
		<meta charset="utf-8" />
		<title>adorn</title>
		<style>
			${TAG} { border-block-end: 2px solid cadetblue; }
			.below-the-first-screen { margin-block-start: 200vh; }
		</style>
		<script type="importmap">{ "imports": { "@fairfox/adorn": "/adorn/index.js" } }</script>
	</head>
	<body>
		<main>${this.blocks.join('')}</main>
		<script type="module">
			import { Match, TextNodesFromDOM, annotateDOM } from '@fairfox/adorn';
			const opts = { tag: '${TAG}', getAttrs: (id) => [['data-match-id', id]] };
			const match = new Match(new Map(${insensitive}), new Map(${sensitive}), opts);
			const textNodesFromDOM = new TextNodesFromDOM(document.body, [opts.tag.toUpperCase()]);
			annotateDOM(textNodesFromDOM.walk(document.body), match);
			textNodesFromDOM.watchDOM((ns) => annotateDOM(ns, match));
			textNodesFromDOM.watchScroll((ns) => annotateDOM(ns, match));
			document.documentElement.dataset.adorned = 'true';
		</script>
	</body>
</html>`;
	}

	async open(): Promise<void> {
		const url = `${ORIGIN}/page.html`;
		const body = this.html();
		await this.page.route(url, (route) =>
			route.fulfill({ contentType: 'text/html; charset=utf-8', body })
		);
		await this.page.goto(url);
		try {
			await this.page.locator('html[data-adorned]').waitFor({ state: 'attached', timeout: 5000 });
		} catch {
			throw new Error(`adorn did not run on the page. Page errors: ${this.errors.join('; ')}`);
		}
	}

	annotations(): Promise<Annotation[]> {
		return this.page.locator(TAG).evaluateAll((elements) =>
			elements.map((element) => ({
				text: element.textContent ?? '',
				id: element.getAttribute('data-match-id') ?? ''
			}))
		);
	}

	async expectAnnotations(expected: Annotation[]): Promise<void> {
		await expect.poll(() => this.annotations()).toEqual(expected);
	}

	link(name: string) {
		return this.page.getByRole('link', { name, exact: true });
	}

	async pressTab(): Promise<void> {
		const key = this.browserName === 'webkit' && process.platform === 'darwin' ? 'Alt+Tab' : 'Tab';
		await this.page.keyboard.press(key);
	}

	async accessibilityViolations(): Promise<string[]> {
		const result = await new AxeBuilder({ page: this.page }).withTags(WCAG_22_AA).analyze();
		return result.violations.map(
			(violation) =>
				`${violation.id}: ${violation.nodes.map((node) => node.target.join(' ')).join(', ')}`
		);
	}
}

export const test = base.extend<{ adornPage: AdornPage }>({
	adornPage: async ({ page, browserName }, use) => {
		await use(new AdornPage(page, browserName));
	}
});

export const { Given, When, Then } = createBdd(test);
