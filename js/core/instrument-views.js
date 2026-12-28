/* Como o cadastro de um instrumento aparece nas paginas. A previa da administracao usa as mesmas funcoes. */
import { SERIES, cadenceList, originOf, plural } from './labels.js';
import { urlOf, withQuery } from './routes.js';
import { link, linkButton, node, outside } from './ui.js';

const CHART_FROM = 100;      // com menos dias que isso, as barras quase nao aparecem
const DAYS_PAGE = (instrument, year) => withQuery('instruments', { instrument, part: 'days', year });

/** As datas de um instrumento: [rotulo, valor]. Sem valor, a linha nao aparece. */
const dates = rows => node('dl', { className: 'instrument-dates' }, ...rows.filter(([, value]) => value).flatMap(([name, value]) => [node('dt', { textContent: `${name}:` }), node('dd', {}, value)]));

/** Os anos escritos embaixo das barras: todos, se couberem. Se nao, o primeiro, o ultimo e os multiplos de 5 longe deles. */
const isWritten = (year, first, last) => last - first < 8 || year === first || year === last || (year % 5 === 0 && year - first > 2 && last - year > 2);

/** Dias com dado em cada ano, do primeiro ao ultimo. A altura toda vale um ano inteiro, para comparar os instrumentos. */
function yearsChart({ instrument, daysPerYear }) {
    const days = new Map(daysPerYear.map(item => [item.year, item.days]));
    const first = daysPerYear[0].year;
    const last = daysPerYear.at(-1).year;
    const years = Array.from({ length: last - first + 1 }, (_, index) => first + index);
    const reading = node('strong');
    const bar = year => {
        const total = days.get(year) || 0;
        const say = value => () => { reading.textContent = value; };
        const area = node(total ? 'a' : 'span', { className: 'years-bar', onmouseenter: say(`${year}: ${total ? plural(total, 'day') : 'no data'}`), onmouseleave: say('') }, total > 0 && node('i'));
        if (total) {
            area.href = urlOf(DAYS_PAGE(instrument, year));
            area.tabIndex = -1;
            area.firstChild.style.height = `${Math.max(3, Math.min(100, total / 3.65))}%`;
        }
        return node('li', { className: 'years-item' }, area, isWritten(year, first, last) && node('span', { className: 'years-name', textContent: year }));
    };
    const drawing = node('ul', { className: `years-bars ${years.length > 12 ? 'is-long' : ''}` }, ...years.map(bar));
    drawing.setAttribute('aria-hidden', 'true');       // quem ouve a tela recebe a frase
    const chart = node('div', { className: 'years' }, node('p', {}, 'Days with data per year', reading),
        node('p', { className: 'sr-only', textContent: daysPerYear.map(item => `${item.year}: ${plural(item.days, 'day')}`).join(', ') }), drawing);
    chart.style.setProperty('--years', years.length);
    return chart;
}

/** O cartao da pagina inicial: o que e o instrumento, que dados ele tem e para onde ir. */
export function instrumentCard(item) {
    const { instrument, firstDay, lastDay, daysPerYear = [] } = item;
    const named = (element, name) => { element.setAttribute('aria-label', name); return element; };
    const hasChart = daysPerYear.reduce((sum, { days }) => sum + days, 0) >= CHART_FROM;
    const series = cadenceList(item.resolutions.filter(({ group }) => group === SERIES)).replace(/(\d) (?=m?s)/g, '$1\u00a0');
    return node('article', { className: 'instrument-card' },
        item.photoUrl && node('img', { className: 'instrument-photo', src: item.photoUrl, alt: item.photoDescription || instrument }),
        node('div', { className: 'instrument-about' },
            node('h3', { textContent: instrument }),
            node('p', { textContent: item.summary || 'No summary yet.' }),
            node('dl', { className: 'instrument-facts' },
                node('dt', { textContent: 'Frequencies' }), node('dd', { textContent: item.frequency || '-' }),
                node('dt', { textContent: 'Resolutions' }), node('dd', { textContent: series || '-' })),
            node('div', { className: 'instrument-actions' },
                firstDay && named(linkButton('Download data', withQuery('download-data', { instrument })), `Download ${instrument} data`),
                firstDay && named(linkButton('See days with data', DAYS_PAGE(instrument), 'outline'), `See days with ${instrument} data`),
                link(`About ${instrument}`, withQuery('instruments', { instrument })))),
        node('div', { className: 'instrument-data' }, hasChart && yearsChart(item),
            firstDay ? dates([['Observations from', !hasChart && `${firstDay} to ${lastDay}`], ['Last observation date', named(link(lastDay, withQuery('download-data', { instrument, day: lastDay, until: lastDay })), `Download ${instrument} data of ${lastDay}`)], ['Last portal update', item.lastProcessedOn]])
                : node('p', { className: 'hint', textContent: 'Coming soon' })));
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
