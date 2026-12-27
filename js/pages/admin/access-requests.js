import { call } from '../../core/api.js';
import { requestsPage } from './requests.js';

export default () => requestsPage('Access requests', 'New accounts waiting for a decision. The oldest comes first.', {
    isUpgrade: false,
    load: () => call('access-requests'),
    approve: ({ id }) => call(`access-requests/${id}/approve`, { method: 'PUT' }),
    reject: ({ id }, comment) => call(`access-requests/${id}/reject`, { method: 'PUT', body: { comment } })
});
