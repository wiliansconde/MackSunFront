/*
 * How to download: dois prints da tela, com os blocos numerados, e a explicacao de cada numero ao lado.
 * Os prints e as posicoes dos blocos saem do atualiza_guia.py, que fica fora do site. Rodar quando a tela de Download Data mudar.
 */
import { loadInstruments } from '../core/api.js';
import { loadCodes } from '../core/codes.js';
import { originOf } from '../core/labels.js';
import { card, copyText, dataTable, heading, link, linkButton, node, press, text } from '../core/ui.js';
import { SCREENS } from './guide-screens.js';
import { DOWNLOAD_HELP, guideTable } from './download-help.js';

const PLACES = { 1: 'at-corner', 2: 'at-corner', 3: 'at-corner', 4: 'at-top', 5: 'at-bottom', 6: 'at-top', 7: 'at-top' };
const FILE_NAME = 'POEMAS_derived_1s_20130616_FITS_c145201646e7.fits.zip';
const NAME_PARTS = [['POEMAS', 'Instrument.'], ['derived_1s', 'Derived data, one value per second.'], ['20130616', 'Day, in UTC.'], ['FITS', 'Format.'], ['c145201646e7', 'Version of the file. It changes if the day is processed again.']];
const PROFILES = [['Visitor, without an account', '1 s, solar maps and metadata', '30'], ['Solar Physicist', 'Also 100 ms', '30'], ['CRAAM Researcher', 'All resolutions', '90']];
const MANY_FILES = 'from urllib.request import urlretrieve\n\nfor url in open("urls.txt").read().split():\n    urlretrieve(url, url.rsplit("/", 1)[1])';

const strong = value => node('strong', { textContent: value });
const list = (...items) => node('ul', { className: 'list' }, ...items.map(item => node('li', {}, ...[].concat(item))));
const code = value => node('div', { className: 'code-block' }, press('Copy', () => copyText(value, 'Code copied.')), node('pre', { tabIndex: 0, textContent: value }));
const number = value => node('span', { className: 'guide-number', textContent: value });

function figure({ file, width, height, marks }, alt) {
    return node('figure', { className: 'guide-figure' }, node('img', { src: `/assets/img/${file}`, alt, width, height }), ...Object.entries(marks).map(([step, [left, top, wide, high]]) => {
        const mark = node('span', { className: `guide-mark ${PLACES[step]}` }, number(step));
        mark.dataset.step = step;
        Object.assign(mark.style, { left: `${left}%`, top: `${top}%`, width: `${wide}%`, height: `${high}%` });
        return mark;
    }));
}

/** A explicacao de um numero. Com o mouse em cima, o bloco dele fica marcado no print. */
function step(value, title, ...content) {
    const mark = here => document.querySelector(`.guide-mark[data-step="${value}"]`).classList.toggle('is-here', here);
    return node('section', { className: 'guide-step', onmouseenter: () => mark(true), onmouseleave: () => mark(false) }, node('h3', {}, number(value), title), ...content);
}

const part = (side, title, ...steps) => node('div', { className: 'guide-part' }, node('div', {}, node('div', { className: 'guide-side' }, ...side)), node('div', { className: 'guide-text' }, node('h2', { textContent: title }), ...steps));
const answer = (question, ...content) => node('div', {}, node('h3', { textContent: question }), ...content.map(item => (typeof item === 'string' ? text(item) : item)));

const chooseTheData = () => part([figure(SCREENS.search, 'The Download Data page, with four numbered blocks: 1 instrument and resolution, 2 period, 3 format, 4 the Search button.')], 'Choose the data',
    step(1, 'Instrument and resolution', text('Each card is a telescope. The resolution is the time between two values: the smaller it is, the more detail, and the larger the file.'), guideTable(),
        list([strong('Native: '), 'what the telescope recorded, sample by sample.'], [strong('Derived: '), 'calculated by MackSun from the native data.'], [strong('Lock: '), 'this resolution needs an account or another profile. The data are still free.'])),
    step(2, 'Period', list(['The dates and the times are always in ', strong('UTC'), '. The start and the end days are included.'],
        ['The line below the dates shows the first and the last day with data. Not every day in between has data: ', link('see the days with data', 'instruments?part=days'), '.'],
        'Up to 30 days per search, or 90 with the CRAAM Researcher profile. For more, search again with the next period.')),
    step(3, 'Format', list([strong('FITS: '), 'the standard of astronomy. It keeps the units and the description of the instrument inside the file.'],
        [strong('CSV: '), 'text, for any program. The separator is the pipe (|). It exists only for 1 s and metadata.'],
        [strong('FITS and PNG: '), 'only for the solar maps. The values of the image, and the picture ready to see.'])),
    step(4, 'Search', text('The files appear below the form. If there is no data on those days, the page suggests the nearest ones.')));

