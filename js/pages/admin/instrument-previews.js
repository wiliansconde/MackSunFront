/* A previa de cada pagina do portal, com o que esta digitado, salvo ou nao. */
import { renderFilesPage } from '../../core/files-view.js';
import { instrumentAbout, instrumentCard, instrumentCitation } from '../../core/instrument-views.js';
import { productText } from '../../core/labels.js';
import { node } from '../../core/ui.js';
import { ACCESS_LEVELS } from './instrument-guide.js';

function searchPreview(item) {
    const levels = ACCESS_LEVELS.map(([value]) => value);
    const who = ['Visitor', 'With an account', 'CRAAM researcher'];
    return node('div', { className: 'previa_busca' }, ...who.map((person, level) => node('div', {},
        node('h3', { textContent: person }),
        node('div', { className: 'previa_opcoes' }, ...item.resolutions.map(entry => {
            const open = levels.indexOf(entry.access) <= level;
            return node('span', { className: open ? 'aberta' : 'fechada', textContent: `${productText(`${entry.group}|${entry.label}`)}${open ? '' : ', locked'}` });
        })))));
}

/** Os mesmos lugares da pagina publica, com outro comeco de id. */
function filesPreview(item, key) {
    const box = node('div', {}, node('div', { className: 'publica_filtros' }, node('div', {}, node('p', { textContent: 'Data' }), node('div', { className: 'toggles', id: 'previa_resolucao' }))),
        node('div', { id: 'previa_codigos' }), node('div', { id: 'previa_arquivos' }));
    requestAnimationFrame(() => renderFilesPage('previa', item, key));
    return box;
}

export const PREVIEWS = {
    home: { page: 'Home page', render: item => node('div', { className: 'instrument-grid' }, instrumentCard(item)) },
    instruments: { page: 'Instruments page', render: item => node('div', {}, node('h2', { textContent: item.instrument }), instrumentAbout(item), ...(item.citation ? [node('h3', { textContent: 'How to cite' }), instrumentCitation(item)] : [])) },
    search: { page: 'Download Data', render: searchPreview },
    files: { page: 'Columns and file format', render: filesPreview }
};
