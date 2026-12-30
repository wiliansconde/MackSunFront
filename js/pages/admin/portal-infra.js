import { call } from '../../core/api.js';
import { busy, byId, card, closeButton, closeModals, dialog, dialogError, failed, field, heading, node, press, subpart, text, toast } from '../../core/ui.js';

const INFRA_HELP = {
    title: 'How to use Portal infra', intro: 'Two tools to take care of the portal server. Nothing here changes the scientific data or the accounts.',
    items: [
        ['When do I clear the public cache?', ['Almost never. The portal clears it by itself when someone changes something here, and when JOB 05 finishes.', 'Clear it when someone changed the database by hand, or when a public page still shows old information.']],
        ['Is it safe to clear it?', 'Yes. No data is lost. The next visit to each page is only a little slower, because the portal reads the database again.'],
        ['When do I turn on the diagnostic logs?', 'Only while you look for a problem, such as a slow page. Turn them off when you finish.'],
        ['What is the test message for?', 'To confirm that the log reaches Azure, and to mark the moment when you start a test.']],
    know: [
        ['The page still shows old information', 'Reload the page. If it does not change, check whether JOB 05 finished without failures in the pipeline log.'],
        ['The last update of the pipeline did not appear', 'JOB 05 warns the portal at the end. If the portal did not receive the warning, the new data appears within 8 hours, or as soon as you clear the cache.']],
    tech: [
        ['What is in the cache?', 'Instruments, days with data, file columns, solar flares and code examples. Search, login and accounts never use it.'],
        ['What clears it?', ['Any change that this portal makes in the public collections.', 'JOB 05, at the end, with POST /public/cache/refresh?source=job_05.', 'The button on this page, a restart of the server, or 8 hours.']],
        ['What do the diagnostic logs write?', 'The method, path, status and duration of each request, and every minute how many answers came from the cache.'],
        ['Where do I read the logs?', 'In the Azure portal: App Service of the portal server, Log stream.']]
};

function cachePart() {
    const clear = press('Clear public cache', () => busy(clear, async () => {
        await call('admin/cache/reset', { method: 'POST' });
        toast('Public cache cleared.');
    }), 'outline');
    return subpart('public-cache', 'Public cache', [
        text('The portal keeps the answers of the public pages ready, so they open faster. It updates them by itself when something changes here or when the pipeline sends new data.'),
        text('Clear the cache only if a public page still shows old information.'), clear]);
}

function testMessage() {
    const send = press('Write message', () => {
        const message = byId('mensagem_log').value.trim();
        if (!message) { dialogError('Write a message first.'); return; }
        busy(send, async () => {
            await call('admin/portal-infra/log-test', { method: 'POST', body: { message } });
            closeModals();
            toast('Message written. Look for it in the Azure log stream.');
        }, dialogError);
    }, 'primary');
    dialog('Write a test message', [text('It appears in the Azure log stream, even with the diagnostic logs off.'),
        field('Message', node('textarea', { id: 'mensagem_log', rows: 3, maxLength: 500 }), { required: true, hint: 'Up to 500 characters. Do not write passwords.' })], send, closeButton('Cancel'));
}

async function logsPart() {
    const status = text('');
    const toggle = press('', () => busy(toggle, async () => {
        show((await call('admin/portal-infra/logging', { method: 'PUT', body: { enabled: !isOn } })).enabled);
        toast(`Diagnostic logs are ${isOn ? 'on' : 'off'}.`);
    }), 'outline');
    let isOn;
    function show(enabled) {
        isOn = enabled;
        status.className = `notice ${isOn ? 'notice-wait' : ''}`;
        status.textContent = isOn ? 'On. Every request is being written to the log. Turn it off when you finish.' : 'Off. Only errors are written to the log.';
        toggle.textContent = isOn ? 'Turn off' : 'Turn on';
    }
    show((await call('admin/portal-infra/logging')).enabled);
    return [status, node('div', { className: 'actions' }, toggle, press('Write a test message', testMessage, 'outline'))];
}

export default async function render() {
    const logs = await logsPart().catch(error => [failed(error)]);       // o cache continua disponivel
    return card('', heading('Portal infra', { help: INFRA_HELP }), text('The cache of the public pages, and the logs that help to find a problem.', 'intro'),
        cachePart(),
        subpart('diagnostic-logs', 'Diagnostic logs', [text('They show how long each request takes and whether the cache is being used. Turn them on only while you look for a problem.'), ...logs]));
}
