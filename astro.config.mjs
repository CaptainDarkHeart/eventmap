// @ts-check
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

/**
 * Creates dist/sitemap.xml as an alias of dist/sitemap-index.xml
 * so bots requesting either URL receive the XML sitemap.
 */
function sitemapAlias() {
	return {
		name: 'sitemap-alias',
		hooks: {
			'astro:build:done': async (/** @type {{ dir: URL }} */ { dir }) => {
				const outDir = fileURLToPath(dir);
				const indexPath = path.join(outDir, 'sitemap-index.xml');
				const aliasPath = path.join(outDir, 'sitemap.xml');
				if (fs.existsSync(indexPath)) {
					fs.copyFileSync(indexPath, aliasPath);
				}
			},
		},
	};
}

// Event pages take their lastmod from the commit that first added the event to events.json, because a
// date that changes on every daily build teaches Google to ignore it. Needs full git history
// (fetch-depth: 0 in CI). Fetching the live sitemap instead does not work from GitHub runners.
const buildTime = new Date().toISOString();
const added = new Map();
try {
	const log = execFileSync('git', ['log', '--reverse', '--format=@%cI', '-p', '-U0', '--', 'src/data/events.json'], { encoding: 'utf8', maxBuffer: 256 * 1024 * 1024 });
	let date = buildTime;
	for (const line of log.split('\n')) {
		if (line.startsWith('@2')) date = new Date(line.slice(1)).toISOString();
		const slug = line.match(/^\+\s*"slug":\s*"([^"]+)"/)?.[1];
		if (slug && !added.has(slug)) added.set(slug, date);
	}
} catch {}
const lastmodFor = (url) => added.get(url.match(/\/events\/([^/]+)\/$/)?.[1]) ?? buildTime;

// https://astro.build/config
export default defineConfig({
	site: 'https://techeventsmap.com',
	integrations: [sitemap({ filter: (page) => !page.endsWith('/404/') && !page.endsWith('/contact/'), serialize: (item) => ({ ...item, lastmod: lastmodFor(item.url) }) }), sitemapAlias()],
	devToolbar: { enabled: false },
});
