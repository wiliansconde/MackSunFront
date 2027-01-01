/* O resultado da busca: a tabela, as paginas, o download e a copia dos enderecos. */
import { call } from '../core/api.js';
import { MAPS, SERIES, cadenceText, formatMoment, formatText, originOf, plural, resolutionText, sizeText } from '../core/labels.js';
import { withQuery } from '../core/routes.js';
import { busy, card, closeButton, closeModals, copyText, dialog, link, node, pager, press, text, withIcon } from '../core/ui.js';

/** O nome na tela e os formatos do back. */
export const FORMATS = { FITS: ['FITS'], CSV: ['CSV'], 'FITS and PNG': ['FITS_IMAGE', 'PNG'] };
const ROWS = 20;
const ALL_ROWS = 9999;
const DOWNLOAD_INTERVAL_MS = 5000;

const isHour = part => Date.parse(part.windowEnd) - Date.parse(part.windowStart) === 36e5;
const hourText = instant => (instant.slice(11, 16) === '00:00' ? '24:00' : instant.slice(11, 16));
const describe = ({ instrument, group, label, startDate, endDate }) =>
    `${instrument}, ${group === SERIES ? resolutionText(label) : group}, ${startDate === endDate ? startDate : `${startDate} to ${endDate}`}`;

export class SearchResult {
    constructor({ onDenied, onDay }) {
        this.place = node('div', { id: 'resultado' });
        this.onDenied = onDenied;
        this.onDay = onDay;
        this.request = 0;
    }

    clear() {
        this.request += 1;
        this.place.replaceChildren();
    }

    /** wanted: o que o back recebe, sem a pagina. */
    async search(wanted, page = 0) {
        const request = ++this.request;
        this.wanted = wanted;
        try {
            const answer = await call('public/products/search', { method: 'POST', body: { ...wanted, page, size: ROWS } });
            if (request === this.request) this.show(answer);
        } catch (error) {
            if (request !== this.request) return;
            this.place.replaceChildren(card('', node('h2', { textContent: 'The search was not completed' }), text(error.message, 'notice notice-danger')));
            if (error.status === 403) this.onDenied();
        }
        const { top } = this.place.getBoundingClientRect();
        if (top < 0 || top > window.innerHeight - 200) this.place.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    }

    showNothingOpen(instrument) {
        this.place.replaceChildren(card('', node('h2', { textContent: 'No data open to this profile' }), text(`${instrument} has no resolution that this profile opens.`)));
    }

    show(answer) {
        if (!answer.totalElements) {
            this.showEmpty(answer);
            return;
        }
        this.place.replaceChildren(card('', node('div', { className: 'page-head' }, node('div', {}, node('h2', { textContent: plural(answer.totalElements, 'result') }),
            node('p', { className: 'hint' }, `${describe(this.wanted)}. `, link(`About ${this.wanted.instrument} and how to cite`, withQuery('instruments', { instrument: this.wanted.instrument })))),
        node('div', { className: 'page-head-actions' },
            press('Copy all URLs', event => this.withAllFiles(event.target, files => copyText(files.map(({ url }) => url).join('\n'), `${plural(files.length, 'URL')} copied, one per line. Use them in a script or in Google Colab.`))),
            withIcon('download', press('Download all', event => this.withAllFiles(event.currentTarget, confirmDownload), 'primary')))),
        this.table(answer.content), pager(answer.page, answer.totalPages, page => this.search(this.wanted, page))));
    }

    /** available: outras resolucoes com dado no periodo. previousDay e nextDay: os dias mais proximos. */
    showEmpty({ available, previousDay, nextDay }) {
        const near = [previousDay, nextDay].filter(Boolean);
        const others = this.wanted.group === SERIES && available.length ? ` These other resolutions have data: ${available.map(resolutionText).join(', ')}.` : '';
        this.place.replaceChildren(card('', node('h2', { textContent: 'No data on these days' }), text(`${describe(this.wanted)}.${others}${near.length ? ' The nearest days with data are:' : ''}`, 'intro'),
            node('div', { className: 'actions' }, ...near.map(day => press(day, () => this.onDay(day))), link('See all the days with data', withQuery('instruments', { instrument: this.wanted.instrument, part: 'days' })))));
    }

    table(rows) {
        const isMap = this.wanted.group === MAPS;
        const heads = ['Start (UTC)', 'End (UTC)', 'Frequency', isMap ? 'Map' : 'Content', 'Records', 'Files'];
        const table = node('table', { className: 'table' }, node('caption', { className: 'sr-only', textContent: 'Files found' }));
        table.createTHead().insertRow().append(...heads.map(name => node('th', { scope: 'col', textContent: name })));
        table.createTBody().append(...rows.flatMap(row => this.lines(row)));
        return node('div', { className: 'table-wrap' }, table);
    }

