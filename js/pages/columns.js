import { call, loadInstruments } from '../core/api.js';
import { codesOf, loadCodes } from '../core/codes.js';
import { renderFilesPage } from '../core/files-view.js';
import { productText } from '../core/labels.js';
import { keepInAddress } from '../core/routes.js';
import { answer, byId, card, heading, node, part, text } from '../core/ui.js';

const reading = () => part('How to read the tables', node('div', { className: 'guide-answers' },
    answer('Columns', 'One line for each column of the file, with the same name that is in the file. "-" in Unit means that the value has no unit, such as a date, a counter or a code.'),
    answer('Header fields', 'Information about the whole file, such as the instrument and the period. They are at the top of the file, before the table.'),
    answer('FITS and CSV', 'The values are the same. FITS keeps the units and the description inside the file. CSV exists only for 1 s and metadata.'),
    answer('A column that exists only in part of the dates', 'The way the telescope recorded changed over the years. When this happens, the description says it.'),
    answer('A value is empty in the file', 'There was no valid sample at that moment. MackSun does not invent values.')));

/** Os instrumentos no menu da esquerda, e abaixo do aberto os dados dele. */
function drawMenu(menu, items, item, { keys = [], chosen, onItem, onData }) {
    const focused = menu.contains(document.activeElement);
    const entry = (name, isOpen, onclick, className = '') => {
        const button = node('button', { type: 'button', textContent: name, className, onclick });
        if (isOpen) button.setAttribute('aria-current', 'true');
        return button;
    };
    menu.replaceChildren(...items.flatMap(other => [
        entry(other.instrument, other === item && !keys.length, () => onItem(other)),
        ...(other === item ? keys.map(key => entry(productText(key), key === chosen, () => onData(key), 'is-sub')) : [])]));
    if (focused) menu.querySelector('[aria-current]').focus();
}

export default async function render({ instrument, data, from }) {
    const [items, codes] = await Promise.all([loadInstruments(), loadCodes()]);
    const files = new Map();
    const menu = node('nav', { className: 'side-nav' });
    menu.setAttribute('aria-label', 'Instruments and data');
    const page = card('', heading('Columns and file format'), text('What is in the files of each instrument. Choose the instrument and the data in the menu. CSV files use the pipe (|) as separator.', 'intro'),
        node('div', { className: 'with-index' }, menu, node('div', {}, node('div', { id: 'publica_codigos' }), node('div', { id: 'publica_arquivos' }), reading())));
    const failed = error => byId('publica_arquivos').replaceChildren(text(error.message, 'notice notice-danger'));
    let wanted;     // a ultima escolha: quem clica rapido em dois instrumentos ve o segundo
    async function show(item, key) {
        wanted = item;
        if (!files.has(item)) files.set(item, await call(`public/instruments/${encodeURIComponent(item.instrument)}/files`));
        if (wanted !== item) return;
        const onItem = other => { window.scrollTo(0, 0); show(other).catch(failed); };
        renderFilesPage('publica', { ...item, ...files.get(item), codes: codesOf(codes, item.instrument) }, key, (keys, chosen, open) => {
            keepInAddress({ instrument: item.instrument, data: chosen, from });
            drawMenu(menu, items, item, { keys, chosen, onItem, onData: other => { window.scrollTo(0, 0); open(other); } });
        });
    }
    if (items.length) setTimeout(() => show(items.find(item => item.instrument === instrument) || items[0], data).catch(failed));
    return page;
}