const getTheFiles = () => part([figure(SCREENS.result, 'The result of a search, with three numbered blocks: 5 the buttons of one file, 6 Copy all URLs, 7 Download all.'),
    node('div', { className: 'guide-name' }, node('h3', { textContent: 'What the name of a file says' }), node('code', { textContent: FILE_NAME }),
        dataTable('Parts of the file name', [{ text: 'Part', cell: ([value]) => strong(value) }, { text: 'Meaning', cell: ([, meaning]) => meaning }], NAME_PARTS))], 'Get the files',
    step(5, 'One file', text('Each line is a file. Start and End are the first and the last record, and Records is how many there are.'),
        list('Choose the button with the format and the size. The file comes in a ZIP. The solar maps come without it.',
            ['High resolutions have one file ', strong('per hour'), '. Choose "Show" and the number of files, in the line of the day.'],
            [strong('From 10 ms'), ' says which native resolution the values were calculated from.'])),
    step(6, 'Copy all URLs', text('Copies the address of every file, one per line. It is the best way for many files. Paste them in a file called urls.txt and run this in Python:'), code(MANY_FILES)),
    step(7, 'Download all', text('One file starts every 5 seconds. Keep the page open. The browser may ask for permission to save several files: say yes.')));

const openTheFile = reader => [node('h2', { textContent: 'Open the file' }), node('div', { className: 'guide-open' },
    node('div', {}, text('This example opens a 1 s CSV in Python, without extracting the ZIP. The header of the file ends at the line #ITEMS, and the table comes after it.'),
        list(['What each column means, and its unit: ', link('Columns and file format', 'columns'), '.'], ['FITS and plots, on your computer or in Google Colab: ', link('Code examples', 'code-examples'), '.'])),
    reader ? code(reader) : link('Code examples', 'code-examples'))];

function questions(names) {
    const derived = names.map(item => [item.instrument, item.resolutions.find(({ label }) => originOf(label) === 'Derived')]).filter(([, found]) => found);
    return [node('h2', { textContent: 'Questions' }), node('div', { className: 'guide-answers' },
        answer('What does each profile open?', dataTable('What each profile opens', [{ text: 'Profile', cell: ([name]) => strong(name) }, { text: 'What it opens', cell: ([, opens]) => opens }, { text: 'Days', cell: ([, , days]) => days }], PROFILES),
            node('p', {}, link('Create an account', 'register'), ', or ', link('ask for another profile', 'request-upgrade'), '.')),
        answer('How are the derived data calculated?', list(...derived.map(([name, { description }]) => [strong(`${name}: `), `${description.replace(/\.$/, '')}.`]))),
        answer('Why is the same resolution in Native and in Derived?', 'In some years the telescope recorded it. In others, it was calculated.', 'The way each telescope records changed over the years, so each native resolution exists only in part of the dates.'),
        ...DOWNLOAD_HELP.know.map(([question, value]) => answer(question, value)),
        answer('A value is empty in the file', 'There was no valid sample at that moment. MackSun does not invent values.'),
        answer('How do I cite the data?', node('p', {}, 'Each telescope has its reference in ', link('Instruments', 'instruments'), ', with Copy citation and BibTeX.')),
        answer('I need something that is not here', node('p', {}, 'Write to us, in ', link('Contact and Support', 'contact'), ', with the instrument, the period and what you need.')))];
}

export default async function render() {
    const [names, codes] = await Promise.all([loadInstruments(), loadCodes()]);
    return card('', heading('How to download', { action: linkButton('Go to Download Data', 'download-data', 'primary') }),
        text('From the choice of the data to the file open on your computer. The numbers in the pictures are the numbers in the text.', 'intro'),
        chooseTheData(), getTheFiles(), ...openTheFile(codes.find(({ format }) => format === 'CSV')?.code), ...questions(names));
}
