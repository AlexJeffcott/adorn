import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { $ } from 'bun';

const root = new URL('..', import.meta.url).pathname;
const packageDir = join(root, 'packages/annotate');

const requiredFiles = [
	'package/package.json',
	'package/README.md',
	'package/build/index.js',
	'package/build/index.js.map',
	'package/build/index.d.ts',
	'package/build/match/index.d.ts',
	'package/build/getTextNodes/index.d.ts',
	'package/build/annotateDOM/index.d.ts',
	'package/build/tip/index.d.ts'
];

const consumerPage = `<!doctype html>
<html lang="en">
	<head>
		<meta charset="utf-8" />
		<title>adorn consumer</title>
	</head>
	<body>
		<p>Lorem ipsum dolor sit amet, Nullam nullam.</p>
		<button>ipsum</button>
		<script type="module">
			try {
				const { Match, TextNodesFromDOM, annotateDOM, Tip } = await import('/adorn.js');
				const opts = { tag: 'x-annotate', getAttrs: (id) => [['data-match-id', id]] };
				const match = new Match(new Map([['ci', ['ipsum']]]), new Map([['cs', ['Nullam']]]), opts);
				const textNodes = new TextNodesFromDOM(document.body, [opts.tag.toUpperCase()]);
				annotateDOM(textNodes.walk(document.body), match);
				const found = [...document.querySelectorAll('x-annotate')].map((el) => [
					el.getAttribute('data-match-id'),
					el.textContent
				]);
				window.adornResult = { found, tip: typeof Tip };
			} catch (error) {
				window.adornResult = { error: String(error && error.stack ? error.stack : error) };
			}
		</script>
	</body>
</html>
`;

const waitForResult = `new Promise((resolve) => {
	const started = Date.now();
	const poll = () => {
		if (window.adornResult || Date.now() - started > 5000) resolve(window.adornResult);
		else setTimeout(poll, 20);
	};
	poll();
})`;

type PageResult = { found: string[][]; tip: string } | { error: string };

const expectedAnnotations = [
	['ci', 'ipsum'],
	['cs', 'Nullam']
];

const consumerTypes = `import { Match, TextNodesFromDOM, annotateDOM, Tip } from '@fairfox/adorn';

const match: Match = new Match(null, new Map([['cs', ['Nullam']]]), { tag: 'x-annotate' });
const ids: string[] = match.extractMatchIds('Nullam');
const nodes: Node[] = new TextNodesFromDOM(document.body, []).walk(document.body);
annotateDOM(nodes, match);
const tip: typeof Tip = Tip;

export { ids, tip };
`;

const consumerTsconfig = {
	compilerOptions: {
		target: 'ESNext',
		module: 'NodeNext',
		moduleResolution: 'NodeNext',
		lib: ['ESNext', 'DOM', 'DOM.Iterable'],
		types: [],
		strict: true,
		noEmit: true
	},
	include: ['types.ts']
};

function fail(message: string): never {
	console.error(`verify-package: FAIL: ${message}`);
	process.exit(1);
}

const workDir = await mkdtemp(join(tmpdir(), 'adorn-verify-'));

try {
	const tarball = (await $`bun pm pack --destination ${workDir} --quiet`.cwd(packageDir).text())
		.trim()
		.split('\n')
		.at(-1);
	if (!tarball) fail('bun pm pack printed no tarball name');
	const tarballPath = tarball.startsWith('/') ? tarball : join(workDir, tarball);

	const listed = (await $`tar -tzf ${tarballPath}`.text()).trim().split('\n');
	const missing = requiredFiles.filter((file) => !listed.includes(file));
	if (missing.length) fail(`tarball lacks ${missing.join(', ')}`);
	const unexpected = listed.filter(
		(file) => file.endsWith('.aot.ts') || file.startsWith('package/src/')
	);
	if (unexpected.length) fail(`tarball contains ${unexpected.join(', ')}`);

	const consumerDir = join(workDir, 'consumer');
	await $`mkdir -p ${consumerDir}`;
	await writeFile(
		join(consumerDir, 'package.json'),
		JSON.stringify({ name: 'adorn-consumer', private: true, type: 'module' })
	);
	await writeFile(join(consumerDir, 'types.ts'), consumerTypes);
	await writeFile(join(consumerDir, 'tsconfig.json'), JSON.stringify(consumerTsconfig));

	const install = await $`bun add ${tarballPath}`.cwd(consumerDir).quiet().nothrow();
	if (install.exitCode !== 0) fail(`install failed:\n${install.stderr.toString()}`);

	const bundle = Bun.file(join(consumerDir, 'node_modules/@fairfox/adorn/build/index.js'));
	const server = Bun.serve({
		port: 0,
		fetch(request) {
			const { pathname } = new URL(request.url);
			if (pathname === '/adorn.js')
				return new Response(bundle, { headers: { 'content-type': 'text/javascript' } });
			return new Response(consumerPage, { headers: { 'content-type': 'text/html' } });
		}
	});
	const view = new Bun.WebView({ width: 1024, height: 768 });
	try {
		await view.navigate(server.url.href);
		const result = await view.evaluate<PageResult | undefined>(waitForResult);
		if (!result) fail('the page set no result');
		if ('error' in result) fail(`the page threw:\n${result.error}`);
		if (JSON.stringify(result.found) !== JSON.stringify(expectedAnnotations))
			fail(
				`annotations: expected ${JSON.stringify(expectedAnnotations)}, got ${JSON.stringify(result.found)}`
			);
		if (result.tip !== 'function') fail(`Tip is ${result.tip}, not a class`);
	} finally {
		Bun.WebView.closeAll();
		await server.stop(true);
	}

	const types = await $`bun check --no-pretty`.cwd(consumerDir).quiet().nothrow();
	if (types.exitCode !== 0)
		fail(`type check failed:\n${types.stdout.toString()}${types.stderr.toString()}`);

	console.log(`verify-package: success (${listed.length} files in ${tarball})`);
} finally {
	await rm(workDir, { recursive: true, force: true });
}
