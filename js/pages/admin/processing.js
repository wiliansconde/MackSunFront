import { call } from '../../core/api.js';
import { formatMoment } from '../../core/labels.js';
import { withQuery } from '../../core/routes.js';
import { badgeOf, busy, byId, card, choiceOf, closeButton, dataTable, dialog, failed, heading, inputOf, node, press, submit, text, withDates, withIcon } from '../../core/ui.js';
import { PORTAL } from './common.js';

const MAX_ROWS = 1000;      // o limite do back
const STEP_STATUS = { PENDING: ['Waiting', 'badge-wait'], IN_PROCESSING: ['In progress', 'badge-wait'], COMPLETED: ['Completed', 'badge-ok'], IGNORED: ['Not used', ''], FAILED: ['Failed', 'badge-error'] };
const statusOf = status => STEP_STATUS[status] || [status, ''];
const HISTORY_HELP = {
    title: 'How to read the history', intro: 'What happened to each original file of the telescopes. This page only shows: nothing here changes the pipeline.',
    itemsTitle: 'What each status means', items: [
        ['Completed', 'The file was read and saved in the database. Nothing to do.'], ['Waiting', 'JOB 01 found the file, and JOB 02 has not read it yet. Nothing to do.'],
        ['In progress', 'JOB 02 is reading it now. If it stays like this for a long time, the reading was interrupted. Tell whoever takes care of the pipeline.'],
        ['Not used', 'The file has no data that the pipeline uses. It is not an error.'], ['Failed', ['The file was not read. Choose See history and read the last line.', 'If the file is damaged or incomplete, it has to be copied again. Then, whoever takes care of the pipeline puts it back in the queue.']]],
    tech: [['Who writes it?', 'JOB 01 and JOB 02'], ['Who sends it?', 'JOB 06, job_06_sync_processed_file_trace_to_cloud'], ['Where is it saved?', PORTAL('processed_file_trace')], ['Which fields?', 'FILEPATH, USER, STATUS, ACTIONS, CREATED_TIMESTAMP, LAST_UPDATED_TIMESTAMP'], ['How often is it updated?', 'Every time JOB 06 runs'], ['How is a file tried again?', 'JOB 02 with --retry failed or --retry interrupted']],
    know: [['A day is missing in the calendar', 'Look for the files of that day here. If they are Completed, the day was read, and the files for download were not generated or not sent yet.'], ['Can I try again from here?', 'No. It is done in the pipeline.']]
};

const fileName = path => path.split(/[\\/]/).at(-1);

function seeHistory({ filePath, status, actions }) {
    dialog(fileName(filePath), [node('p', {}, badgeOf(...statusOf(status))), text(filePath, 'hint'),
        node('ol', { className: 'historia' }, ...(actions || []).map(({ createdOn, action }) => node('li', {}, node('time', { textContent: formatMoment(createdOn) }), action))),
        status === 'FAILED' && node('p', { className: 'notice' }, node('strong', { textContent: 'What to do: ' }), 'copy the file again and tell whoever takes care of the pipeline.')].filter(Boolean), closeButton());
}

/** O back filtra, porque sao dezenas de milhares de arquivos. */
export default function render() {
    const list = node('div');
    async function load() {
        const rows = await call(withQuery('traces', { filePath: byId('historia_arquivo').value.trim(), status: byId('historia_status').value, updatedAfter: byId('historia_inicio').value }));
        list.replaceChildren(...[rows.length === MAX_ROWS && text(`Only the ${MAX_ROWS} most recent files are here. Use the filters to find the others.`, 'hint'), dataTable('Processing history', [
            { text: 'Last update (UTC)', value: ({ lastUpdatedTimestamp }) => formatMoment(lastUpdatedTimestamp) }, { text: 'File', value: ({ filePath }) => fileName(filePath), cell: ({ filePath }) => node('span', { textContent: fileName(filePath), title: filePath }) },
            { text: 'Status', value: ({ status }) => statusOf(status)[0], cell: ({ status }) => badgeOf(...statusOf(status)) },
            { text: 'History', cell: row => press('See history', () => seeHistory(row)) }], rows, 'No file found. Clear the filters to see all of them.', 0, -1)].filter(Boolean));
    }
    const search = button => busy(button, load, message => list.replaceChildren(failed(new Error(message))));
    const label = (name, control) => node('label', {}, name, control);
    setTimeout(search);
    return card('', heading('Processing history', { help: HISTORY_HELP }), text('What happened to each original file, from the telescope to the database. Use it to find out why a day is missing.', 'intro'),
        withDates(node('form', { className: 'filters', onsubmit: event => { event.preventDefault(); search(event.submitter); } }, label('File', inputOf('historia_arquivo')),
            label('Status', choiceOf('historia_status', [['', 'All'], ...Object.entries(STEP_STATUS).map(([value, [name]]) => [value, name])])), label('Updated from', inputOf('historia_inicio', { type: 'date' })),
            node('div', { className: 'filters-actions' }, press('Clear', () => { ['historia_arquivo', 'historia_status', 'historia_inicio'].forEach(id => { byId(id).value = ''; }); search(); }, 'outline'), withIcon('search', submit('Search', ''))))), list);
}
