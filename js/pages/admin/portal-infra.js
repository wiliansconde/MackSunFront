import { call } from '../../core/api.js';
import { card, closeButton, closeModals, dialog, dialogError, field, heading, node, press, subpart, text, toast, byId } from '../../core/ui.js';

export default async function render() {
    let enabled;
    try {
        enabled = Boolean((await call('admin/portal-infra/logging')).enabled);
    } catch (error) {
        return card('small', heading('Portal infra'), text(error.message, 'notice notice-danger'));
    }

    const status = text('', 'notice');
    const toggle = press('', async () => {
        toggle.disabled = true;
        try {
            const result = await call('admin/portal-infra/logging', { method: 'PUT', body: { enabled: !enabled } });
            enabled = Boolean(result.enabled);
            paint();
            toast(`Diagnostic logs turned ${enabled ? 'on' : 'off'}.`);
        } catch (error) {
            toast(error.message);
        } finally {
            toggle.disabled = false;
        }
    });
    const paint = () => {
        status.className = enabled ? 'notice notice-ok' : 'notice';
        status.textContent = `Diagnostic logs are ${enabled ? 'on' : 'off'}.`;
        toggle.textContent = enabled ? 'Turn diagnostic logs off' : 'Turn diagnostic logs on';
        toggle.className = `btn btn-${enabled ? 'danger' : 'approve'}`;
        testLog.disabled = !enabled;
    };
    const reset = press('Reset public cache', async () => {
        if (!window.confirm('Clear all public cache entries?')) return;
        try {
            await call('admin/cache/reset', { method: 'POST' });
            toast('Public cache cleared.');
        } catch (error) {
            toast(error.message);
        }
    }, 'danger-solid');
    const testLog = press('Write log', () => {
        const message = node('textarea', { id: 'diagnostic_log_message', rows: 4, maxLength: 500,
            placeholder: 'Type the message to write to the Azure log.' });
        const send = press('Write log', async () => {
            const value = byId('diagnostic_log_message').value.trim();
            if (!value) { dialogError('Write a message first.'); return; }
            try {
                await call('admin/portal-infra/log-test', { method: 'POST', body: { message: value } });
                closeModals();
                toast('Log written. Check the Azure log stream.');
            } catch (error) {
                dialogError(error.message);
            }
        }, 'primary');
        dialog('Write a log message', [
            text('This message will appear as an informational event in the Azure log stream. Maximum 500 characters.'),
            field('Message', message, { required: true })], send, closeButton('Cancel'));
    }, 'outline');

    paint();
    return card('', heading('Portal infra'),
        text('Manage the public cache and diagnostic logs for the portal.', 'intro'),
        subpart('public-cache', 'Public cache', [
            text('Clear cached public catalogs and metadata. New requests will load fresh data.'),
            reset]),
        subpart('diagnostic-logs', 'Diagnostic logs', [
            text('When on, the backend records request status and timing, plus periodic cache hit and miss totals. Error logs remain on.'),
            status,
            node('div', { className: 'actions' }, toggle, testLog)]));
}
