import { call } from '../../core/api.js';
import { withQuery } from '../../core/routes.js';
import { busy, byId, card, choiceOf, dataTable, failed, heading, inputOf, node, pager, press, submit, text, withDates, withIcon } from '../../core/ui.js';
import { PORTAL } from './common.js';

/* So aqui a hora e a do Brasil, em qualquer computador. O resto do portal e em UTC, como o dado cientifico. */
const BRAZIL_TIME = new Intl.DateTimeFormat('sv-SE', { timeZone: 'America/Sao_Paulo', dateStyle: 'short', timeStyle: 'short' });
const FIELDS = ['who', 'action', 'object', 'contains', 'from', 'to'];
const AUDIT_HELP = {
    title: 'How to use the Audit trail', intro: 'Everything that an administrator changed in the portal, from the newest to the oldest. This page only shows: nothing here can be changed or erased.',
    steps: ['Choose the filters and Search.', 'Choose See changes to open the old and the new values.', 'To bring something back, copy the old value and save it again in its own page.'],
    items: [
        ['Who approved or rejected something?', 'Write approved or rejected in Contains. Then choose See changes, which shows the change, such as status from PENDING to APPROVED.'],
        ['Where does Contains look?', 'In the item, and in the names and the values, old and new, of the fields that changed.'],
        ['What are Action and Object?', 'The names that the database uses. Action is insert, update or delete. Object is the collection, such as flares or users.'],
        ['Why does a deleted user appear as update?', 'The portal keeps the account and marks it as deleted. See changes shows deleted from false to true.'],
        ['Why are there several lines for one thing that I did?', 'One line is one object in the database. Approving 12 maps at once makes 12 lines. Approving a request changes the request and creates the account.']],
    know: [
        ['Is the time in UTC?', 'No. When, From and To use the time of Brazil (Brasília). The dates inside See changes are in UTC, as the database keeps them.'],
        ['Can I see an old password?', 'No. The audit only shows that it changed. For a photo, it shows the size.'],
        ['What does not appear here?', 'What the pipeline sends, what visitors and researchers do, and changes made by hand in the database.'],
        ['How long is it kept?', 'Two years. Older lines are erased by the database.']],
    tech: [['Where is it saved?', PORTAL('admin_audit')], ['Does a new page need something to appear here?', 'No. The server follows every write that an administrator makes in the database.']]
};

const show = value => node('td', { textContent: value || 'empty', className: value ? '' : 'audit-empty' });

/** As partes do nome de um registro. A data perde o T e os milissegundos, para dar para ler. */
const partsOf = item => item.split(/, |\|/).map(part => part.replace(/T(\d\d:\d\d:\d\d)[.\d]*Z$/, ' $1'));

function details({ item, changes }) {
    const target = node('div', { className: 'audit-target' }, node('strong', { textContent: 'Item' }), node('p', {}, ...partsOf(item).map(part => node('span', { textContent: part }))));
    const table = node('table', { className: 'audit-changes' }, node('tr', {}, ...['Field', 'Old value', 'New value'].map(name => node('th', { scope: 'col', textContent: name }))),
        ...changes.map(({ field, oldValue, newValue }) => node('tr', {}, node('td', { textContent: field }), show(oldValue), show(newValue))));
    return node('tr', { className: 'audit-details' }, node('td', { colSpan: 6 }, target, table));
}

/** O antes e depois abre na linha de baixo. */
function changesLink(record) {
    const button = node('button', { type: 'button', className: 'audit-open', textContent: `See changes (${record.changes.length})`, title: record.changes.map(({ field }) => field).join(', '), onclick: () => {
        const row = button.closest('tr');
        const isOpen = row.classList.toggle('is-open');
        button.setAttribute('aria-expanded', String(isOpen));
        if (isOpen) row.after(details(record));
        else row.nextSibling.remove();
    } });
    button.setAttribute('aria-expanded', 'false');
    return button;
}

/** O principal em cima e o complemento pequeno embaixo. O que nao cabe fica no tooltip. */
const stacked = (main, more, title) => node('div', { className: 'audit-cell', title }, main, more && node('small', { textContent: more }));

function itemCell({ item }) {
    const [first, ...rest] = partsOf(item);
    return stacked(first, rest.join(', '), [first, ...rest].join(', '));
}

const columns = names => [
    { text: 'When (Brazil)', cell: ({ when }) => BRAZIL_TIME.format(new Date(when)) }, { text: 'Who', cell: ({ who }) => stacked(names[who] || who, names[who] && who, who) },
    { text: 'Action', cell: ({ action }) => action }, { text: 'Object', cell: ({ object }) => stacked(object, '', object) },
    { text: 'Item', cell: itemCell }, { text: 'Changes', cell: changesLink }];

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
    const choice = (name, values) => choiceOf(`audit_${name}`, [['', 'All'], ...values]);
    setTimeout(search);
    return card('', heading('Audit trail', { help: AUDIT_HELP }), text('Who changed what in the administration. Choose See changes to see the values before and after.', 'intro'),
        withDates(node('form', { className: 'filters', onsubmit: event => { event.preventDefault(); first(event.submitter); } },
            label('Who', choice('who', options.who.map(who => [who, names[who] || who]))), label('Action', choice('action', options.action)), label('Object', choice('object', options.object)),
            label('Contains', inputOf('audit_contains', { placeholder: 'approved' })),
            node('div', { className: 'filters-period' }, label('From', inputOf('audit_from', { type: 'date' })), label('To', inputOf('audit_to', { type: 'date' }))),
            node('div', { className: 'filters-actions' }, press('Clear', () => { FIELDS.forEach(name => { byId(`audit_${name}`).value = ''; }); first(); }, 'outline'), withIcon('search', submit('Search', ''))))), list);
}
