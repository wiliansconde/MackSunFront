/* O que as paginas de conta tem em comum. */
import { PROFILES } from '../core/profiles.js';
import { busy, byId, card, field, inputOf, node, press, submit, validate } from '../core/ui.js';

const MIN_PASSWORD = 4;         // o mesmo do PasswordService, no back
const PASSWORD_RULE = `At least ${MIN_PASSWORD} characters. A longer one is safer.`;
export function passwordField(id, label, { fresh } = {}) {
    const input = inputOf(id, { type: 'password', autocomplete: fresh ? 'new-password' : 'current-password' });
    const box = field(label, input, { required: true, hint: fresh && PASSWORD_RULE });
    const show = press('Show', () => { const hidden = input.type === 'password'; input.type = hidden ? 'text' : 'password'; show.textContent = hidden ? 'Hide' : 'Show'; show.setAttribute('aria-pressed', String(hidden)); });
    show.setAttribute('aria-label', `Show the text of: ${label}`);
    const line = node('div', { className: 'password' });
    input.replaceWith(line);
    line.append(input, show);
    return box;
}
export const passwordError = value => (!value.trim() ? 'Enter a password.' : value.length < MIN_PASSWORD ? `Use at least ${MIN_PASSWORD} characters. This one has ${value.length}.` : '');

const REVIEW = 'An administrator reads each request. The answer arrives by e-mail.';
export const PROFILE_HELP = {
    title: 'Which profile to choose', intro: 'Choose the smallest one that has what you need. You can ask for another one later.',
    itemsTitle: 'The profiles', items: PROFILES.slice(0, 2).map(([, name, opens, who]) => [name, [`What it opens: ${opens}`, `Who it is for: ${who}`]]),
    know: [['Do I need an account?', 'Not for the 1 s data, the solar maps and the metadata. They are open to everyone.'], ['What do I write in the justification?', 'What you study and what you want to do with the data, in one or two sentences. Example: "Master\'s student. I will compare the 2012 flares in 45 GHz and in X-rays."'], ['Who reads my request?', REVIEW], ['Is it paid?', 'No. All data is free.']]
};
export const UPGRADE_HELP = { ...PROFILE_HELP, items: PROFILES.map(([, name, opens, who]) => [name, [`What it opens: ${opens}`, `Who it is for: ${who}`]]) };
const JUSTIFICATION_SIZE = 2000;
export function justification() {
    const left = node('p', { className: 'hint counter' });
    const count = () => { left.textContent = `${(JUSTIFICATION_SIZE - area.value.length).toLocaleString('en-US')} characters left`; };
    const area = node('textarea', { id: 'justificativa', rows: 4, maxLength: JUSTIFICATION_SIZE, oninput: count });
    const box = field('Justification', area, { required: true, hint: 'What you study and what you want to do with the data.' });
    count();
    area.after(left);
    return box;
}
export const nextSteps = list => node('div', { className: 'notice' }, node('strong', { textContent: 'What happens next' }), node('ol', {}, ...list.map(item => node('li', { textContent: item }))));
export const NEXT = ['You receive an e-mail to confirm that the request arrived.', 'An administrator reads it.', 'The answer arrives by e-mail.'];
/** Troca a pagina pelo resultado. */
export const done = (title, content, ...actions) => { document.querySelector('main').replaceChildren(card('medium', node('div', { className: 'notice notice-ok', role: 'status' }, node('h1', { textContent: title })), ...content, node('div', { className: 'actions' }, ...actions))); window.scrollTo(0, 0); };
/** checks: devolve a lista do validate. send: fala com o servidor. O erro dele aparece no pe do formulario. */
export const formOf = (checks, send, label, ...content) => {
    const problem = node('p', { className: 'notice notice-danger', role: 'alert', hidden: true });
    const show = message => { problem.textContent = message; problem.hidden = !message; };
    return node('form', { noValidate: true, className: 'form', onsubmit: event => {
        event.preventDefault();
        show('');
        if (validate(checks())) busy(event.submitter, send, show);
    } }, ...content, problem, node('div', { className: 'form-actions' }, submit(label)));
};
export const valueOf = id => byId(id).value.trim();

export const newPasswordChecks = () => [['senha_nova', passwordError(byId('senha_nova').value)], ['senha_repetida', byId('senha_repetida').value === byId('senha_nova').value ? '' : 'The two passwords are different.']];

/** O servidor pede pelo menos 10 letras. */
export const justificationError = () => (valueOf('justificativa').length < 10 ? 'Tell us, in one sentence, what the data are for.' : '');
