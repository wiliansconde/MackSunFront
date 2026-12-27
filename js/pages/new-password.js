import { call } from '../core/api.js';
import { byId, card, heading, link, linkButton, node, text } from '../core/ui.js';
import { done, formOf, newPasswordChecks, passwordField } from './account-form.js';

/** O codigo vem depois do # no link do e-mail, e sai do endereco assim que e lido. */
export default function render() {
    const code = window.location.hash.slice(1);
    history.replaceState(null, '', window.location.pathname);
    if (!code) {
        return card('small', heading('Create a new password'), text('Open the link that you received by e-mail. If it has expired, ask for a new one.'),
            node('div', { className: 'actions' }, linkButton('Ask for a link', 'forgot-password', 'primary'), link('Log in', 'login')));
    }
    return card('small', heading('Create a new password'), formOf(newPasswordChecks, async () => {
        await call('users/new-password', { method: 'PATCH', body: { code, password: byId('senha_nova').value } });
        done('Password created', [text('You can log in with the new password.')], linkButton('Log in', 'login', 'primary'));
    }, 'Save the password', passwordField('senha_nova', 'New password', { fresh: true }), passwordField('senha_repetida', 'Repeat the new password')),
    node('div', { className: 'account-links' }, link('Ask for a new link', 'forgot-password')));
}
