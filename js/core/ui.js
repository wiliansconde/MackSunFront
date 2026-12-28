/* As pecas da tela: botoes, campos, tabela, filtros, popup e avisos. Toda pagina monta a sua com elas. */
import { asDate } from './date-field.js';
import { helpButton } from './help.js';
import { urlOf } from './routes.js';

export const node = (tag, properties = {}, ...children) => {
    const element = Object.assign(document.createElement(tag), properties);
    element.append(...children.filter(child => child !== null && child !== undefined && child !== false));
    return element;
};

export const byId = id => document.getElementById(id);
export const html = text => document.createRange().createContextualFragment(text);

/** Os botoes do portal. variant: primary, approve, outline, danger, danger-solid ou link. Vazio e o botao comum. */
export const buttonClass = variant => `btn${variant ? ` btn-${variant}` : ''}`;
export const press = (text, onclick, variant = '') => node('button', { type: 'button', textContent: text, className: buttonClass(variant), onclick });
export const submit = (text, variant = 'primary') => node('button', { type: 'submit', textContent: text, className: buttonClass(variant) });
/** page: o nome da pagina em routes.js, com os valores se houver. */
export const link = (text, page, className = '') => node('a', { href: urlOf(page), textContent: text, className });
export const linkButton = (text, page, variant = '') => link(text, page, buttonClass(variant));
/** Endereco de fora do portal. O que nao e da web fica como texto. */
export const outside = (text, href, className = '') => (!/^https?:\/\//i.test(href) ? node('span', { textContent: text }) : node('a', { href, target: '_blank', rel: 'noopener', textContent: text, className }));
export const text = (value, className = '') => node('p', { textContent: value, className });
export const badgeOf = (value, style = '') => node('span', { className: `badge ${style}`, textContent: value });
/** Icone antes do nome do botao. */
const ICONS = { search: '<path d="M3 10a7 7 0 1 0 14 0a7 7 0 1 0 -14 0" /><path d="M21 21l-6 -6" />', download: '<path d="M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2 -2v-2" /><path d="M7 11l5 5l5 -5" /><path d="M12 4l0 12" />' };
export function withIcon(name, button) {
    button.prepend(html(`<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name]}</svg>`));
    return button;
}
/** Criar algo novo: acao principal, com o sinal de mais. */
export const addButton = (name, onclick) => press(name, onclick, 'primary btn-add');

/** Aviso curto no pe da tela: "Copied", "Saved". */
export function toast(message) {
    const box = byId('toast') || document.body.appendChild(node('div', { id: 'toast', className: 'toast', role: 'status' }));
    box.textContent = message;
    box.classList.add('is-visible');
    clearTimeout(toast.timer);
    toast.timer = setTimeout(() => box.classList.remove('is-visible'), 3500);
}

export async function copyText(value, message = 'Copied.') {
    try { await navigator.clipboard.writeText(value); toast(message); } catch { toast('The browser did not allow the copy.'); }
}

export const heading = (title, { help, action, note } = {}) => node('div', { className: 'page-head' }, node('h1', { className: 'title', textContent: title }),
    (note || action || help) && node('div', { className: 'page-head-actions' }, note && node('p', { className: 'note' }, ...note), action, help && helpButton(help)));
export const part = (title, ...content) => node('section', { className: 'part' }, node('h2', { textContent: title }), ...content);
export const card = (size, ...content) => node('section', { className: `card${size && ` card-${size}`}` }, ...content);

/** Os campos de data do portal, sempre YYYY-MM-DD. */
export const withDates = box => { box.querySelectorAll('input[type=date]').forEach(asDate); return box; };

/** Campo com rotulo, dica e lugar para o erro, ligados para o leitor de tela. */
export function field(label, control, { hint, required, half } = {}) {
    const id = control.id;
    const error = node('p', { className: 'field-error', id: `${id}_erro`, hidden: true });
    control.setAttribute('aria-describedby', `${hint ? `${id}_dica ` : ''}${id}_erro`);
    if (required) control.setAttribute('aria-required', 'true');
    return withDates(node('div', { className: `field ${half ? 'half' : ''}` }, node('label', { htmlFor: id }, label, required && node('b', { textContent: ' *' })),
        hint && node('p', { className: 'hint', id: `${id}_dica`, textContent: hint }), control, error));
}
function setError(id, message) {
    byId(`${id}_erro`).textContent = message;
    byId(`${id}_erro`).hidden = !message;
    byId(id).setAttribute('aria-invalid', String(Boolean(message)));
    return !message;
}
/** checks: [id, mensagem de erro ou vazio]. O foco vai para o primeiro erro. */
export function validate(checks) {
    const wrong = checks.filter(([id, message]) => !setError(id, message));
    if (wrong.length) byId(wrong[0][0]).focus();
    return !wrong.length;
}
export const inputOf = (id, properties = {}) => node('input', { id, type: 'text', ...properties });
export function choiceOf(id, options, value = '') {
    const select = node('select', { id }, ...options.map(option => node('option', { value: [].concat(option)[0], textContent: [].concat(option).at(-1) })));
    select.value = value;
    return select;
}

let typed = false;      // ha algo digitado no popup
/** Clique fora e Esc fecham, menos com algo digitado: ai so os botoes. */
function dismiss() {
    if (!byId('modal_pagina')?.classList.contains('is-closed') && typed) toast('Choose Cancel to close without saving.');
    else closeModals();
}

function createDialog() {
    const box = node('div', { id: 'modal_pagina', className: 'modal is-closed', role: 'dialog', onclick: event => { if (event.target === box) dismiss(); }, oninput: () => { typed = true; } }, node('div', { className: 'modal-box' },
        node('h2', { className: 'title', id: 'modal_pagina_titulo' }), node('p', { className: 'notice notice-danger', id: 'modal_pagina_erro', role: 'alert', hidden: true }), node('div', { id: 'modal_pagina_conteudo', className: 'modal-body' }), node('div', { id: 'modal_pagina_botoes', className: 'modal-actions' })));
    box.setAttribute('aria-modal', 'true');
    box.setAttribute('aria-labelledby', 'modal_pagina_titulo');
    document.body.append(box);
    return box;
}

/** Popup unico das paginas. actions: botoes. O ultimo recebe o foco. */
export function dialog(title, content, ...actions) {
    byId('toast')?.classList.remove('is-visible');
    const box = byId('modal_pagina') || createDialog();
    byId('modal_pagina_titulo').textContent = title;
    dialogError('');
    typed = false;
    byId('modal_pagina_conteudo').replaceChildren(...[].concat(content));
    byId('modal_pagina_botoes').replaceChildren(...actions);
    actions.at(-1).id = 'modal_pagina_ultimo';
    const first = byId('modal_pagina_conteudo').querySelector('input:not([type=radio], [type=checkbox]), textarea');
    openModal('modal_pagina', first ? first.id : 'modal_pagina_ultimo');
    box.querySelector('.modal-box').scrollTop = 0;
}
export const closeButton = (label = 'Close') => press(label, () => closeModals(), 'outline');

/** O que o servidor recusou, dentro do popup aberto. */
export function dialogError(message) {
    byId('modal_pagina_erro').textContent = message;
    byId('modal_pagina_erro').hidden = !message;
}

let behind = null;
/** Com um popup aberto, o teclado fica dentro dele. Ao fechar, volta para o botao de onde saiu. */
export function openModal(id, focus) {
    behind = document.activeElement;
    [...document.body.children].forEach(part => { part.inert = part.id !== id; });
    document.getElementById(id).classList.remove('is-closed');
    document.getElementById(focus).focus();
}

export function closeModals() {
    [...document.body.children].forEach(part => { part.inert = false; });
    document.querySelectorAll('.modal').forEach(modal => modal.classList.add('is-closed'));
    behind?.focus();
    behind = null;
}

document.addEventListener('keydown', event => { if (event.key === 'Escape' && document.querySelector('.modal:not(.is-closed)')) dismiss(); });

const PAGE_ROWS = 25;
/** heads: { text, value, cell }. Com value, a coluna ordena. Lista longa ganha setas de pagina. onPage recebe a pagina aberta, a partir de 0. */
export function dataTable(caption, heads, rows, empty = 'Nothing found.', start = 0, direction = 1, { firstPage = 0, onPage = () => {} } = {}) {
    let sort = start;
    let way = direction;
    let page = Math.min(firstPage, Math.max(0, Math.ceil(rows.length / PAGE_ROWS) - 1));
    const table = node('table', { className: 'table' }, node('caption', { className: 'sr-only', textContent: caption }));
    const top = table.createTHead().insertRow();
    const body = table.createTBody();
    const cells = heads.map((head, index) => {
        const th = node('th', { scope: 'col' });
        th.append(head.value ? node('button', { type: 'button', className: 'sort', textContent: head.text, onclick: () => { way = sort === index ? -way : 1; sort = index; page = 0; draw(); onPage(page); } }) : head.text);
        top.append(th);
        return th;
    });
    function draw() {
        cells.forEach((th, index) => { if (heads[index].value) th.setAttribute('aria-sort', index !== sort ? 'none' : way > 0 ? 'ascending' : 'descending'); });
        const compare = (a, b) => (a < b ? -1 : a > b ? 1 : 0);
        const list = heads[sort]?.value ? [...rows].sort((a, b) => way * compare(heads[sort].value(a), heads[sort].value(b))) : rows;
        body.replaceChildren(...list.slice(page * PAGE_ROWS, (page + 1) * PAGE_ROWS).map(row => {
            const tr = node('tr');
            heads.forEach(head => tr.insertCell().append(...[].concat(head.cell ? head.cell(row) : head.value(row))));
            return tr;
        }));
        if (!list.length) body.append(node('tr', {}, node('td', { colSpan: heads.length, className: 'empty', textContent: empty })));
        pages.replaceChildren(...[pager(page, Math.ceil(list.length / PAGE_ROWS), target => { page = target; draw(); onPage(page); })].filter(Boolean));
    }
    const pages = node('div');
    draw();
    return node('div', {}, node('div', { className: 'table-wrap' }, table), pages);
}

/** fields: { key, label, options ou type, value, test }. Refaz a lista quando a pessoa escolhe Search. render recebe o teste e os valores por key. */
export function filters(fields, render) {
    const controls = fields.map(({ label, options, type = 'text', value = '' }, index) => {
        const control = options ? choiceOf(`filtro_${index}`, [['', 'All'], ...options], value) : inputOf(`filtro_${index}`, { type, value });
        return [control, node('label', {}, label, control)];
    });
    const search = () => render(row => fields.every(({ test }, index) => !controls[index][0].value || test(row, controls[index][0].value.trim())),
        Object.fromEntries(fields.map(({ key }, index) => [key, controls[index][0].value.trim()])));
    const clear = () => { controls.forEach(([control]) => { control.value = ''; }); search(); };
    const form = withDates(node('form', { className: 'filters', onsubmit: event => { event.preventDefault(); search(); } }, ...controls.map(([, box]) => box),
        node('div', { className: 'filters-actions' }, press('Clear', clear, 'outline'), withIcon('search', submit('Search', '')))));
    setTimeout(search);
    return form;
}
export const has = (value, wanted) => value.toLowerCase().includes(wanted.toLowerCase());

/** Uma pergunta com a resposta aberta na pagina. */
export const answer = (question, ...content) => node('div', {}, node('h3', { textContent: question }), ...content.map(item => (typeof item === 'string' ? text(item) : item)));

/** Uma parte de uma secao, com titulo proprio. Vira subitem do indice, menos com listed falso. */
export const subpart = (id, title, content, listed = true) => node('section', { id, className: `subpart ${listed ? 'is-listed' : ''}` }, node('h3', { textContent: title }), ...content);

const scrollTo = place => place.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
/** Indice da pagina, a esquerda. entries: [titulo, conteudo]. As subpart do conteudo viram subitens. linksOf: links para outras paginas, no fim de cada item. */
export function withIndex(entries, linksOf = () => []) {
    const sections = entries.map(([title, ...content], index) => node('section', { id: `parte_${index}`, className: 'index-part' }, node('h2', { textContent: title }), ...content));
    const body = node('div', {}, ...sections);
    const buttonTo = (place, className = '') => ({ place, button: node('button', { type: 'button', className, textContent: place.querySelector('h2, h3').textContent, onclick: () => scrollTo(place) }) });
    const groups = sections.map((section, index) => ({ items: [buttonTo(section), ...[...section.querySelectorAll('.is-listed')].map(part => buttonTo(part, 'is-sub'))], links: linksOf(index) }));
    const items = groups.flatMap(group => group.items);
    const follow = () => {
        if (!body.isConnected) { window.removeEventListener('scroll', follow); return; }
        const end = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4;
        const here = !window.scrollY ? 0 : end ? items.length - 1 : Math.max(0, items.findLastIndex(({ place }) => place.getBoundingClientRect().top < window.innerHeight * 0.35));
        items.forEach(({ button }, index) => button.setAttribute('aria-current', String(index === here)));
    };
    window.addEventListener('scroll', follow, { passive: true });
    setTimeout(follow);
    const nav = node('nav', { className: 'side-nav' }, node('p', { textContent: 'On this page' }), ...groups.flatMap(({ items: own, links }) => [...own.map(({ button }) => button), ...links]));
    nav.setAttribute('aria-label', 'On this page');
    return node('div', { className: 'with-index' }, nav, body);
}

/** Uma acao que fala com o servidor. O botao fica travado enquanto ela corre. onError recebe o texto do erro. */
export async function busy(button, action, onError = toast) {
    if (button?.disabled) return undefined;      // ja esta correndo
    if (button) button.disabled = true;
    try {
        return await action();
    } catch (error) {
        onError(error.message);
        return undefined;
    } finally {
        if (button) button.disabled = false;
    }
}

/** Avisa antes de sair da pagina com algo por salvar. isDirty: a pagina responde se ha. */
export const guardUnsaved = isDirty => window.addEventListener('beforeunload', event => { if (isDirty()) event.preventDefault(); });

/** O recado depois de uma decisao que tambem envia e-mail. */
export const withEmail = (done, { emailSent }, otherwise) => (emailSent ? `${done} The e-mail was sent.` : `${done} But the e-mail was not sent. ${otherwise}`);

/** A mensagem de um conteudo que nao carregou. */
export const failed = error => text(error.message, 'notice notice-danger');

/** Mostra Loading e troca pelo conteudo quando ele chega. */
export function later(promise, render) {
    const box = node('div', {}, text('Loading...', 'hint'));
    promise.then(render).then(content => box.replaceChildren(...[].concat(content).filter(Boolean)), error => { console.error(error); box.replaceChildren(failed(error)); });
    return box;
}

/** Setas de pagina. page comeca em 0. */
export function pager(page, total, open) {
    if (total < 2) return null;
    const previous = press('Previous', () => open(page - 1));
    const next = press('Next', () => open(page + 1));
    previous.disabled = page === 0;
    next.disabled = page + 1 >= total;
    return node('div', { className: 'pager' }, previous, node('span', { textContent: `Page ${page + 1} of ${total}` }), next);
}
