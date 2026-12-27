/* Como o cadastro de um instrumento aparece nas paginas. A previa da administracao usa as mesmas funcoes. */
import { SERIES, cadenceList, originOf } from './labels.js';
import { withQuery } from './routes.js';
import { link, linkButton, node, outside } from './ui.js';

/** O cartao da pagina inicial. */
export function instrumentCard(item) {
    const page = withQuery('instruments', { instrument: item.instrument });
    const days = link('See days with data', withQuery('instruments', { instrument: item.instrument, part: 'days' }), 'instrument-link');
    const download = linkButton(`Download ${item.instrument} data`, withQuery('download-data', { instrument: item.instrument }));
    const about = link(`About ${item.instrument}`, page, 'instrument-link');
    return node('article', { className: 'instrument-card' },
        item.photoUrl && node('span', {}, node('img', { className: 'instrument-photo', src: item.photoUrl, alt: item.photoDescription || item.instrument })),
        node('div', { className: 'instrument-body' },
            node('h3', { textContent: item.instrument }),
            node('p', { textContent: item.summary || 'No summary yet.' }),
            node('dl', { className: 'instrument-details' },
                node('dt', { textContent: 'Frequencies' }), node('dd', { textContent: item.frequency || '-' }),
                node('dt', { textContent: 'Resolutions' }), node('dd', { textContent: cadenceList(item.resolutions.filter(({ group }) => group === SERIES)).replace(/(\d) (?=m?s)/g, '$1\u00a0') || '-' }),
                node('dt', { textContent: 'Available' }), node('dd', {}, node('strong', { textContent: item.firstDay ? `${item.firstDay} to ${item.lastDay} ` : 'Coming soon' }), item.firstDay && days)),
            node('div', { className: 'instrument-actions' }, item.firstDay && download, about)));
}

/** A referencia para citar. */
export const instrumentCitation = ({ citation, citationUrl }) => node('p', {}, citation, citationUrl && ' ', citationUrl && outside(citationUrl, citationUrl));

/** A apresentacao na pagina Instruments, sem o nome, que e o titulo da secao. */
export function instrumentAbout(item) {
    const row = (title, value, link) => (value ? [node('dt', { textContent: title }), node('dd', {}, value, link ? ' ' : null, link)] : []);
    const paragraphs = (item.description || item.summary || '').split(/\n\s*\n/).filter(Boolean).map(text => node('p', { textContent: text.trim() }));
    const series = origin => cadenceList(item.resolutions.filter(({ group, label }) => group === SERIES && originOf(label) === origin));
    const map = item.mapUrl && outside('See on the map', item.mapUrl);
    return node('div', { className: 'telescopio-section' }, node('div', {},
        node('p', { className: 'subtitulo_telescopio', textContent: item.fullName || '' }),
        node('div', { className: 'telescopio_texto' }, ...paragraphs),
        node('dl', { className: 'facts' },
            ...row('Frequencies', item.frequency), ...row('Native resolutions', series('Native')), ...row('Derived resolutions', series('Derived')),
            ...row('Institution', item.institution), ...row('License', item.license),
            ...row('Location', item.location, map), ...row('Before using', item.dataNotes))),
        item.photoUrl && node('img', { src: item.photoUrl, alt: item.photoDescription || item.instrument }));
}
