/* Os perfis do portal: o que cada um abre e para quem e. */
import { node } from './ui.js';

/** Do menor para o maior: valor, nome, o que abre, para quem. */
export const PROFILES = [
    ['SOLAR_PHYSICIST', 'Solar Physicist', 'Adds the 100 ms data. Up to 30 days per search.', 'Research or teaching with solar data.'],
    ['CRAAM_RESEARCHER', 'CRAAM Researcher', 'All resolutions, including the native ones. Up to 90 days per search.', 'Members of CRAAM and people who work with the group.'],
    ['ADMINISTRATOR', 'Administrator', 'Full control: users, requests, flares, instruments, maps and code examples. No limit of days.', 'People of the team who operate the portal.']
];
export const profileName = value => PROFILES.find(([id]) => id === value)?.[1] || (value === 'VISITOR' ? 'Visitor' : value || '-');
export const opensWhat = value => PROFILES.find(([id]) => id === value)?.[2] || '';

/** Os cartoes para escolher um perfil. */
export const profileChoice = list => node('fieldset', { className: 'choice-cards', id: 'perfil', tabIndex: -1 }, node('legend', {}, 'Profile', node('b', { textContent: ' *' })), ...list.map(([value, name, opens, who]) =>
    node('label', { className: 'choice-card' }, node('input', { type: 'radio', name: 'perfil', value }), node('strong', { textContent: name }), node('span', { textContent: opens }), node('small', { textContent: `For: ${who}` }))), node('p', { className: 'field-error', id: 'perfil_erro', hidden: true }));
export const pickedProfile = () => document.querySelector('[name=perfil]:checked')?.value;

export const emailError = value => (!value ? 'Enter your e-mail.' : /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value) ? '' : 'Write the e-mail in the form name@institution.org.');
