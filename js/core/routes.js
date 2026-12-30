/* O nome de cada pagina e o seu endereco. Um link do portal usa o nome: se o endereco mudar, muda so aqui. */
const ROUTES = {
    home: '/index.html',
    'download-data': '/download-data.html',
    'solar-flares': '/exibir-flare.html',
    instruments: '/pages/wiki/telescopios.html',
    columns: '/pages/wiki/arquivos-telescopios.html',
    documentation: '/pages/wiki/documentation.html',
    'code-examples': '/pages/wiki/index.html',
    datasets: '/datasets/',
    'user-manual': '/pages/wiki/user-manual/en/',
    'user-manual-pt': '/pages/wiki/user-manual/pt-br/',
    'admin-manual': '/pages/admin/administrator-manual/en/',
    'admin-manual-pt': '/pages/admin/administrator-manual/pt-br/',
    'how-to-download': '/pages/wiki/como-exportar.html',
    help: '/help.html',
    about: '/about.html',
    contact: '/contact-and-support.html',
    terms: '/terms.html',
    privacy: '/privacy.html',
    login: '/login.html',
    register: '/register.html',
    'forgot-password': '/esquecisenha.html',
    'new-password': '/requisicaosenha.html',
    'my-profile': '/pages/about-me/index.html',
    'change-password': '/pages/change-password/index.html',
    'request-upgrade': '/pages/request-upgrade/index.html',
    administration: '/pages/admin/index.html',
    users: '/pages/admin/users/index.html',
    'access-requests': '/pages/admin/access-requests/index.html',
    'profile-upgrades': '/pages/admin/profile-upgrades/index.html',
    'admin-instruments': '/pages/admin/instruments/index.html',
    'admin-flares': '/pages/admin/manage-flares/index.html',
    'admin-maps': '/pages/admin/map-review/index.html',
    'admin-codes': '/pages/admin/wiki-management/index.html',
    'edit-code': '/pages/admin/wiki-management/edit.html',
    processing: '/pages/admin/view-file-processing-list/index.html',
    'admin-audit': '/pages/admin/audit-trail/index.html',
    'admin-infra': '/pages/admin/portal-infra/index.html'
};

/** address: "columns" ou "columns?instrument=SST". */
export function urlOf(address) {
    const [beforeHash, fragment] = address.split('#');
    const [page, query] = beforeHash.split('?');
    return ROUTES[page] + (query ? `?${query}` : '') + (fragment ? `#${fragment}` : '');
}

export const go = address => { window.location.href = urlOf(address); };

/** "download-data" com os valores depois do ?. Valor vazio nao entra. */
export const withQuery = (page, values) => `${page}?${new URLSearchParams(Object.entries(values).filter(([, value]) => value))}`;

/** Guarda no endereco o que a pessoa escolheu: recarregar, voltar ou mandar o link abre igual. Valor vazio nao entra. */
export function keepInAddress(values) {
    const search = new URLSearchParams(Object.entries(values).filter(([, value]) => value)).toString();
    history.replaceState(null, '', window.location.pathname + (search && `?${search}`));
}

export const query = () => Object.fromEntries(new URLSearchParams(window.location.search));
