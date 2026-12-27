import { call } from '../core/api.js';
import { opensWhat, profileName } from '../core/profiles.js';
import { updateUser, user } from '../core/session.js';
import { card, heading, node, text } from '../core/ui.js';

export default async function render() {
    const person = await call(`users/${encodeURIComponent(user().username)}`);
    updateUser(person);
    const facts = [['Name', person.fullName], ['E-mail', person.email], ['Profile', profileName(person.profile.type)], ['What it opens', opensWhat(person.profile.type)]];
    return card('medium', heading('My profile'), node('dl', { className: 'facts' }, ...facts.flatMap(([name, value]) => [node('dt', { textContent: name }), node('dd', { textContent: value })])),
        text('To correct the name or the e-mail, write to support.', 'hint'));
}
