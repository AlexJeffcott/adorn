import type { UserConfig } from '@commitlint/types';

const configuration: UserConfig = {
	extends: ['@commitlint/config-conventional'],
	rules: {
		'type-enum': [2, 'always', ['[RELEASE]', 'docs', 'fix', 'feat', 'wip']]
	}
};

export default configuration;
