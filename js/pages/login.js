import { call } from '../core/api.js';
import { urlOf } from '../core/routes.js';
import { pendingNotice, startSession, user } from '../core/session.js';
import { byId, card, field, heading, inputOf, link, node, text } from '../core/ui.js';
import { formOf, passwordField, valueOf } from './account-form.js';

const REMEMBERED = 'rememberedEmail';
const checks = () => [['email', valueOf('email') ? '' : 'Enter your e-mail.'], ['senha', byId('senha').value.trim() ? '' : 'Enter your password.']];

async function enter() {
    const email = valueOf('email');
    if (byId('lembrar').checked) localStorage.setItem(REMEMBERED, email);
    else localStorage.removeItem(REMEMBERED);
    const session = await call('auth/login', { method: 'POST', body: { username: email, password: byId('senha').value } })
        .catch(error => { throw new Error(error.status === 401 ? 'The e-mail or the password is wrong.' : error.message); });
    startSession(session);
    window.location.href = pendingNotice()?.returnTo || urlOf('download-data');
}

export default function render() {
    if (user()) {
        window.location.replace(urlOf('my-profile'));
        return null;
    }
    const message = pendingNotice(true)?.message;
    const email = localStorage.getItem(REMEMBERED) || '';
    return card('small', heading('Log in'), message && text(message, 'notice'), formOf(checks, enter, 'Log in',
        field('E-mail', inputOf('email', { type: 'email', autocomplete: 'username', value: email }), { required: true }), passwordField('senha', 'Password'),
        node('label', { className: 'check' }, node('input', { type: 'checkbox', id: 'lembrar', checked: Boolean(email) }), 'Remember my e-mail')),
    node('div', { className: 'account-links' }, link('I forgot my password', 'forgot-password'), link('Create account', 'register')));
}
