// @ts-check
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import fs from 'node:fs';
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

// Event pages keep the lastmod already published on the live site; only new ones get today's date.
// A lastmod that changes on every daily build teaches Google to ignore it. If the fetch fails,
// every URL falls back to today.
const buildTime = new Date().toISOString();
const published = new Map();
try {
	const res = await fetch('https://techeventsmap.com/sitemap-0.xml', { signal: AbortSignal.timeout(10000) });
	for (const [, loc, mod] of (await res.text()).matchAll(/<loc>([^<]+\/events\/[^<]+)<\/loc><lastmod>([^<]+)<\/lastmod>/g)) published.set(loc, mod);
} catch {}

// https://astro.build/config
export default defineConfig({
	site: 'https://techeventsmap.com',
	integrations: [sitemap({ filter: (page) => !page.endsWith('/404/') && !page.endsWith('/contact/'), serialize: (item) => ({ ...item, lastmod: published.get(item.url) ?? buildTime }) }), sitemapAlias()],
	devToolbar: { enabled: false },
});