    /** O dia e, quando ha varios arquivos nele, uma linha para cada um, que abre e fecha. */
    lines(row) {
        if (!row.parts.length) return [line(row, contentOf(row))];
        const kind = row.parts.every(isHour) ? 'hourly files' : 'files';
        const parts = row.parts.map(part => { const tr = line(part, [`${part.windowStart.slice(11, 16)} to ${hourText(part.windowEnd)}`, pictureOf(part)].filter(Boolean)); tr.hidden = true; tr.className = 'hour-row'; return tr; });
        const toggle = press(`Show ${row.parts.length} ${kind}`, () => {
            const open = parts[0].hidden;
            parts.forEach(tr => { tr.hidden = !open; });
            toggle.textContent = `${open ? 'Hide' : 'Show'} ${row.parts.length} ${kind}`;
            toggle.setAttribute('aria-expanded', String(open));
        }, 'link');
        toggle.setAttribute('aria-expanded', 'false');
        return [line(row, [...contentOf(row), toggle]), ...parts];
    }

    /** Todos os arquivos da busca, de todas as paginas e horas. */
    withAllFiles(button, action) {
        return busy(button, async () => {
            const { content } = await call('public/products/search', { method: 'POST', body: { ...this.wanted, page: 0, size: ALL_ROWS } });
            await action(content.flatMap(row => (row.parts.length ? row.parts : [row])).flatMap(({ files }) => files));
        });
    }
}

/** A figura do arquivo, quando ele tem PNG. A soma do dia nao tem endereco, e cada arquivo do dia mostra a sua. */
function pictureOf({ files, frequency }) {
    const image = files.find(({ format, url }) => format === 'PNG' && url);
    return image && node('a', { href: image.url, target: '_blank', rel: 'noopener' }, node('img', { className: 'thumbnail', src: image.url, loading: 'lazy', alt: `Solar image, ${frequency}` }));
}

/** A imagem, quando existe. A serie diz tambem a resolucao e de onde veio. */
function contentOf(row) {
    const { group, label, sourceCadence } = row;
    const picture = pictureOf(row);
    if (group !== SERIES) return [picture || group];
    return [picture, node('div', { textContent: resolutionText(label) }), originOf(label) === 'Derived' && node('small', { className: 'hint', textContent: `From ${cadenceText(sourceCadence)}` })].filter(Boolean);
}

function line({ dataStart, dataEnd, frequency, records, files, parts = [] }, content) {
    const tr = node('tr');
    [[formatSeconds(dataStart)], [formatSeconds(dataEnd)], [frequency], content, [records.toLocaleString('en-US')], [node('div', { className: 'file-list' }, ...files.map(file => fileLine(file, parts)))]]
        .forEach(cells => tr.insertCell().append(...cells));
    return tr;
}
const formatSeconds = instant => `${formatMoment(instant)}${instant.slice(16, 19)}`;

/** Arquivo sem endereco e a soma do dia: o botao leva os arquivos do dia naquele formato. */
function fileLine(file, parts) {
    const name = `${formatText(file.format)}, ${sizeText(file.size)}`;
    if (!file.url) {
        const files = parts.flatMap(part => part.files.filter(({ format }) => format === file.format));
        return node('div', { className: 'actions' }, withIcon('download', press(`${name}, ${plural(files.length, 'file')}`, () => confirmDownload(files))),
            press('Copy URLs', () => copyText(files.map(({ url }) => url).join('\n'), `${plural(files.length, 'URL')} copied, one per line.`)));
    }
    return node('div', { className: 'actions' }, withIcon('download', node('a', { className: 'btn', href: file.url, download: '', textContent: name, ...(file.format === 'PNG' && { target: '_blank', rel: 'noopener' }) })),
        press('Copy URL', () => copyText(file.url, 'URL copied.')));
}

function confirmDownload(files) {
    const total = files.reduce((sum, { size }) => sum + size, 0);
    dialog('Download all', text(`${plural(files.length, 'file')}, ${sizeText(total)}. One file starts every ${DOWNLOAD_INTERVAL_MS / 1000} seconds. Keep this page open. The browser may ask for permission to save several files.`),
        press('Download', () => { closeModals(); startDownloads(files); }, 'primary'), closeButton('Cancel'));
}

function startDownloads(files) {
    files.forEach(({ url, format }, index) => setTimeout(() => {
        // Sem a aba nova, o navegador trocaria a pagina pela imagem e pararia a fila.
        const anchor = node('a', { href: url, download: '', ...(format === 'PNG' && { target: '_blank' }) });
        document.body.append(anchor);
        anchor.click();
        anchor.remove();
    }, index * DOWNLOAD_INTERVAL_MS));
}
