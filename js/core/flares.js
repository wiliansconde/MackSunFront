/* A lista de flares. O back acha, por instrumento, o arquivo que cobre o horario do flare. */
import { call } from './api.js';
import { formatMoment } from './labels.js';
import { dataTable, node, press } from './ui.js';

export const CLASSES = ['X', 'M', 'C', 'B', 'A'];
export const loadFlares = () => call('flares/public').then(list => list.map(flare => ({ ...flare, when: formatMoment(flare.dateTime),
    description: flare.description || '', classType: flare.classType || '', instruments: (flare.telescopes || '').split(';').map(name => name.trim()).filter(Boolean) })));

/** X3 vale mais que M9, que vale mais que C9. */
export const strength = ({ classType }) => 'ABCMX'.indexOf(classType[0]?.toUpperCase()) * 100 + (parseFloat(classType.slice(1)) || 0);

function downloads(flare) {
    if (!flare.files.length) return [node('span', { className: 'hint', textContent: 'No file yet' })];
    return flare.files.map(file => {
        const anchor = node('a', { className: 'btn', href: file.url, download: '', textContent: ['Download', flare.files.length > 1 && file.instrument, file.manual ? 'file' : 'FITS'].filter(Boolean).join(' ') });
        anchor.setAttribute('aria-label', `Download the ${file.instrument} file of the flare of ${flare.when} UTC`);
        return anchor;
    });
}

/** details: a funcao que abre a ficha do flare. Sem ela, a tabela curta da pagina inicial. paging: a pagina inicial e o aviso de troca. */
export const flareTable = (flares, details, paging) => dataTable('Solar flares', [
    { text: 'Date and time (UTC)', value: ({ when }) => when, cell: ({ when }) => node('span', { className: 'one-line', textContent: when }) }, { text: 'Class', value: strength, cell: ({ classType }) => classType },
    { text: 'Telescopes', value: ({ instruments }) => instruments.join(', ') || '-' }, ...(details ? [{ text: 'Description', value: ({ description }) => description }] : []),
    { text: 'Data', cell: flare => node('div', { className: 'actions' }, ...downloads(flare), details && press('Details', () => details(flare))) }
], flares, 'No flare found. Clear the filters to see all of them.', details ? 0 : 1, -1, paging);
