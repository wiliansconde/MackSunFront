/* A pagina ja vem pronta do gerador diario. Aqui ela pergunta ao back se entrou algo depois disso. */
import { loadDatasets } from './data.js';
import { instrumentPage, listPage, pathOf } from './pages.js';

const main = document.querySelector('main');

/** Um link com o ano abre o ano. */
function openYear() {
    const year = document.getElementById(decodeURIComponent(window.location.hash.slice(1)));
    if (year?.tagName === 'DETAILS') { year.open = true; year.scrollIntoView(); }
}

async function get(address) {
    const response = await fetch(BASE_URL + address);
    if (!response.ok) throw new Error(`${address}: ${response.status}`);
    return (await response.json()).data;
}

async function refresh() {
    const items = await loadDatasets(get);
    const item = items.find(found => window.location.pathname.startsWith(pathOf(found)));
    if (!items.length || (!item && !/^\/datasets\/(index\.html)?$/.test(window.location.pathname))) return;
    const next = document.createElement('main');
    next.innerHTML = `\n${(item ? instrumentPage(item, items) : listPage(items)).body}\n`;
    const opened = [...main.querySelectorAll('details')].map(({ id, open }) => [id, open]);
    const current = main.cloneNode(true);
    [current, next].forEach(box => box.querySelectorAll('details').forEach(year => year.removeAttribute('open')));
    if (current.innerHTML === next.innerHTML) return;
    const open = new Map(opened);
    next.querySelectorAll('details').forEach(year => { year.open = open.get(year.id) ?? true; });
    main.replaceChildren(...next.childNodes);
}

openYear();
window.addEventListener('hashchange', openYear);
refresh().catch(() => { /* Sem resposta do back, fica o que o gerador gravou. */ });
