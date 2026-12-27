import { call } from '../../core/api.js';
import { formatMoment, plural } from '../../core/labels.js';
import { withQuery } from '../../core/routes.js';
import { badgeOf, busy, byId, card, choiceOf, closeButton, dialog, failed, heading, inputOf, node, pager, press, submit, text, toast, withDates, withIcon } from '../../core/ui.js';
import { PORTAL, decide } from './common.js';
import { refreshPending } from '../../core/layout.js';

const PAGE_SIZE = 12;
const MAP_STATUS = { WAITING: ['Waiting', 'badge-wait'], APPROVED: ['Approved', 'badge-ok'], REJECTED: ['Rejected', 'badge-error'] };
const MAP_YES = 'The disk of the Sun is whole, round and easy to recognize.';
const MAP_NO = 'The disk is cut or deformed, there are strong stripes, or there is no Sun in the image.';
const MAPS_HELP = {
    title: 'How to review a map', intro: 'Each map is made by the pipeline from one scan. Only an administrator can put it on the portal, after looking at the image.',
    steps: ['Click the image to see it large.', 'Look at the disk in each receiver (CH1, CH2 and so on).', 'Choose Approve or Reject.'],
    items: [
        ['When do I approve?', [MAP_YES, node('img', { src: '/assets/img/help-map-good.webp', alt: 'Good map: the whole disk in the four receivers' })]],
        ['When do I reject?', [MAP_NO, node('img', { src: '/assets/img/help-map-mixed.webp', alt: 'Map with stripes in CH1 and CH4, and the disk in CH2 and CH3' }), 'In this example, CH1 and CH4 have no Sun. They alone would be rejected.']],
        ['Some receivers are good and others are not', 'Look at the majority. If most of them show the disk, approve. The researcher sees all the receivers and chooses.'],
        ['Can I change my mind?', 'Yes. Choose Approved or Rejected in the filter, and decide again.']],
    tech: [['Who creates it?', 'JOB 04, from the scans of the telescope'], ['Who sends it?', 'JOB 05, always as WAITING'], ['Where is it saved?', PORTAL('scientific_products')], ['Which field has the decision?', 'REVIEW_STATUS: WAITING, APPROVED or REJECTED'], ['How often is it updated?', 'New maps arrive every time JOB 05 runs']],
    know: [['What happens when the pipeline runs again?', 'If the map is the same, your decision stays. If the data changed, a new map arrives and waits for you.'], ['Does Reject erase the file?', 'No. It only keeps the map out of the search.']]
};

const nameOf = map => `${map.instrument} ${map.frequency}`;
const momentOf = map => `${formatMoment(map.start)} UTC`;
const review = (maps, status) => call('maps/review', { method: 'PUT', body: { ids: maps.map(({ id }) => id), status } });

function seeMap(map, reload) {
    const choose = (status, variant, name) => press(name, event => decide(event.target, () => review([map], status), async () => { await reload(); toast(`Map ${status.toLowerCase()}.`); }), variant);
    dialog(`${nameOf(map)}, ${momentOf(map)}`, [node('img', { className: 'mapa_grande', src: map.url, alt: `Solar map, ${nameOf(map)}, ${momentOf(map)}` }), text(`Approve: ${MAP_YES}`, 'hint'), text(`Reject: ${MAP_NO}`, 'hint')],
        choose('APPROVED', 'approve', 'Approve'), choose('REJECTED', 'danger', 'Reject'), closeButton());
}

function mapCard(map, reload) {
    const image = node('button', { type: 'button', className: 'mapa_imagem', onclick: () => seeMap(map, reload) }, node('img', { src: map.url, alt: '', loading: 'lazy' }));
    image.setAttribute('aria-label', `See the map large: ${nameOf(map)}, ${momentOf(map)}`);
    const choose = (name, status, variant) => map.status !== status && press(name, event => busy(event.target, async () => {
        await review([map], status);
        refreshPending().catch(console.error);
        await reload();
        toast(`Map ${status.toLowerCase()}.`);
    }), variant);
    return node('article', { className: 'mapa_pg' }, image, node('p', {}, node('strong', { textContent: `${nameOf(map)} ` }), badgeOf(...MAP_STATUS[map.status])), text(momentOf(map), 'hint'),
        node('div', { className: 'actions' }, choose('Approve', 'APPROVED', 'approve'), choose('Reject', 'REJECTED', 'danger')));
}

function approveAll(maps, reload) {
    dialog(`Approve ${maps.length} maps?`, text('Do it only if you have looked at each one. They appear on the portal at once.'),
        press('Approve all', event => decide(event.target, () => review(maps, 'APPROVED'), async () => { await reload(); toast(`${plural(maps.length, 'map')} approved.`); }), 'approve'), closeButton('Cancel'));
}

/** Sao muitos mapas: o back filtra e devolve uma pagina por vez. */
export default async function render() {
    const frequencies = await call('maps/frequencies');
    const grid = node('div');
    let page = 0;
    async function load() {
        try {
            const found = await call(withQuery('maps', { status: byId('mapa_status').value, frequency: byId('mapa_frequencia').value, startDate: byId('mapa_inicio').value, endDate: byId('mapa_fim').value, page: String(page), size: String(PAGE_SIZE) }));
            // A ultima decisao pode ter esvaziado a pagina aberta.
            if (!found.content.length && page > 0) { page -= 1; await load(); return; }
            const isWaiting = byId('mapa_status').value === 'WAITING';
            grid.replaceChildren(node('div', { className: 'page-head' }, text(found.totalElements ? plural(found.totalElements, 'map') : `No map ${isWaiting ? 'waiting for you' : 'with this status'}. Choose another status to see the others.`, 'intro'),
                isWaiting && found.content.length > 1 && node('div', { className: 'page-head-actions' }, press(`Approve these ${found.content.length}`, () => approveAll(found.content, load)))),
            node('div', { className: 'mapas_pg' }, ...found.content.map(map => mapCard(map, load))), ...[pager(page, found.totalPages, target => { page = target; load(); })].filter(Boolean));
        } catch (error) {
            grid.replaceChildren(failed(error));
        }
    }
    const search = () => { page = 0; load(); };
    const label = (name, control) => node('label', {}, name, control);
    const form = withDates(node('form', { className: 'filters', onsubmit: event => { event.preventDefault(); search(); } },
        label('Status', choiceOf('mapa_status', Object.entries(MAP_STATUS).map(([value, [name]]) => [value, name]), 'WAITING')), label('Frequency', choiceOf('mapa_frequencia', [['', 'All'], ...frequencies])),
        label('From', inputOf('mapa_inicio', { type: 'date' })), label('To', inputOf('mapa_fim', { type: 'date' })),
        node('div', { className: 'filters-actions' }, press('Clear', () => { byId('mapa_status').value = 'WAITING'; ['mapa_frequencia', 'mapa_inicio', 'mapa_fim'].forEach(id => { byId(id).value = ''; }); search(); }, 'outline'), withIcon('search', submit('Search', '')))));
    setTimeout(load);
    return card('', heading('Solar maps', { help: MAPS_HELP }), text('Maps made by the pipeline, waiting for someone to look at them. Only the approved ones appear on the portal.', 'intro'),
        node('div', { className: 'criterio' }, node('div', { className: 'notice notice-ok' }, node('strong', { textContent: 'Approve' }), text(MAP_YES)), node('div', { className: 'notice notice-danger' }, node('strong', { textContent: 'Reject' }), text(MAP_NO))), form, grid);
}
