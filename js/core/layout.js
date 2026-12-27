/* A moldura de todas as paginas: cabecalho, menu lateral e rodape. */
import { AREA_ICONS } from './icons.js';
import { call } from './api.js';
import { urlOf, withQuery } from './routes.js';
import { askLogin, logOut, role, user } from './session.js';
import { html, link, linkButton, node, press } from './ui.js';

/** Um item com lista no lugar da pagina abre essa lista. Incluir uma pagina ali basta para ela aparecer no menu. */
const MAIN_MENU = [['Download Data', 'download-data'], ['Solar Flares', 'solar-flares'], ['Instruments', 'instruments'],
    ['Documentation', [['How to download', 'how-to-download'], ['Columns and file format', 'columns'], ['Code examples', 'code-examples'], ['POEMAS dataset', 'poemas-dataset']]],
    ['About', 'about']];
const FOOTER_MENU = [['About', 'about'], ['Download Data', 'download-data'], ['Documentation', 'how-to-download'], ['Terms of Use', 'terms'], ['Privacy Policy', 'privacy'], ['Contact and Support', 'contact']];
const LOGOS = [['logo-m-mackenzie.png', 'Mackenzie University', 60], ['logo-linea.webp', 'LIneA', 80], ['logo-capes.jpg', 'CAPES', 150]];

/** Os grupos do menu e da pagina inicial da administracao. waiting: o numero de /admin/pending que espera uma decisao. */
export const ADMIN_GROUPS = [
    ['', [{ page: 'administration', name: 'Overview' }]],
    ['People', [
        { page: 'users', name: 'Users', about: 'Who has an account, and what each person can open.' },
        { page: 'access-requests', name: 'Access requests', about: 'People who asked for an account.', waiting: 'accessRequests' },
        { page: 'profile-upgrades', name: 'Profile upgrades', about: 'People who asked for another profile.', waiting: 'profileUpgrades' }]],
    ['Portal content', [
        { page: 'admin-instruments', name: 'Instruments', about: 'Texts, photo, and who can search each resolution.' },
        { page: 'admin-flares', name: 'Solar flares', about: 'The flares that visitors see.' },
        { page: 'admin-maps', name: 'Solar maps', about: 'Maps that need your approval.', waiting: 'solarMaps' },
        { page: 'admin-codes', name: 'Code examples', about: 'Python that researchers copy.' }]],
    ['Pipeline', [{ page: 'processing', name: 'Processing history', about: 'What happened to each original file. Use it when a day is missing.' }]]
];
const ACCOUNT = [['', [
    { page: 'my-profile', name: 'My profile' },
    { page: 'change-password', name: 'Change password' },
    { page: 'request-upgrade', name: 'Ask for another profile', offer: () => role() !== 'ADMINISTRATOR' }]]];
/** As areas com menu lateral. Incluir uma pagina aqui basta para ela aparecer no menu. */
const AREAS = [
    { name: 'Administration', groups: ADMIN_GROUPS },
    { name: 'My account', groups: ACCOUNT }
];

const menuPage = page => (page === 'edit-code' ? 'admin-codes' : page);
const areaOf = page => AREAS.find(({ groups }) => groups.some(([, items]) => items.some(item => item.page === menuPage(page))));
export const isAdminPage = page => areaOf(page)?.name === 'Administration';
export const iconOf = page => html(`<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${AREA_ICONS[page]}</svg>`).firstElementChild;

const current = (element, open) => { if (open) element.setAttribute('aria-current', 'page'); return element; };

/** O botao do menu e a lista dele. Fecha com Esc, com um clique fora e quando o foco sai. */
function menuGroup([name, pages], page) {
    const list = node('div', { className: 'nav-list', id: 'nav_list', hidden: true }, ...pages.map(([title, target]) => current(link(title, target), target === page)));
    const show = open => { list.hidden = !open; button.setAttribute('aria-expanded', String(open)); };
    const button = current(node('button', { type: 'button', className: 'nav-link', textContent: name, onclick: () => show(list.hidden) }), pages.some(([, target]) => target === page));
    button.setAttribute('aria-controls', list.id);
    const group = node('div', { className: 'nav-group' }, button, list);
    group.addEventListener('keydown', event => { if (event.key === 'Escape' && !list.hidden) { show(false); button.focus(); } });
    group.addEventListener('focusout', ({ relatedTarget }) => { if (relatedTarget && !group.contains(relatedTarget)) show(false); });
    document.addEventListener('click', ({ target }) => { if (!group.contains(target)) show(false); });
    show(false);
    return group;
}

