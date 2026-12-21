import { defineConfig, devices } from '@playwright/test';
import { defineBddConfig } from 'playwright-bdd';
import { ORIGIN } from './features/steps/origin';

const testDir = defineBddConfig({
	features: 'features/**/*.feature',
	steps: 'features/steps/**/*.ts',
	outputDir: '.features-gen',
	missingSteps: 'fail-on-gen',
	matchKeywords: true
});

export default defineConfig({
	testDir,
	forbidOnly: true,
	retries: 0,
	reporter: 'list',
	fullyParallel: true,
	webServer: {
		command: 'bun serve.ts',
		url: `${ORIGIN}/adorn/index.js`,
		reuseExistingServer: false
	},
	projects: [
		{ name: 'chromium', use: devices['Desktop Chrome'] },
		{ name: 'firefox', use: devices['Desktop Firefox'] },
		{ name: 'webkit', use: devices['Desktop Safari'] }
	]
});
