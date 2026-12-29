import { call } from '../../core/api.js';
import { ADMIN_GROUPS, ADMIN_NAME, itemCard } from '../../core/layout.js';
import { plural } from '../../core/labels.js';
import { go } from '../../core/routes.js';
import { card, heading, link, node, part, press, text, toast } from '../../core/ui.js';

const ADMINISTRATION_HELP = {
    title: 'How to use the administration', intro: 'Start here. The page shows what waits for your decision, and opens everything you can manage.',
    items: [
        ['What is in "Waiting for you"?', 'Requests and maps that do not go on without an administrator. Choose Review. When nothing waits, the card disappears.'],
        ['What is in "Worth a look"?', 'It does not block anyone, but it should be corrected: fields without an explanation, and original files that failed in the pipeline.'],
        ['What do the numbers in the menu mean?', 'The same thing as here: how many wait for a decision.'],
        ['Which part changes the data files?', 'None. The files come from the pipeline. Here you manage people and what the portal shows.']],
    tech: [['Where do the numbers come from?', ['Access requests: collection access_requests, with status PENDING.', 'Profile upgrades: collection profile_upgrade_requests, with status PENDING.', 'Solar maps: collection scientific_products, with REVIEW_STATUS WAITING.', 'All of them in the portal database.']],
        ['How often do they change?', ['Requests: at once, when a person sends one.', 'Solar maps: every time JOB 05 runs.', 'Original files that failed: every time JOB 06 runs.']]],
    know: [['Who can open the administration?', 'Only people with the Administrator profile.'], ['Two administrators can work at the same time?', 'Yes. If the other one already decided, the item leaves the list when you open the page again.']]
};

export default async function render() {
    const [pending, instruments] = await Promise.all([call('admin/pending'), call('admin/instruments')]);
    const resetCache = press('Reset public cache', async () => {
        if (!window.confirm('Clear the cached public instruments and solar flares?')) return;
        try {
            await call('admin/cache/reset', { method: 'POST' });
            toast('Public cache cleared.');
        } catch (error) {
            toast(error.message);
        }
    }, 'danger-solid');
    const waiting = ADMIN_GROUPS.flatMap(([, items]) => items).filter(item => pending[item.waiting]);
    const notes = [
        ...instruments.filter(({ registered }) => !registered).map(({ instrument }) => [`${instrument} arrived from the pipeline and is not registered yet.`, 'Open Instruments', 'admin-instruments']),
        ...instruments.filter(({ registered, toExplain }) => registered && toExplain).map(({ instrument, toExplain }) => [`${instrument}: ${plural(toExplain, 'field')} without an explanation.`, 'Open Instruments', 'admin-instruments']),
        ...(pending.failedFiles ? [[`${plural(pending.failedFiles, 'original file')} failed in the pipeline.`, 'Open Processing history', 'processing']] : [])];
    return card('', heading(ADMIN_NAME, { help: ADMINISTRATION_HELP, action: resetCache }), text('What needs you, and everything you can manage in the portal.', 'intro'),
        part('Waiting for you', waiting.length ? node('div', { className: 'esperando' }, ...waiting.map(item => node('article', {}, node('strong', { textContent: pending[item.waiting] }), node('h3', { textContent: item.name }), text(item.about), press('Review', () => go(item.page)))))
            : text('Nothing is waiting for you.', 'notice notice-ok')),
        notes.length > 0 && part('Worth a look', node('ul', { className: 'list' }, ...notes.map(([what, name, page]) => node('li', {}, `${what} `, link(name, page))))),
        ...ADMIN_GROUPS.filter(([title]) => title).map(([title, items]) => part(title, node('div', { className: 'gerenciar' }, ...items.map(itemCard)))));
}