function header(page) {
    const area = areaOf(page)?.name;
    const item = ([name, target]) => (Array.isArray(target) ? menuGroup([name, target], page) : current(link(name, target, 'nav-link'), target === page || name === area));
    const person = user();
    const login = link('Log in', 'login', 'nav-link');
    login.addEventListener('click', () => { if (page !== 'login') askLogin(''); });
    const account = person ? [role() === 'ADMINISTRATOR' && item(['Administration', 'administration']),
        current(link(person.fullName || person.username, 'my-profile', 'nav-link'), area === 'My account'), press('Log out', logOut, 'header')]
        : [current(login, page === 'login'), linkButton('Create account', 'register', 'header')];
    const menu = node('nav', { className: 'header-menu', id: 'main_menu' }, node('div', { className: 'header-links' }, ...MAIN_MENU.map(item)), node('div', { className: 'header-links' }, ...account));
    menu.setAttribute('aria-label', 'Main');
    const toggle = node('button', { type: 'button', className: 'header-toggle', textContent: 'Menu', onclick: () => toggle.setAttribute('aria-expanded', String(menu.classList.toggle('is-open'))) });
    toggle.setAttribute('aria-expanded', 'false');
    toggle.setAttribute('aria-controls', menu.id);
    return node('header', { className: 'header' }, node('a', { className: 'header-logo', href: urlOf('home') }, node('img', { src: '/assets/img/logoMackenzie.png', alt: 'MackSun, home page' })), toggle, menu);
}

function footer() {
    const links = node('nav', { className: 'footer-links' }, ...FOOTER_MENU.map(([name, page]) => link(name, page)));
    links.setAttribute('aria-label', 'Footer');
    return node('footer', { className: 'footer' }, node('div', { className: 'footer-content' }, links,
        node('div', { className: 'footer-logos' }, ...LOGOS.map(([file, alt, width]) => node('img', { src: `/assets/img/${file}`, alt, width })))),
    node('p', { textContent: 'MackSun provides solar time series, solar flare and solar radio data, collected by instruments located in South America.' }));
}

function areaNav(page) {
    const area = areaOf(page);
    if (!area) return null;
    const nav = node('nav', { className: 'area-nav', id: 'area_nav' }, node('div', { className: 'area-nav-items' }, ...area.groups.map(([title, items]) => node('div', {}, title && node('p', { textContent: title }),
        node('ul', {}, ...items.filter(({ offer }) => !offer || offer()).map(item => {
            const target = current(link('', item.page), item.page === menuPage(page));
            target.title = item.name;
            target.append(iconOf(item.page), node('span', { className: 'area-nav-name', textContent: item.name }));
            if (item.waiting) target.dataset.waiting = item.waiting;
            return node('li', {}, target);
        }))))));
    nav.setAttribute('aria-label', area.name);
    return nav;
}

/** Quantos pedidos e mapas esperam. Chamar de novo depois de cada decisao. */
export async function refreshPending() {
    const pending = await call('admin/pending');
    document.querySelectorAll('[data-waiting]').forEach(place => {
        const total = pending[place.dataset.waiting];
        place.querySelector('.count')?.remove();
        if (total) place.append(node('span', { className: 'count', textContent: total, title: `${total} waiting for you` }));
    });
    return pending;
}

/** Pagina longa dentro de uma area: as secoes ficam no proprio menu, abaixo do item aberto. */
export function nestIndex() {
    const index = document.querySelector('main .with-index');
    const here = document.querySelector('#area_nav [aria-current]');
    if (!index || !here) return;
    here.after(index.querySelector('.side-nav'));
    index.classList.add('is-nested');
}

/** "Back to Instruments" no alto da pagina aberta por um link com from=instruments. Volta ao mesmo instrumento. */
export function showBackLink({ from, instrument }) {
    const origin = MAIN_MENU.find(([, page]) => page === from);
    if (origin) document.querySelector('main .card').prepend(link(`← Back to ${origin[0]}`, withQuery(from, { instrument }), 'back-link'));
}

export function renderFrame(page) {
    const main = document.querySelector('main');
    const nav = areaNav(page);
    const place = node('div', { className: 'area' });
    main.replaceWith(place);
    place.append(...[nav, main].filter(Boolean));
    document.body.prepend(header(page));
    place.after(footer());
}

/** Troca so o cabecalho, quando o perfil da pessoa mudou. */
export function refreshHeader(page) {
    document.querySelector('.header').replaceWith(header(page));
}
