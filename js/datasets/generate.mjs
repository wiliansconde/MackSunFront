import { mkdirSync, readFileSync, writeFileSync, unlinkSync, existsSync } from 'node:fs';
import { loadDatasets } from './data.js';
import { documentOf, instrumentPage, listPage, SITE, slugOf, pathOf } from './pages.js';

const back = new URL(process.argv[2]).href.replace(/\/?$/, '/');
const ATTEMPTS = 8;
const WAIT = 15_000;

async function read(address) {
    const response = await fetch(address, { signal: AbortSignal.timeout(60_000) });
    if (!response.ok) throw new Error(`${address}: ${response.status}`);
    return response.json();
}

async function fromBack() {
    for (let attempt = 1; ; attempt += 1) {
        try {
            return await loadDatasets(async address => (await read(back + address)).data);
        } catch (error) {
            console.log(`Tentativa ${attempt} de ${ATTEMPTS}: ${error.message}`);
            if (attempt === ATTEMPTS) throw error;
            await new Promise(done => { setTimeout(done, WAIT); });
        }
    }
}

// Não republicar uma cópia antiga após mudança de acesso ou retirada de produto.
const items = (await fromBack()).sort((a, b) => a.instrument.localeCompare(b.instrument));
const testInstrument = item => item.instrument.toUpperCase() === 'ZZTESTE';
const about = readFileSync('about.html', 'utf8');
/** A tecnica de medicao fica escrita uma vez so, na ficha do instrumento no About. */
function techniqueOf(item) {
    const card = about.split(`id="instrument-${slugOf(item)}"`)[1]?.split('</article>')[0];
    return card?.match(/<dt>Measurement<\/dt><dd>([^<]+)<\/dd>/)?.[1].replace(/&amp;/g, '&');
}
const scientific = items.filter(item => !testInstrument(item)).map(item => ({ ...item, technique: techniqueOf(item) }));
const pages = [listPage(scientific), ...scientific.map(item => instrumentPage(item, scientific))];
const instruments = new Map(scientific.map(item => [slugOf(item), item]));
const aboutPage = about.replace(
    /(<article class="tech-card" id="instrument-([a-z0-9-]+)"[^>]*>[\s\S]*?<!-- instrument-access:start -->)[\s\S]*?(<!-- instrument-access:end -->)/g,
    (entry, start, slug, end) => {
        const item = instruments.get(slug);
        const availability = item ? 'Dataset in MackSun' : 'No dataset listed in MackSun';
        const path = item ? pathOf(item) : '/contact-and-support.html';
        const label = item ? 'Explore instrument data' : 'Ask about data access';
        return start + '<div class="instrument-access"><span class="availability">' + availability +
            '</span><a href="' + path + '">' + label + ' →</a></div>' + end;
    }
);

const paths = new Set();
const documents = pages.map(page => {
    if (!/^\/datasets\/(?:[a-z0-9-]+\/)?$/.test(page.path) || paths.has(page.path)) {
        throw new Error(`Invalid or duplicate dataset path: ${page.path}`);
    }
    paths.add(page.path);
    const html = documentOf(page);
    const structured = html.match(/<script type="application\/ld\+json">([\s\S]+?)<\/script>/);
    if (!page.title || !page.description || !html.includes('<h1>') || !structured ||
        !html.includes(`<link rel="canonical" href="${SITE}${page.path}">`)) {
        throw new Error(`Incomplete page: ${page.path}`);
    }
    JSON.parse(structured[1]);
    return { path: page.path, html };
});

const base = readFileSync('sitemap.xml', 'utf8');
const previous = [...base.matchAll(/<loc>([^<]+)<\/loc>/g)].map(match => match[1]);
const retired = previous.filter(url => url.startsWith(`${SITE}/datasets/`))
    .map(url => new URL(url).pathname)
    .filter(path => /^\/datasets\/[a-z0-9-]+\/$/.test(path) && !paths.has(path));
const urls = new Set(previous
    .filter(url => !url.startsWith(`${SITE}/datasets/`)));
for (const page of pages) urls.add(SITE + page.path);
for (const url of urls) {
    if (!url.startsWith(SITE + '/')) throw new Error(`Unexpected sitemap host: ${url}`);
    const path = new URL(url).pathname;
    if (paths.has(path)) continue;
    const html = readFileSync(`.${path}${path.endsWith('/') ? 'index.html' : ''}`, 'utf8');
    if (/<meta name="robots"[^>]*noindex/i.test(html) || !html.includes(`<link rel="canonical" href="${url}">`)) {
        throw new Error(`Unexpected sitemap entry: ${url}`);
    }
}
const sitemap = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...[...urls].map(url => `  <url><loc>${url}</loc></url>`),
    '</urlset>', ''
].join('\n');
const markdown = text => text.replace(/[\r\n]+/g, ' ').replace(/[\[\]<>]/g, char => `\\${char}`);
const links = pages.map(page => `- [${markdown(page.title)}](${SITE}${page.path}): ${markdown(page.description)}`);
const llms = [
    '# MackSun', '', '> Scientific observations and research resources from CRAAM, Mackenzie Presbyterian University.',
    '', '## Datasets', '', ...links, '', '## Resources', '',
    ...[...urls].filter(url => !url.startsWith(`${SITE}/datasets/`)).map(url => {
        const path = new URL(url).pathname;
        const html = readFileSync(`.${path}${path.endsWith('/') ? 'index.html' : ''}`, 'utf8');
        const title = html.match(/<title>(.*?)<\/title>/)?.[1];
        if (!title) throw new Error(`Missing page title: ${url}`);
        return `- [${markdown(title)}](${url})`;
    }), ''
].join('\n');
for (const { path, html } of documents) {
    mkdirSync(`.${path}`, { recursive: true });
    writeFileSync(`.${path}index.html`, html);
}
for (const path of retired) {
    const file = `.${path}index.html`;
    if (existsSync(file) && readFileSync(file, 'utf8').includes('src="/js/datasets/refresh.js"')) unlinkSync(file);
}
writeFileSync('about.html', aboutPage);
writeFileSync('datasets/data.json', JSON.stringify(scientific));
writeFileSync('sitemap.xml', sitemap);
writeFileSync('llms.txt', llms);
console.log(`Generated ${pages.length} dataset pages and ${urls.size} unique sitemap entries.`);
