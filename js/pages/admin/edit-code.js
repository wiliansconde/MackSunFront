import { call } from '../../core/api.js';
import { instrumentsOf, loadCodes } from '../../core/codes.js';
import { go } from '../../core/routes.js';
import { user } from '../../core/session.js';
import { busy, byId, card, choiceOf, field, guardUnsaved, heading, inputOf, link, node, press, submit, text, validate } from '../../core/ui.js';
import { CODES_HELP } from './codes-help.js';

const FORMATS = ['FITS', 'CSV', 'FITS and PNG'];
const value = id => byId(id).value.trim();

export default async function render({ id }) {
    const [codes, instruments] = await Promise.all([loadCodes(), call('admin/instruments')]);
    const found = codes.find(code => code.id === id);
    const names = [...new Set([...instruments.map(({ instrument }) => instrument), ...(found ? instrumentsOf(found) : [])])];
    // Formato de um exemplo antigo que nao esta na lista continua valendo.
    const formats = [...new Set([...FORMATS, ...(found ? [found.format] : [])])];
    const preview = node('div', { className: 'code-view' });
    const problem = node('p', { className: 'notice notice-danger', role: 'alert', hidden: true });
    let isDirty = false;
    guardUnsaved(() => isDirty);
    const draw = () => preview.replaceChildren(node('h3', { textContent: value('titulo_codigo') || 'Title' }), text(value('texto_codigo')), node('pre', { textContent: byId('codigo').value || 'The code appears here.' }));
    const chosen = node('fieldset', { className: 'checks', id: 'instrumentos_codigo', tabIndex: -1 }, node('legend', {}, 'Instruments', node('b', { textContent: ' *' })),
        ...names.map(name => node('label', {}, node('input', { type: 'checkbox', name: 'instrumentos', value: name, checked: Boolean(found) && instrumentsOf(found).includes(name) }), name)), node('p', { className: 'field-error', id: 'instrumentos_codigo_erro', hidden: true }));
    const send = event => {
        event.preventDefault();
        const picked = [...document.querySelectorAll('[name=instrumentos]:checked')].map(box => box.value);
        if (!validate([['instrumentos_codigo', picked.length ? '' : 'Choose at least one instrument.'], ['titulo_codigo', value('titulo_codigo') ? '' : 'Write the title.'], ['codigo', value('codigo') ? '' : 'Paste the code.']])) return;
        const body = { instrument: picked.join(', '), format: value('formato_codigo'), title: value('titulo_codigo'), description: value('texto_codigo'), code: byId('codigo').value, author: found?.author || user().fullName, lastUpdated: found?.lastUpdated };
        problem.hidden = true;
        busy(event.submitter, async () => {
            await (found ? call(`wiki/${id}`, { method: 'PUT', body }) : call('wiki', { method: 'POST', body }));
            isDirty = false;
            sessionStorage.setItem('sessionNotice', JSON.stringify({ message: 'Example saved. It is already on the portal.' }));
            go('admin-codes');
        }, message => { problem.textContent = message; problem.hidden = false; });
    };
    setTimeout(draw);
    return card('', node('p', {}, link('Back to Code examples', 'admin-codes')), heading(found ? 'Edit code example' : 'Add code example', { help: CODES_HELP }),
        node('form', { className: 'form', noValidate: true, oninput: () => { isDirty = true; draw(); }, onsubmit: send }, chosen, node('div', { className: 'fields' },
            field('Title', inputOf('titulo_codigo', { value: found?.title || '', maxLength: 120 }), { required: true, half: true, hint: 'What the code does. Start with a verb.' }),
            field('Format', choiceOf('formato_codigo', formats, found?.format || 'FITS'), { required: true, half: true, hint: 'The file that the code opens.' })),
        field('Description', inputOf('texto_codigo', { value: found?.description || '', maxLength: 300 }), { hint: 'Optional. What to change before running it, for example.' }),
        field('Code', node('textarea', { id: 'codigo', rows: 16, spellcheck: false, value: found?.code || '' }), { required: true, hint: 'Run it on a real file before publishing.' }), node('h2', { textContent: 'Preview' }), preview, problem,
        node('div', { className: 'form-actions' }, press('Cancel', () => { isDirty = false; go('admin-codes'); }, 'outline'), submit('Save'))));
}
