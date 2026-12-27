import { call } from '../core/api.js';
import { PROFILES, pickedProfile, profileChoice, profileName } from '../core/profiles.js';
import { updateUser, user } from '../core/session.js';
import { card, heading, link, linkButton, node, text } from '../core/ui.js';
import { NEXT, UPGRADE_HELP, done, formOf, justification, justificationError, nextSteps, valueOf } from './account-form.js';

const checks = () => [['perfil', pickedProfile() ? '' : 'Choose a profile.'], ['justificativa', justificationError()]];

async function send() {
    await call('profile-upgrades', { method: 'POST', body: { requestedProfile: pickedProfile(), justification: valueOf('justificativa') } });
    done('Request sent', [nextSteps(NEXT)], linkButton('Download data', 'download-data', 'primary'), link('My profile', 'my-profile'));
}

export default async function render() {
    const person = await call(`users/${encodeURIComponent(user().username)}`);
    updateUser(person);
    const above = PROFILES.slice(PROFILES.findIndex(([value]) => value === person.profile.type) + 1);
    if (!above.length) return card('medium', heading('Ask for another profile'), text('Administrator is already the highest profile.'));
    return card('medium', heading('Ask for another profile', { help: UPGRADE_HELP }), node('p', { className: 'intro' }, 'Your profile now: ', node('strong', { textContent: profileName(person.profile.type) }), '. Only the profiles above it are here.'),
        nextSteps([...NEXT, 'Your current access continues while you wait.']), formOf(checks, send, 'Send request', profileChoice(above), justification()));
}
