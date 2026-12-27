/* Grava as paginas de dataset e as inclui no sitemap, na hora de publicar.
   Uso: node js/datasets/generate.mjs <endereco do back> <endereco do site no ar>
   Se o back nao responder, usa os dados da ultima publicacao, que ficam em datasets/data.json. */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { loadDatasets } from './data.js';
import { documentOf, instrumentPage, listPage } from './pages.js';

const [back, site] = process.argv.slice(2).map(address => address.replace(/\/?$/, '/'));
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
            const items = await loadDatasets(async address => (await read(back + address)).data);
            if (!items.length) throw new Error('nenhum instrumento com dado');
            return items;
        } catch (error) {
            console.log(`Tentativa ${attempt} de ${ATTEMPTS}: ${error.message}`);
            if (attempt === ATTEMPTS) throw error;
            await new Promise(done => { setTimeout(done, WAIT); });
        }
    }
}

const items = await fromBack().catch(() => {
    console.log('::warning::O back nao respondeu. As paginas de dataset ficam com os dados da ultima publicacao.');
    return read(`${site}datasets/data.json`);
});
const pages = [listPage(items), ...items.map(item => instrumentPage(item, items))];
pages.forEach(page => {
    mkdirSync(`.${page.path}`, { recursive: true });
    writeFileSync(`.${page.path}index.html`, documentOf(page));
    console.log(`${page.path} ${page.title}`);
});
writeFileSync('./datasets/data.json', JSON.stringify(items));
const map = readFileSync('./sitemap.xml', 'utf8');
writeFileSync('./sitemap.xml', map.replace('</urlset>', `${pages.map(({ path }) => `  <url><loc>https://www.macksun.org${path}</loc></url>\n`).join('')}</urlset>`));
