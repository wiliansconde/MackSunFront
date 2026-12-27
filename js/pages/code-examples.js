import { loadInstruments } from '../core/api.js';
import { instrumentsOf, loadCodes } from '../core/codes.js';
import { answer, card, copyText, dataTable, filters, has, heading, link, node, part, press, text } from '../core/ui.js';

const STEPS = ['Download a file in Download Data. The example opens it without extracting the ZIP.', 'Choose the example of the same instrument and format.', 'Choose Copy, and paste it in your program or in Google Colab.', 'Change the name of the file in the code to the name of yours, and run it.'];

const using = () => part('How to use an example', node('ol', { className: 'guide-steps' }, ...STEPS.map(step => node('li', { textContent: step }))), node('div', { className: 'guide-answers' },
    answer('What do I need to install?', 'Python and the libraries of the import lines, at the top of the code. In Google Colab, most of them are already there.'),
    answer('In Google Colab', 'Open a new notebook, send your file in the Files panel, paste the code and run it.'),
    answer('File not found', 'The name in the code is different from the name of your file, or the file is in another folder.'),
    answer('A column does not exist', node('p', {}, 'The example is of another instrument or resolution. See the names in ', link('Columns and file format', 'columns'), '.'))));

export default async function render() {
    const [items, all] = await Promise.all([loadInstruments(), loadCodes()]);
    const list = node('div');
    const view = node('div', { className: 'code-view' });
    const show = item => view.replaceChildren(node('div', { className: 'page-head' }, node('h2', { textContent: `${instrumentsOf(item).join(', ')}: ${item.title}` }), node('div', { className: 'page-head-actions' }, press('Copy code', () => copyText(item.code, 'Code copied.')), press('Close', () => view.replaceChildren(), 'outline'))),
        ...[item.description && text(item.description)].filter(Boolean), node('pre', { tabIndex: 0, textContent: item.code }));
    return card('', heading('Code examples'), text('Python examples to open and plot the files. They run on your computer or in Google Colab.', 'intro'),
        filters([
            { label: 'Instrument', options: items.map(({ instrument }) => instrument), test: (item, value) => instrumentsOf(item).includes(value) },
            { label: 'Format', options: [...new Set(all.map(({ format }) => format))], test: (item, value) => item.format === value },
            { label: 'Example', test: (item, value) => has(item.title, value) }], test => { view.replaceChildren(); list.replaceChildren(dataTable('Code examples', [
            { text: 'Instrument', value: item => instrumentsOf(item).join(', ') }, { text: 'Example', value: ({ title }) => title }, { text: 'Format', value: ({ format }) => format },
            { text: 'Code', cell: item => node('div', { className: 'actions' }, press('Show', () => { show(item); view.scrollIntoView({ block: 'nearest' }); }), press('Copy', () => copyText(item.code, 'Code copied.'))) }], all.filter(test), 'No example found. Clear the filters to see all of them.')); }),
        node('div', { className: 'scroll-list' }, list), view, using());
}
