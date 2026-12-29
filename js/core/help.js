/*
 * A ajuda, em um painel ao lado da pagina. Cada pagina tem uma, escrita em um objeto:
 * { title, intro, steps, itemsTitle, items, knowTitle, know, tech, more }. items, know e tech sao [pergunta, resposta].
 */
import { byId, link, node, press, text } from './ui.js';

// Links to the same section in the full manual; Help itself remains unchanged.
const MANUAL_SECTIONS = {
    'download-data': 'user-manual#download-data', 'solar-flares': 'user-manual#solar-flares',
    instruments: 'user-manual#instruments', documentation: 'user-manual#documentation',
    columns: 'user-manual#columns', 'code-examples': 'user-manual#code-examples',
    'how-to-download': 'user-manual#how-to-download', register: 'user-manual#create-account',
    login: 'user-manual#log-in', 'forgot-password': 'user-manual#forgot-password',
    'new-password': 'user-manual#forgot-password', 'my-profile': 'user-manual#my-profile',
    'change-password': 'user-manual#change-password', 'request-upgrade': 'user-manual#profile-upgrade',
    administration: 'admin-manual#overview', users: 'admin-manual#users',
    'access-requests': 'admin-manual#access-requests', 'profile-upgrades': 'admin-manual#profile-upgrades',
    'admin-instruments': 'admin-manual#instruments', 'admin-flares': 'admin-manual#solar-flares',
    'admin-maps': 'admin-manual#solar-maps', 'admin-codes': 'admin-manual#code-examples',
    'edit-code': 'admin-manual#edit-example', processing: 'admin-manual#processing-history'
};
const INSTRUMENT_SECTIONS = {
    Publication: 'instrument-home',
    'Instrument card': 'instrument-card',
    'About the instrument': 'instrument-description',
    'Using and citing the data': 'instrument-citation',
    'Days with data': 'instrument-coverage',
    'Who can search each resolution': 'instrument-permissions',
    'What each file contains': 'instrument-files',
    Explanations: 'instrument-files',
    'Example of a file': 'instrument-file-example',
    'What each field means': 'instrument-fields'
};
function manualLink(title) {
    const page = document.body.dataset.page;
    const block = page === 'admin-instruments' && INSTRUMENT_SECTIONS[title];
    const target = block ? 'admin-manual#' + block : MANUAL_SECTIONS[page];
    if (!target) return null;
    return node('p', { className: 'help-more' }, link(target.startsWith('admin-')
        ? 'Read more in the administrator manual' : 'Read more in the user manual', target));
}

let shown = null;
export const isShown = guide => shown === guide;
export const partTitle = value => node('h3', { className: 'help-part', textContent: value });

function panel() {
    if (byId('ajuda')) return;
    const box = node('aside', { id: 'ajuda', className: 'help', hidden: true },
        node('div', { className: 'help-head' }, node('h2', { id: 'ajuda_titulo' }), press('Close', closeHelp, 'outline')),
        node('div', { id: 'ajuda_conteudo', className: 'help-body' }));
    box.setAttribute('aria-labelledby', 'ajuda_titulo');
    document.body.append(box);
}

const markButtons = title => document.querySelectorAll('[data-ajuda]').forEach(button => button.setAttribute('aria-expanded', String(button.dataset.ajuda === title)));

/** guide: o que esta aberto, para o mesmo botao fechar. */
export function openHelp(title, content, guide) {
    panel();
    shown = guide;
    byId('ajuda_titulo').textContent = title;
    const more = manualLink(title);
    byId('ajuda_conteudo').replaceChildren(...content, ...[more].filter(Boolean));
    byId('ajuda_conteudo').scrollTop = 0;
    byId('ajuda').hidden = false;
    document.body.classList.add('help-open');
    markButtons(title);
}

export function closeHelp() {
    if (!shown) return;
    shown = null;
    byId('ajuda').hidden = true;
    document.body.classList.remove('help-open');
    markButtons(null);
}

/** O botao de ajuda, igual em toda pagina. */
export function helpButton(guide, onclick = () => openPage(guide)) {
    const button = press('Help', onclick, 'help');
    button.dataset.ajuda = guide.title;
    button.setAttribute('aria-expanded', 'false');
    button.setAttribute('aria-label', `Help: ${guide.title}`);
    return button;
}

/** Resumo, passos, itens e perguntas. A resposta de um item pode ser texto ou conteudo. */
function openPage(guide) {
    if (isShown(guide)) { closeHelp(); return; }
    const box = ([question, answer], index, chosen) => node('details', { name: 'ajuda', open: chosen && !index }, node('summary', {}, node('span', { textContent: question })),
        ...[].concat(answer).map(part => (typeof part === 'string' ? text(part) : part.cloneNode(true))));
    openHelp(guide.title, [text(guide.intro, 'ajuda_resumo'),
        ...(guide.steps ? [partTitle('Step by step'), node('ol', { className: 'help-steps' }, ...guide.steps.map(step => node('li', { textContent: step })))] : []),
        ...(guide.items ? [partTitle(guide.itemsTitle || 'Item by item'), ...guide.items.map((item, index) => box(item, index, true))] : []),
        ...(guide.know ? [partTitle(guide.knowTitle || 'Good to know'), ...guide.know.map((item, index) => box(item, index, false))] : []),
        ...(guide.tech ? [partTitle('Technical details'), ...guide.tech.map((item, index) => box(item, index, false))] : []),
        ...(guide.more ? [node('p', { className: 'help-more' }, link(...guide.more))] : [])], guide);
}

document.addEventListener('keydown', event => { if (event.key === 'Escape' && !document.querySelector('.modal:not(.is-closed)')) closeHelp(); });
