import { call } from '../../core/api.js';
import { CLASSES, loadFlares, strength } from '../../core/flares.js';
import { plural } from '../../core/labels.js';
import { withQuery } from '../../core/routes.js';
import { addButton, badgeOf, byId, choiceOf, closeButton, dataTable, dialog, dialogError, failed, field, filters, inputOf, node, press, submit, text, toast, validate } from '../../core/ui.js';
import { PORTAL, askDelete, decide, listPage } from './common.js';

const ADMIN_FLARE_HELP = {
    title: 'How to register a flare', intro: 'The list that visitors see in Solar Flares and on the home page. You write the event, and the portal finds the files.',
    steps: ['Choose Add flare.', 'Type the date, the time and the class.', 'See which instruments have a file at that time. They come already marked.', 'Write a description, if it helps.', 'Save.'],
    items: [
        ['Which time do I use?', 'The peak of the flare, in UTC, from the GOES catalog.'],
        ['Which class?', 'The GOES class: a letter (A, B, C, M or X) and a number, such as X9.3.'],
        ['What does "1 of 2 files found" mean?', 'You marked two instruments, and the portal has a file of only one at that time. The other one appears by itself if the file arrives later. If the file is somewhere else, choose Edit and paste its link.'],
        ['The instrument is not marked', 'There is no file that covers that time. Check the time. If it is right, the day was not processed yet, or the telescope was not observing.']],
    tech: [['Where is it saved?', PORTAL('flares')], ['Which fields?', 'dateTime, classType, description, telescopes'], ['Where does the portal look for the files?', PORTAL('scientific_products')], ['How does it find the file?', 'DATA_START and DATA_END have to contain the time of the flare']],
    know: [['Do I need to look for the file?', 'No. The link is made by the portal, every time the page opens.'], ['Who updates the list?', 'Only the administrators. The pipeline does not create flares.']]
};

const COVERAGE = {
    COVERS: () => ['File found', 'badge-ok', 'The download is linked automatically.'],
    OUTSIDE: ({ start, end }) => ['Not at this time', 'badge-wait', `That day has data from ${start.slice(11, 16)} to ${end.slice(11, 16)} UTC.`],
    NONE: () => ['No file on this day', '', '']
};
const isTime = value => /^([01]\d|2[0-3]):[0-5]\d$/.test(value);

/** O que cada instrumento tem naquele momento. O que cobre ja vem marcado. O outro aceita um link escrito a mao. */
function coverageRow(item, flare) {
    const [label, style, about] = COVERAGE[item.status](item);
    const saved = flare?.files.find(file => file.instrument === item.instrument && file.manual)?.url || '';
    const box = node('input', { type: 'checkbox', name: 'instrumento', value: item.instrument, checked: flare ? flare.instruments.includes(item.instrument) : item.status === 'COVERS' });
    const manual = item.status !== 'COVERS' && node('input', { type: 'url', className: 'manual-link', placeholder: 'Link to the file (optional)', value: saved, hidden: !box.checked });
    if (manual) {
        manual.setAttribute('aria-label', `Link to the ${item.instrument} file`);
        box.addEventListener('change', () => { manual.hidden = !box.checked; });
    }
    return node('div', { className: 'coverage-row' }, node('label', {}, box, node('strong', { textContent: item.instrument }), badgeOf(label, style), node('small', { textContent: about })), manual);
}

