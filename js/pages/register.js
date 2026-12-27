import { call } from '../core/api.js';
import { PROFILES, emailError, pickedProfile, profileChoice } from '../core/profiles.js';
import { card, field, heading, inputOf, link, linkButton, node, text, validate } from '../core/ui.js';
import { NEXT, PROFILE_HELP, done, formOf, justification, justificationError, nextSteps, valueOf } from './account-form.js';

const checks = () => [['nome', valueOf('nome').length < 2 ? 'Enter your name.' : ''], ['email', emailError(valueOf('email'))], ['perfil', pickedProfile() ? '' : 'Choose a profile.'], ['justificativa', justificationError()]];

/** O campo do servidor e o da tela. */
const FIELDS = { name: 'nome', email: 'email', requestedProfile: 'perfil', justification: 'justificativa' };

async function send() {
    try {
        await call('access-requests', { method: 'POST', body: { name: valueOf('nome'), email: valueOf('email'), requestedProfile: pickedProfile(), justification: valueOf('justificativa') } });
    } catch (error) {
        if (!FIELDS[error.field]) throw error;
        validate([[FIELDS[error.field], error.message]]);
        return;
    }
    done('Request sent', [nextSteps(NEXT), text('While you wait, you can already use the open data.')], linkButton('Download data', 'download-data', 'primary'), link('Home', 'home'));
}

export default () => card('medium', heading('Create account', { help: PROFILE_HELP }), text('For the higher resolutions. The 1 s data, the solar maps and the metadata need no account.', 'intro'), nextSteps(NEXT),
    formOf(checks, send, 'Send the request', node('div', { className: 'fields' },
        field('Name', inputOf('nome', { autocomplete: 'name', maxLength: 100 }), { required: true, half: true, hint: 'Your full name, without numbers.' }),
        field('E-mail', inputOf('email', { type: 'email', autocomplete: 'email', maxLength: 254 }), { required: true, half: true, hint: 'Preferably the one of your institution.' })), profileChoice(PROFILES.slice(0, 2)), justification()),
    node('p', { className: 'intro' }, 'Do you already have an account? ', link('Log in', 'login'), '.'));
