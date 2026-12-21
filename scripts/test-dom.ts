import { plugin } from 'bun';
import { GlobalRegistrator } from '@happy-dom/global-registrator';

GlobalRegistrator.register({ url: 'http://localhost/' });

plugin({
	name: 'css-as-empty-module',
	setup(build) {
		build.onLoad({ filter: /\.css$/ }, () => ({ contents: '', loader: 'js' }));
	}
});
