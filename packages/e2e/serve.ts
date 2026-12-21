import { PORT } from './features/steps/origin';

const build = new URL('../annotate/build/', import.meta.url);
const prefix = '/adorn/';

const notFound = () => new Response('Not found', { status: 404 });

Bun.serve({
	hostname: '127.0.0.1',
	port: PORT,
	async fetch(request) {
		const { pathname } = new URL(request.url);
		if (!pathname.startsWith(prefix)) return notFound();
		const location = new URL(pathname.slice(prefix.length), build);
		if (!location.href.startsWith(build.href)) return notFound();
		const file = Bun.file(location);
		return (await file.exists()) ? new Response(file) : notFound();
	}
});
