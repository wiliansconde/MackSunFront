import { call } from '../core/api.js';
import { emailError } from '../core/profiles.js';
import { card, field, heading, inputOf, link, node, text } from '../core/ui.js';
import { done, formOf, valueOf } from './account-form.js';

const TIPS = ['Look in the spam folder.', 'Check if this is the e-mail of your account.', 'Wait a few minutes and try again.'];

async function send() {
    const email = valueOf('email');
    await call('users/forgot-password', { method: 'PATCH', body: { email } });
    done('Check your e-mail', [text(`If ${email} has an account, a link to create a new password is on its way.`),
        node('div', { className: 'notice' }, node('strong', { textContent: 'Did it not arrive?' }), node('ul', { className: 'list' }, ...TIPS.map(item => node('li', { textContent: item }))))],
    link('Try again', 'forgot-password'), link('Contact support', 'contact'));
}

export default () => card('small', heading('Forgot password'), text('Enter the e-mail of your account. We send a link to create a new password.', 'intro'),
    formOf(() => [['email', emailError(valueOf('email'))]], send, 'Send the link', field('E-mail', inputOf('email', { type: 'email', autocomplete: 'email' }), { required: true })),
    node('div', { className: 'account-links' }, link('Back to log in', 'login')));
