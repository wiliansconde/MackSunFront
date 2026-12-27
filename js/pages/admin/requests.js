/* A lista de pedidos: de conta nova e de outro perfil. As duas paginas so dizem o que muda. */
import { formatMoment } from '../../core/labels.js';
import { PROFILES, opensWhat, profileName } from '../../core/profiles.js';
import { badgeOf, byId, closeButton, dataTable, dialog, field, filters, has, node, press, text, toast, validate, withEmail } from '../../core/ui.js';
import { PORTAL, decide, listPage } from './common.js';

const DECISION = { PENDING: ['Pending', 'badge-wait'], APPROVED: ['Approved', 'badge-ok'], REJECTED: ['Rejected', 'badge-error'] };
const decision = status => badgeOf(...(DECISION[status] || [status]));

const CRITERIA = [
    ['Solar Physicist', 'The name and the e-mail identify a person, and the data are for research or teaching.', 'The justification is empty, or has nothing to do with the data.'],
    ['CRAAM Researcher', 'Member of CRAAM, or known collaborator of the group.', 'No link with the group. Reject and suggest Solar Physicist.'],
    ['Administrator', 'Person of the team who will operate the portal.', 'Any other case.']
];
const criteriaItems = CRITERIA.map(([name, yes, no]) => [`When do I approve ${name}?`, [`Approve: ${yes}`, `Reject: ${no}`]]);


const requestHelp = upgrade => ({
    title: upgrade ? 'How to review an upgrade' : 'How to review a request', intro: upgrade ? 'People who already have an account and need more. While you decide, the current access continues.' : 'People who asked for an account. Nobody enters before your decision.',
    steps: ['Choose Review.', 'Read who the person is and what the data are for.', 'See what the profile opens.', 'Approve, or reject with a reason.'],
    items: [...(upgrade ? criteriaItems : criteriaItems.slice(0, 2)),
        ['What happens when I approve?', upgrade ? 'The new profile is valid at once, and the person receives an e-mail.' : 'The account is created, and the person receives an e-mail with the link to create the password.'],
        ['What happens when I reject?', 'The person receives an e-mail with the reason that you wrote. The person can ask again.']],
    tech: [['Where is it saved?', PORTAL(upgrade ? 'profile_upgrade_requests' : 'access_requests')], ['Which fields?', `${upgrade ? 'currentProfile, ' : ''}requestedProfile, justification, status, createdAt`], ['What changes when I approve?', upgrade ? 'Changes profile in users' : 'Creates a document in users']],
    know: [['Can I approve a smaller profile?', 'Not in this screen. Reject and write in the reason which profile to ask for.'], ['I approved by mistake', 'Go to Users, find the person and choose Edit or Delete.']]
});

/** Um pedido de conta tem name, e um de outro perfil tem fullName e currentProfile. */
const toRequest = item => ({ ...item, name: item.name || item.fullName || '-', sent: formatMoment(item.createdAt) });

function review(request, { isUpgrade, approve, reject }, reload) {
    const [, yes, no] = CRITERIA.find(([name]) => name === profileName(request.requestedProfile)) || CRITERIA[0];
    const isOpen = request.status === 'PENDING';
    const otherwise = isUpgrade ? 'Tell the person another way.' : 'In Users, choose Send password link.';
    const finish = (button, action, word) => decide(button, action, async result => { await reload(); toast(withEmail(`${request.name} ${word}.`, result, word === 'approved' ? otherwise : 'Tell the person another way.')); });
    const askReason = () => {
        dialog('Reject the request', field('Reason', node('textarea', { id: 'motivo', rows: 3, maxLength: 500, value: no.includes('suggest') ? 'This profile is for the CRAAM team. You can ask for Solar Physicist.' : '' }), { required: true, hint: 'The person reads this text in the e-mail.' }),
            press('Reject', event => { if (validate([['motivo', byId('motivo').value.trim() ? '' : 'Write the reason.']])) finish(event.target, () => reject(request, byId('motivo').value.trim()), 'rejected'); }, 'danger-solid'),
            press('Back', () => review(request, { isUpgrade, approve, reject }, reload), 'outline'));
        byId('motivo').focus();
    };
    const facts = [['Name', request.name], ['E-mail', request.email], ...(isUpgrade ? [['Profile now', profileName(request.currentProfile)]] : []), ['Asks for', profileName(request.requestedProfile)],
        ['It opens', opensWhat(request.requestedProfile)], ['Justification', request.justification || '-'], ['Sent on', request.sent], ...(request.adminComment ? [['Reason', request.adminComment]] : [])];
    dialog(isUpgrade ? 'Profile upgrade' : 'Access request', [
        node('dl', { className: 'facts' }, ...facts.flatMap(([name, value]) => [node('dt', { textContent: name }), node('dd', { textContent: value })])),
        request.requestedProfile === 'ADMINISTRATOR' && isOpen && node('p', { className: 'notice notice-danger' }, node('strong', { textContent: 'This profile controls the whole portal. ' }), 'The person will be able to change and delete users, instruments and maps.'),
        isOpen ? node('div', { className: 'notice' }, node('strong', { textContent: 'How to decide' }), text(`Approve: ${yes}`), text(`Reject: ${no}`)) : node('p', {}, 'Decision: ', decision(request.status))].filter(Boolean),
    ...(isOpen ? [press('Approve', event => finish(event.target, () => approve(request), 'approved'), 'approve'), press('Reject', askReason, 'danger')] : []), closeButton());
}

/** kind: { isUpgrade, load, approve, reject }. */
export function requestsPage(title, intro, kind) {
    const profiles = PROFILES.slice(0, kind.isUpgrade ? 3 : 2).map(([value, name]) => [value, name]);
    return listPage(title, intro, { help: requestHelp(kind.isUpgrade) }, kind.load, (items, reload) => {
        const list = node('div');
        const all = items.map(toRequest);
        return [filters([
            { label: 'Name', test: (request, value) => has(request.name, value) }, { label: 'Asks for', options: profiles, test: (request, value) => request.requestedProfile === value },
            { label: 'Status', options: Object.entries(DECISION).map(([value, [name]]) => [value, name]), value: 'PENDING', test: (request, value) => request.status === value }], test => list.replaceChildren(dataTable(title, [
            { text: 'Sent on', value: ({ sent }) => sent }, { text: 'Name', value: ({ name }) => name }, { text: 'E-mail', value: ({ email }) => email || '-' },
            ...(kind.isUpgrade ? [{ text: 'Profile now', value: ({ currentProfile }) => profileName(currentProfile) }] : []),
            { text: 'Asks for', value: ({ requestedProfile }) => profileName(requestedProfile) }, { text: 'Status', value: ({ status }) => status, cell: ({ status }) => decision(status) },
            { text: 'Action', cell: request => press(request.status === 'PENDING' ? 'Review' : 'Details', () => review(request, kind, reload)) }], all.filter(test), 'Nothing waiting for you. Clear the filters to see the previous ones.'))), list];
    });
}
