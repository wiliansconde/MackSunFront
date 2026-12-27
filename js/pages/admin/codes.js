import { call } from '../../core/api.js';
import { instrumentsOf, loadCodes } from '../../core/codes.js';
import { go, withQuery } from '../../core/routes.js';
import { addButton, dataTable, filters, has, linkButton, node, press, toast } from '../../core/ui.js';
import { CODES_HELP } from './codes-help.js';
import { askDelete, listPage } from './common.js';

const draw = (codes, reload) => {
    const list = node('div');
    const remove = code => askDelete(`"${code.title}"`, 'Researchers no longer see it. This cannot be undone.', () => call(`wiki/${code.id}`, { method: 'DELETE' }), async () => { await reload(); toast('Example deleted.'); });
    return [filters([
        { label: 'Instrument', options: [...new Set(codes.flatMap(instrumentsOf))].sort(), test: (code, value) => instrumentsOf(code).includes(value) },
        { label: 'Format', options: [...new Set(codes.map(({ format }) => format))].sort(), test: (code, value) => code.format === value }, { label: 'Title', test: (code, value) => has(code.title, value) }], test => list.replaceChildren(dataTable('Code examples', [
        { text: 'Instrument', value: code => instrumentsOf(code).join(', ') }, { text: 'Title', value: ({ title }) => title }, { text: 'Format', value: ({ format }) => format },
        { text: 'Actions', cell: code => node('div', { className: 'actions' }, linkButton('Edit', withQuery('edit-code', { id: code.id })), press('Delete', () => remove(code), 'danger')) }], codes.filter(test), 'No example found. Clear the filters to see all of them.'))), list];
};

export default () => listPage('Code examples', 'The Python examples that researchers copy. They appear next to the data of each instrument.', { help: CODES_HELP, action: () => addButton('Add example', () => go('edit-code')) }, loadCodes, draw);
