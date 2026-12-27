import { call } from '../core/api.js';
import { updateToken } from '../core/session.js';
import { byId, card, heading, link, text } from '../core/ui.js';
import { done, formOf, newPasswordChecks, passwordField } from './account-form.js';

export default () => card('small', heading('Change password'), formOf(() => [['senha_atual', byId('senha_atual').value ? '' : 'Enter your current password.'], ...newPasswordChecks()], async () => {
    updateToken(await call('users/update-password', { method: 'PATCH', body: { currentPassword: byId('senha_atual').value, newPassword: byId('senha_nova').value } }));
    done('Password changed', [text('Use the new password the next time you log in. If your account was open in another computer, it was closed there.')], link('My profile', 'my-profile'));
}, 'Change password', passwordField('senha_atual', 'Current password'), passwordField('senha_nova', 'New password', { fresh: true }), passwordField('senha_repetida', 'Repeat the new password')));
