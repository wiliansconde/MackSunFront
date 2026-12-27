import { loadInstruments } from '../core/api.js';
import { calendarOf } from '../core/calendar.js';
import { instrumentAbout, instrumentCitation } from '../core/instrument-views.js';
import { hasPage, withQuery } from '../core/routes.js';
import { byId, card, copyText, heading, link, linkButton, node, press, subpart, text, toast, withIndex } from '../core/ui.js';

const INSTRUMENTS_HELP = {
    title: 'How to read this page', intro: 'Each telescope has the same parts: about, how to cite, the days with data, and its files.',
    items: [
        ['How do I read the calendar?', ['Each square is a month, and the number is how many days have data. The darker the square, the more days.', 'Click a month to open Download Data with that period.']],
        ['Native or derived resolutions?', ['Native is what the telescope recorded, sample by sample.', 'Derived is calculated by MackSun from the native data, in smaller files.']],
        ['What is "Before using"?', 'What you need to know to interpret the values, such as the calibration already applied. Read it before you compare instruments.'],
        ['How do I cite the data?', 'Choose Copy citation to paste it in your text, or Download BibTeX for LaTeX and reference managers.']],
    know: [['How often do the days change?', 'Every time new files are sent to the portal. The first and the last day are above the calendar.'], ['A month is empty', 'There is no data of that month on the portal. If you need it, write to us.']]
};

function saveFile(name, content) {
    const anchor = node('a', { href: URL.createObjectURL(new Blob([content], { type: 'text/plain' })), download: name });
    anchor.click();
    toast(`${name} saved.`);
}

/** Descricao do conjunto de dados para os buscadores. So de instrumento com dado publicado. */
function dataset(item) {
    const url = `https://www.macksun.org/pages/wiki/telescopios.html?instrument=${encodeURIComponent(item.instrument)}`;
    return {
        '@context': 'https://schema.org', '@type': 'Dataset',
        name: `${item.instrument} solar data${item.frequency ? ` at ${item.frequency}` : ''}`,
        description: `${item.fullName}. ${item.summary}`,
        url,
        creator: item.institution ? { '@type': 'Organization', name: item.institution } : undefined,
        includedInDataCatalog: { '@type': 'DataCatalog', '@id': 'https://www.macksun.org/#catalog', name: 'MackSun Solar Data Portal', url: 'https://www.macksun.org/' },
        isAccessibleForFree: true,
        license: item.license || undefined,
        citation: item.citation || undefined,
        temporalCoverage: `${item.firstDay}/${item.lastDay}`,
        spatialCoverage: item.location ? { '@type': 'Place', name: item.location } : undefined
    };
}

const daysOf = instrument => `dias_${instrument}`;

/** Leva ao lugar pedido no link. Os calendarios chegam depois e empurram a pagina: ela volta ao lugar ate a pessoa mexer. */
function goTo(id) {
    const watcher = new ResizeObserver(() => byId(id).scrollIntoView());
    setTimeout(() => watcher.observe(document.querySelector('main')));
    ['wheel', 'touchstart', 'pointerdown', 'keydown'].forEach(name => window.addEventListener(name, () => watcher.disconnect(), { once: true, passive: true }));
}

const columnsOf = instrument => withQuery('columns', { instrument, from: 'instruments' });
const downloadOf = instrument => withQuery('download-data', { instrument });

/** As mesmas partes para todos os instrumentos. A que nao tem conteudo nao aparece. */
function section(item) {
    const { instrument, citation, citationUrl, bibtex } = item;
    const dataset = `${instrument.toLowerCase()}-dataset`;
    return [instrument,
        subpart(`sobre_${instrument}`, 'About', [instrumentAbout(item)]),
        citation && subpart(`citar_${instrument}`, 'How to cite', [instrumentCitation(item),
            node('div', { className: 'actions' }, press('Copy citation', () => copyText(`${citation} ${citationUrl || ''}`.trim(), 'Citation copied.')), bibtex && press('Download BibTeX', () => saveFile(`${instrument}.bib`, bibtex)))]),
        subpart(daysOf(instrument), 'Days with data', [calendarOf(instrument)]),
        item.firstDay && subpart(`arquivos_${instrument}`, 'Files', [text('Search the data by period, or see what each column of the files means.'),
            node('div', { className: 'actions' }, linkButton(`Download ${instrument} data`, downloadOf(instrument)), linkButton('Columns of the files', columnsOf(instrument)), hasPage(dataset) && linkButton(`About the ${instrument} dataset`, withQuery(dataset, { instrument, from: 'instruments' })))], false)];
}

/** No menu, os atalhos que abrem outra pagina. */
const shortcuts = ({ instrument, firstDay }) => (firstDay ? [link('Columns of the files', columnsOf(instrument), 'is-sub'), link('Download data', downloadOf(instrument), 'is-sub')] : []);

/** part=days leva ao calendario do instrumento. */
export default async function render({ instrument, part }) {
    const items = await loadInstruments();
    document.head.append(node('script', { type: 'application/ld+json', textContent: JSON.stringify(items.filter(({ firstDay }) => firstDay).map(dataset)) }));
    const hash = decodeURIComponent(window.location.hash.slice(1));
    const wanted = instrument || hash.replace(/-days$/, '');
    const days = part === 'days' || hash.endsWith('-days');
    const place = items.findIndex(item => item.instrument.toLowerCase() === wanted.toLowerCase());
    if (days && items.length) goTo(daysOf(items[Math.max(0, place)].instrument));
    else if (place > 0) goTo(`parte_${place}`);
    return card('', heading('Instruments', { help: INSTRUMENTS_HELP }), text('What each telescope observes, how to use and cite its data, and the days available.', 'intro'), withIndex(items.map(section), index => shortcuts(items[index])));
}
