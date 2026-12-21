import { expect } from '@playwright/test';
import type { DataTable } from 'playwright-bdd';
import { type Annotation, Given, type Keyword, TAG, Then, When } from './fixtures';

Given('the page is in {word}, which reads {word}', ({ adornPage }, language: string, direction: string) => {
	adornPage.setLanguage(language, direction);
});

Given('the author annotates these keywords:', ({ adornPage }, table: DataTable) => {
	adornPage.keywords = table.hashes() as Keyword[];
});

Given('the page has the paragraph {string}', ({ adornPage }, text: string) => {
	adornPage.addParagraph(text);
});

Given(
	'the page has the paragraph {string} below the first screen',
	({ adornPage }, text: string) => {
		adornPage.addParagraph(text, true);
	}
);

Given('the page has the button {string}', ({ adornPage }, text: string) => {
	adornPage.addButton(text);
});

Given('the page has the link {string}', ({ adornPage }, text: string) => {
	adornPage.addLink(text);
});

When('a reader opens the page', async ({ adornPage }) => {
	await adornPage.open();
});

When('the page adds the paragraph {string}', async ({ page }, text: string) => {
	await page.evaluate((content) => {
		const paragraph = document.createElement('p');
		paragraph.textContent = content;
		document.querySelector('main')?.append(paragraph);
	}, text);
});

When('the reader scrolls to {string}', async ({ page }, text: string) => {
	await page.getByText(text, { exact: true }).scrollIntoViewIfNeeded();
});

When('the reader presses Tab', async ({ adornPage }) => {
	await adornPage.pressTab();
});

Then('the page has exactly these annotations:', async ({ adornPage }, table: DataTable) => {
	await adornPage.expectAnnotations(table.hashes() as Annotation[]);
});

Then('the page has no annotations', async ({ adornPage }) => {
	expect(await adornPage.annotations()).toEqual([]);
});

Then('the page reads {string}', async ({ page }, text: string) => {
	expect(await page.locator('main').textContent()).toBe(text);
});

Then('an automated check finds no WCAG 2.2 AA violations', async ({ adornPage }) => {
	expect(await adornPage.accessibilityViolations()).toEqual([]);
});

Then(
	'the link {string} holds the annotation {string} with id {string}',
	async ({ adornPage }, name: string, text: string, id: string) => {
		const annotation = adornPage.link(name).locator(TAG);
		await expect(annotation).toHaveText(text);
		await expect(annotation).toHaveAttribute('data-match-id', id);
	}
);

Then('the link {string} has focus', async ({ adornPage }, name: string) => {
	await expect(adornPage.link(name)).toBeFocused();
});
