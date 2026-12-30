import { call } from '../../core/api.js';
import { formatMoment } from '../../core/labels.js';
import { withQuery } from '../../core/routes.js';
import { badgeOf, busy, byId, card, choiceOf, dataTable, failed, heading, inputOf, node, pager, press, submit, text, withDates, withIcon } from '../../core/ui.js';
import { PORTAL } from './common.js';

const FIELDS = ['who', 'action', 'object', 'contains', 'from'];
const AUDIT_HELP = {
    title: 'How to use the Audit trail', intro: 'Everything that an administrator changed in the portal, from the newest to the oldest. This page only shows: nothing here can be changed or erased.',
    steps: ['Choose the filters and Search.', 'Choose what changed to open the old and the new values.', 'To bring something back, copy the old value and save it again in its own page.'],
    items: [
        ['Who approved or rejected something?', 'Write approved or rejected in Contains. The line shows the change, such as status: PENDING → APPROVED.'],
        ['What are Action and Object?', 'The names that the database uses. Action is insert, update or delete. Object is the collection, such as flares or users.'],
        ['Why does a deleted user appear as update?', 'The portal keeps the account and marks it as deleted. The line shows deleted: false → true.'],
        ['Why are there two lines for one thing that I did?', 'One line is one object in the database. Approving a request changes the request and creates the account.']],
    know: [
        ['Can I see an old password?', 'No. The audit only shows that it changed. For a photo, it shows the size.'],
        ['What does not appear here?', 'What the pipeline sends, what visitors and researchers do, and changes made by hand in the database.'],
        ['How long is it kept?', 'Two years. Older lines are erased by the database.']],
    tech: [['Where is it saved?', PORTAL('admin_audit')], ['Does a new page need something to appear here?', 'No. The server follows every write that an administrator makes in the database.']]
};

const show = value => node('td', { textContent: value || 'empty', className: value ? '' : 'audit-empty' });

function details({ items, changes }) {
    const table = node('table', { className: 'audit-changes' }, node('tr', {}, ...['Field', 'Old value', 'New value'].map(name => node('th', { scope: 'col', textContent: name }))),
        ...changes.map(({ field, oldValue, newValue }) => node('tr', {}, node('td', { textContent: field }), show(oldValue), show(newValue))));
    return node('tr', { className: 'audit-details' }, node('td', { colSpan: 6 }, items.length > 1 && node('p', { className: 'audit-items', textContent: items.join('\n') }), table));
}

/** A primeira mudanca, e quantas mais existem. O resto abre na linha de baixo. */
function summary(record) {
    const [{ field, oldValue, newValue }, ...others] = record.changes;
    const button = node('button', { type: 'button', className: 'audit-open', onclick: () => {
        const row = button.closest('tr');
        const isOpen = row.classList.toggle('is-open');
        button.setAttribute('aria-expanded', String(isOpen));
        if (isOpen) row.after(details(record));
        else row.nextSibling.remove();
    } }, node('span', { textContent: `${field}: ${oldValue || 'empty'} → ${newValue || 'empty'}` }), others.length > 0 && node('b', { textContent: `+${others.length}` }));
    button.title = record.changes.map(change => change.field).join(', ');
    button.setAttribute('aria-expanded', 'false');
    return button;
}

const columns = names => [
    { text: 'When (UTC)', cell: ({ when }) => formatMoment(when) }, { text: 'Who', cell: ({ who }) => node('div', { className: 'audit-who', title: who }, names[who] || who, names[who] && node('small', { textContent: who })) },
    { text: 'Action', cell: ({ action }) => badgeOf(action) }, { text: 'Object', cell: ({ object }) => object.replaceAll('_', '_\u200b') },
    { text: 'Item', cell: ({ items }) => node('div', { className: 'audit-item', title: items.join('\n') }, node('span', { textContent: items[0] }), items.length > 1 && node('b', { textContent: `+${items.length - 1}` })) }, { text: 'What changed', cell: summary }];

/** As opcoes dos filtros vem dos registros: uma colecao nova aparece sozinha. */
export default async function render() {
    const [options, users] = await Promise.all([call('admin/audit/options'), call('users')]);
    const names = Object.fromEntries(users.map(({ username, fullName }) => [username, fullName]));
    const list = node('div', { className: 'audit' });
    let page = 0;
    async function load() {
        const found = await call(withQuery('admin/audit', { ...Object.fromEntries(FIELDS.map(name => [name, byId(`audit_${name}`).value.trim()])), page: String(page) }));
        list.replaceChildren(...[dataTable('Audit trail', columns(names), found.content, 'Nothing found. Clear the filters to see everything.'),
            pager(page, found.totalPages, target => { page = target; search(); })].filter(Boolean));
    }
    const search = button => busy(button, load, message => list.replaceChildren(failed(new Error(message))));
    const first = button => { page = 0; search(button); };
    const label = (name, control) => node('label', {}, name, control);
    const choice = name => choiceOf(`audit_${name}`, [['', 'All'], ...options[name]]);
    setTimeout(search);
    return card('', heading('Audit trail', { help: AUDIT_HELP }), text('Who changed what in the administration. Choose what changed to see the values before and after.', 'intro'),
        withDates(node('form', { className: 'filters', onsubmit: event => { event.preventDefault(); first(event.submitter); } },
            label('Who', choiceOf('audit_who', [['', 'All'], ...options.who.map(who => [who, names[who] || who])])), label('Action', choice('action')), label('Object', choice('object')),
            label('Contains', inputOf('audit_contains', { placeholder: 'approved' })), label('From', inputOf('audit_from', { type: 'date' })),
            node('div', { className: 'filters-actions' }, press('Clear', () => { FIELDS.forEach(name => { byId(`audit_${name}`).value = ''; }); first(); }, 'outline'), withIcon('search', submit('Search', ''))))), list);
}
