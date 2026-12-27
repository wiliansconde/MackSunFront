import { call } from '../../core/api.js';
import { formatMoment } from '../../core/labels.js';
import { PROFILES, emailError, pickedProfile, profileChoice, profileName } from '../../core/profiles.js';
import { user as me } from '../../core/session.js';
import { addButton, badgeOf, busy, byId, closeButton, dataTable, dialog, field, filters, has, inputOf, node, press, submit, toast, validate, withEmail } from '../../core/ui.js';
import { PORTAL, askDelete, decide, listPage } from './common.js';

const USERS_HELP = {
    title: 'How to manage users', intro: 'Everyone who has an account. Most of them come from Access requests, and you only add someone here in special cases.',
    items: [
        ['What does each profile open?', PROFILES.map(([, name, opens]) => `${name}: ${opens}`)],
        ['When do I use Add user?', 'When someone of the team needs an account and did not send a request. The person receives a link by e-mail and creates the password. You never see it.'],
        ['When do I use Send password link?', 'When the person cannot enter and "I forgot my password" did not help.'],
        ['What does Delete do?', 'The person loses the access at once. The name stays on the list as Deleted, with who deleted it and when.']],
    tech: [['Where is it saved?', PORTAL('users')], ['Which fields?', 'fullName, email, profile, active, deleted'], ['How is the password saved?', 'Saved only as a hash. Nobody can read it.']],
    know: [['Can I delete myself?', 'Ask another administrator. The portal should always have at least two.'], ['How do I change a profile?', 'Choose Edit. The person sees the change in the next search, without entering again.']]
};

const pathOf = ({ username }) => `users/${encodeURIComponent(username)}`;

function userForm(user, reload) {
    const send = event => {
        event.preventDefault();
        const checks = [['nome', byId('nome').value.trim() ? '' : 'Enter the name.'], ...(user ? [] : [['email', emailError(byId('email').value.trim())]]), ['perfil', pickedProfile() ? '' : 'Choose a profile.']];
        if (!validate(checks)) return;
        const body = { fullName: byId('nome').value.trim(), email: user ? user.email : byId('email').value.trim(), profileType: pickedProfile(), updatedAt: user?.updatedAt };
        decide(event.submitter, () => (user ? call(pathOf(user), { method: 'PUT', body }) : call('users', { method: 'POST', body })),
            async result => { await reload(); toast(user ? 'User saved.' : withEmail('User added.', result, 'Choose Send password link.')); });
    };
    const save = submit(user ? 'Save' : 'Add user');
    save.setAttribute('form', 'form_usuario');
    dialog(user ? 'Edit user' : 'Add user', node('form', { className: 'form', id: 'form_usuario', noValidate: true, onsubmit: send },
        field('Name', inputOf('nome', { value: user?.fullName || '' }), { required: true }),
        user ? node('p', { className: 'hint', textContent: `E-mail: ${user.email}. It cannot be changed.` }) : field('E-mail', inputOf('email', { type: 'email' }), { required: true, hint: 'The person receives a link here to create the password.' }),
        profileChoice(PROFILES)), save, closeButton('Cancel'));
    const current = user && document.querySelector(`[name=perfil][value=${user.profile?.type}]`);
    if (current) current.checked = true;
}

const sendLink = (user, button) => busy(button, async () => { await call(`${pathOf(user)}/password-link`, { method: 'POST' }); toast(`Link sent to ${user.email}.`); });

function actions(user, reload) {
    if (user.deleted) return '-';
    return node('div', { className: 'actions' }, press('Edit', () => userForm(user, reload)), press('Send password link', event => sendLink(user, event.target)),
        user.username !== me().username && press('Delete', () => askDelete(user.fullName, 'The person loses the access at once. The name stays on the list as Deleted.',
            () => call(pathOf(user), { method: 'DELETE' }), async () => { await reload(); toast('User deleted.'); }), 'danger'));
}

const draw = (users, reload) => {
    const list = node('div');
    return [filters([
        { label: 'Name', test: (user, value) => has(user.fullName || '', value) }, { label: 'E-mail', test: (user, value) => has(user.email || '', value) },
        { label: 'Profile', options: PROFILES.map(([value, name]) => [value, name]), test: (user, value) => user.profile?.type === value },
        { label: 'Status', options: ['Active', 'Deleted'], value: 'Active', test: (user, value) => user.deleted === (value === 'Deleted') }], test => list.replaceChildren(dataTable('Users', [
        { text: 'Name and e-mail', value: ({ fullName }) => fullName || '-', cell: ({ fullName, email }) => [fullName || '-', node('small', { textContent: email })] }, { text: 'Profile', value: ({ profile }) => profileName(profile?.type) },
        { text: 'Status', value: ({ deleted }) => (deleted ? 'Deleted' : 'Active'), cell: ({ deleted }) => badgeOf(deleted ? 'Deleted' : 'Active', deleted ? 'badge-error' : 'badge-ok') },
        { text: 'Last change', value: ({ updatedAt }) => updatedAt || '', cell: ({ updatedAt, updatedBy }) => [formatMoment(updatedAt).slice(0, 10), updatedBy ? node('small', { textContent: ` by ${updatedBy}` }) : ''] },
        { text: 'Actions', cell: user => actions(user, reload) }], users.filter(test), 'No user found. Clear the filters to see all of them.'))), list];
};

export default () => listPage('Users', 'Who has an account, and what each person can open.', { help: USERS_HELP, action: reload => addButton('Add user', () => userForm(null, reload)) }, () => call('users'), draw);
