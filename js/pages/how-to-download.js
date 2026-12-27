import { loadInstruments } from '../core/api.js';
import { loadCodes } from '../core/codes.js';
import { originOf } from '../core/labels.js';
import { withQuery } from '../core/routes.js';
import { card, copyText, dataTable, heading, link, linkButton, node, press, text, withIndex } from '../core/ui.js';
import { DOWNLOAD_HELP, guideTable } from './download-help.js';

export default async function render() {
    const list = (...items) => node('ul', { className: 'list' }, ...items.map(item => node('li', {}, ...[].concat(item))));
    const strong = value => node('strong', { textContent: value });
    const steps = items => node('ol', { className: 'passos_pg' }, ...items.map(([title, ...content]) => node('li', {}, strong(title), node('p', {}, ...content))));
    const code = value => node('div', { className: 'code-block' }, press('Copy', () => copyText(value, 'Code copied.')), node('pre', { tabIndex: 0, textContent: value }));
    const example = (title, address, items) => node('div', { className: 'exemplo_pg' }, node('h3', { textContent: title }), node('ol', {}, ...items.map(item => node('li', { textContent: item }))), linkButton('Open this search', address));
    const [names, codes] = await Promise.all([loadInstruments(), loadCodes()]);
    const reader = codes.find(({ format }) => format === 'CSV')?.code;
    return card('', heading('How to download'), text('The whole sequence, from the choice of the data to the first plot. If you only need a reminder, use Help on the Download Data page.', 'intro'), withIndex([
        ['In six steps', steps([
            ['Open Download Data.', 'It is in the menu, on every page. ', link('Go there now', 'download-data'), '.'],
            ['Choose one resolution.', 'Each card is an instrument. If you are not sure, choose 1 s.'],
            ['Choose the days.', 'The text below the dates shows from when to when there is data.'],
            ['Choose the format.', 'FITS for research. CSV to open in any program.'],
            ['Choose Search.', 'The files appear below the form.'],
            ['Download.', 'One file at a time, all of them, or the list of addresses for a script.']])],
        ['The instruments', dataTable('Instruments', [{ text: 'Instrument', cell: item => link(item.instrument, withQuery('instruments', { instrument: item.instrument })) }, { text: 'Frequency', cell: ({ frequency }) => frequency }, { text: 'What it observes', cell: ({ summary }) => summary }, { text: 'Data from', cell: ({ firstDay }) => firstDay || 'Coming soon' }], names)],
        ['Choose the resolution', text('The resolution is the time between two values. The smaller it is, the more detail, and the larger the file.'), guideTable(),
            node('h3', { textContent: 'Native and Derived' }), list([strong('Native: '), 'what the telescope recorded, sample by sample.'], [strong('Derived: '), 'calculated by MackSun from the native data.']),
            text('How the derived data are calculated:'), list(...names.map(item => [item, item.resolutions.find(({ label }) => originOf(label) === 'Derived')]).filter(([, derived]) => derived).map(([item, derived]) => [strong(`${item.instrument}: `), `${derived.description.replace(/\.$/, '')}.`])),
            text('The same resolution can appear in both lines. In some years the telescope recorded it. In others, it was calculated.')],
        ['Locks and profiles', text('All data is free. The account only tells us who uses the data, and that supports the research.'),
            dataTable('What each profile opens', [{ text: 'Profile', cell: ([name]) => strong(name) }, { text: 'What it opens', cell: ([, opens]) => opens }, { text: 'Days per search', cell: ([, , days]) => days }], [['Visitor, without an account', '1 s, solar maps and metadata', '30'], ['Solar Physicist', 'Also 100 ms', '30'], ['CRAAM Researcher', 'All resolutions', '90']]),
            node('p', {}, link('Create an account', 'register'), ', or ', link('ask for another profile', 'request-upgrade'), ' if you already have one.')],
        ['Choose the days', list('The dates and the times are always in UTC.', 'The start and the end days are included.', 'Not every day has data. If there is none, the page suggests the nearest days.', ['To see all the days of an instrument, open ', link('Instruments', 'instruments'), ' and click a month in the calendar.'])],
        ['Choose the format', dataTable('Formats', [{ text: 'Format', cell: ([name]) => strong(name) }, { text: 'When to use', cell: ([, when]) => when }, { text: 'Where it exists', cell: ([, , where]) => where }], [
            ['FITS', 'Research. The standard of astronomy, with the units and the description of the instrument inside.', 'All resolutions and metadata'], ['CSV', 'A quick look, or a program that does not read FITS. The separator is the pipe (|).', '1 s and metadata'], ['FITS and PNG', 'Solar maps: the values of the image, and the picture ready to see.', 'Solar maps']]),
            node('p', {}, 'What is inside each file: ', link('Columns and file format', 'columns'), '.')],
        ['Download the files', list([strong('One file: '), 'choose its button in the last column.'], [strong('Download all: '), 'one file starts every 5 seconds. The browser may ask for permission to save several files. Say yes.'], [strong('Copy all URLs: '), 'copies the address of every file, one per line. It is the best way for many files.']),
            text('High resolutions have one file per hour, and not one per day.'), node('h3', { textContent: 'Many files, with Python' }), text('Paste the addresses in a file called urls.txt and run:'),
            code('from urllib.request import urlretrieve\n\nfor url in open("urls.txt").read().split():\n    urlretrieve(url, url.rsplit("/", 1)[1])')],
        ['Open the file', text('The files come in a ZIP. This example opens a 1 s CSV file in Python, without extracting it:'), ...(reader ? [code(reader)] : []), node('p', {}, 'More, including FITS and plots: ', link('Code examples', 'code-examples'), '.')],
        ['Examples', node('div', { className: 'exemplos_pg' },
            example('The X9.3 flare of 6 September 2017', 'download-data?instrument=SST&day=2017-09-06', ['SST, 1 s derived.', 'Start and end: 2017-09-06.', 'FITS, and Search. For more detail, repeat with a finer resolution.']),
            example('One day of POEMAS', 'download-data?instrument=POEMAS&day=2013-06-16', ['POEMAS, 1 s derived.', 'Start and end: 2013-06-16.', 'CSV, to open in any program.']),
            example('All the days of a month', 'instruments?instrument=POEMAS', ['Open Instruments and go to the instrument.', 'Click a month in the calendar.', 'The search opens with that period.']))],
        ['Common problems', ...[...DOWNLOAD_HELP.know, ['A value is empty in the file', 'There was no valid sample at that moment. MackSun does not invent values.'], ['I need something that is not here', 'Write to us, in Contact and Support, with the instrument, the period and what you need.']].map(([question, answer]) => node('details', { className: 'pergunta' }, node('summary', { textContent: question }), text(answer)))]
    ]));
}