function flareForm(flare, reload) {
    const [day, time] = flare ? flare.when.split(' ') : ['', ''];
    const boxes = node('div', { className: 'cobertura_pg' });
    let checked = '';       // o momento que as caixas mostram
    let isReady = false;    // as caixas ja respondem pelo momento digitado
    async function check() {
        const when = byId('dia').value && isTime(byId('hora').value) ? `${byId('dia').value}T${byId('hora').value}:00` : '';
        if (when === checked && boxes.children.length) return;
        checked = when;
        isReady = false;
        if (!when) { boxes.replaceChildren(text('Type the date and the time to see which instruments have data.', 'hint')); return; }
        boxes.replaceChildren(text('Looking for files...', 'hint'));
        try {
            const items = await call(withQuery('flares/coverage', { dateTime: when }));
            if (checked !== when) return;
            // Instrumento do flare que saiu do catalogo continua na lista, para nao se perder ao salvar.
            const lost = (flare?.instruments || []).filter(name => !items.some(({ instrument }) => instrument === name)).map(instrument => ({ instrument, status: 'NONE' }));
            boxes.replaceChildren(...[...items, ...lost].map(item => coverageRow(item, flare)));
            isReady = true;
        } catch (error) {
            if (checked !== when) return;
            boxes.replaceChildren(failed(error), press('Try again', () => { checked = null; check(); }));
        }
    }
    const send = event => {
        event.preventDefault();
        const number = byId('numero').value.replace(',', '.');
        if (!validate([['dia', byId('dia').value ? '' : 'Enter the date.'], ['hora', isTime(byId('hora').value) ? '' : 'Write the time as HH:MM, such as 18:05.'], ['numero', /^\d{1,2}(\.\d{1,2})?$/.test(number) ? '' : 'Write a number, such as 9.3.']])) return;
        // Sem as caixas, salvar apagaria os instrumentos do flare.
        if (!isReady) { dialogError('The files of that time were not checked yet. Wait, or choose Try again.'); return; }
        const chosen = [...boxes.querySelectorAll('.coverage-row')].filter(row => row.querySelector('[type=checkbox]').checked).map(row => ({ instrument: row.querySelector('[type=checkbox]').value, url: row.querySelector('[type=url]')?.value.trim() }));
        const body = { dateTime: `${byId('dia').value}T${byId('hora').value}:00`, classType: byId('classe').value + number, description: byId('descricao').value.trim(),
            telescopes: chosen.map(({ instrument }) => instrument).join(';'), files: chosen.filter(({ url }) => url), updatedAt: flare?.updatedAt };
        decide(event.submitter, () => (flare ? call(`flares/${flare.id}`, { method: 'PUT', body }) : call('flares', { method: 'POST', body })),
            async () => { await reload(); toast(flare ? 'Flare saved.' : 'Flare added. It is already on the portal.'); });
    };
    const save = submit('Save');
    save.setAttribute('form', 'form_flare');
    dialog(flare ? 'Edit flare' : 'Add flare', node('form', { id: 'form_flare', className: 'form', noValidate: true, onsubmit: send }, node('div', { className: 'fields' },
        field('Date (UTC)', inputOf('dia', { type: 'date', value: day, onchange: check }), { required: true, half: true, hint: 'YYYY-MM-DD' }), field('Time (UTC)', inputOf('hora', { value: time, placeholder: '18:05', maxLength: 5, oninput: check }), { required: true, half: true, hint: 'HH:MM, 24 hours' }),
        field('Class', choiceOf('classe', CLASSES, flare?.classType[0] || 'M'), { required: true, half: true, hint: 'The GOES letter' }), field('Number', inputOf('numero', { value: flare?.classType.slice(1) || '', inputMode: 'decimal' }), { required: true, half: true, hint: 'In X9.3, it is 9.3' })),
    node('fieldset', {}, node('legend', { textContent: 'Instruments that recorded the flare' }), boxes), field('Description', node('textarea', { id: 'descricao', rows: 2, value: flare?.description || '' }), { hint: 'Optional. Visitors read it.' })),
    save, closeButton('Cancel'));
    check();
}

function filesBadge({ files, instruments }) {
    return badgeOf(`${files.length} of ${plural(instruments.length, 'file')} found`, files.length === instruments.length ? 'badge-ok' : 'badge-wait');
}

const draw = (flares, reload) => {
    const list = node('div');
    const names = [...new Set(flares.flatMap(({ instruments }) => instruments))].sort();
    const remove = flare => askDelete(`the flare of ${flare.when}`, 'It leaves Solar Flares and the home page. The data files are not affected. This cannot be undone.',
        () => call(`flares/${flare.id}`, { method: 'DELETE' }), async () => { await reload(); toast('Flare deleted.'); });
    return [filters([
        { label: 'Date (UTC)', type: 'date', test: (flare, value) => flare.when.startsWith(value) }, { label: 'Class', options: CLASSES, test: (flare, value) => flare.classType.startsWith(value) },
        { label: 'Telescope', options: names, test: (flare, value) => flare.instruments.includes(value) }], test => list.replaceChildren(dataTable('Solar flares', [
        { text: 'Date and time (UTC)', value: ({ when }) => when }, { text: 'Class', value: strength, cell: ({ classType }) => classType }, { text: 'Telescopes', value: ({ instruments }) => instruments.join(', ') || '-' },
        { text: 'Files', value: ({ files }) => files.length, cell: filesBadge },
        { text: 'Actions', cell: flare => node('div', { className: 'actions' }, press('Edit', () => flareForm(flare, reload)), press('Delete', () => remove(flare), 'danger')) }], flares.filter(test), 'No flare found. Clear the filters to see all of them.', 0, -1))), list];
};

export default () => listPage('Solar flares', 'The flares that visitors see. You register the event, and the portal finds the files of that time.',
    { help: ADMIN_FLARE_HELP, action: reload => addButton('Add flare', () => flareForm(null, reload)) }, loadFlares, draw);
