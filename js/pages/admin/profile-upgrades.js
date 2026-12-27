import { call } from '../../core/api.js';
import { requestsPage } from './requests.js';

export default () => requestsPage('Profile upgrades', 'People who have an account and ask for another profile. The oldest comes first.', {
    isUpgrade: true,
    load: () => call('profile-upgrades'),
    approve: ({ id }) => call(`profile-upgrades/${id}/approve`, { method: 'PUT' }),
    reject: ({ id }, comment) => call(`profile-upgrades/${id}/reject`, { method: 'PUT', body: { comment } })
});
