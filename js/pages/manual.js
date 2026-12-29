/* Manual em HTML: o mesmo componente para os dois manuais e idiomas. */
import { call } from '../core/api.js';
import { role } from '../core/session.js';
import { card, heading, node, text } from '../core/ui.js';

const LABELS = {
    en: { user: 'User Manual', admin: 'Administrator Manual', contents: 'Contents', overview: 'Overview', language: 'Language',
        author: 'Prepared by Wilians Conde · Revision 06 · 28 December 2026', close: 'Close', error: 'The manual could not be loaded.' },
    'pt-br': { user: 'Manual do Usuário', admin: 'Manual do Administrador', contents: 'Sumário', overview: 'Visão geral', language: 'Idioma',
        author: 'Elaboração: Wilians Conde · Revisão 06 · 28 de dezembro de 2026', close: 'Fechar', error: 'Não foi possível abrir o manual.' }
};
const PATH = { user: '/pages/wiki/user-manual/', admin: '/pages/admin/administrator-manual/' };

function buildIndex(headings, labels) {
    const nav = node('nav', { className: 'side-nav manual-index' }, node('p', { className: 'manual-index-title', textContent: labels.contents }));
    nav.setAttribute('aria-label', labels.contents);
    const links = new Map();
    // Top-level chapters open a short outline of their own sections. The
    // chapter link remains a real anchor, so deep links work with keyboard and history.
    let parent = nav;
    headings.forEach((h, i) => {
        const level = Number(h.dataset.level);
        const a = node('a', { href: '#' + h.id, textContent: h.textContent, className: 'manual-index-link manual-index-level-' + level });
        links.set(h.id, a);
        if (level === 1) {
            if (headings[i + 1] && Number(headings[i + 1].dataset.level) > 1) {
                const details = node('details', { className: 'manual-index-chapter' });
                details.append(node('summary', { textContent: h.textContent }), node('div', {}, a));
                nav.append(details); parent = details.lastElementChild;
                a.textContent = labels.overview;
            } else {
                nav.append(a); parent = nav;
            }
        } else parent.append(a);
    });
    return { nav, links };
}

function makeLanguage(kind, lang, labels) {
    const selector = node('nav', { className: 'manual-languages' });
    selector.setAttribute('aria-label', labels.language);
    const choices = ['en', 'pt-br'].map(code => {
        const a = node('a', { href: PATH[kind] + code + '/', className: 'btn btn-outline', textContent: code === 'en' ? 'English' : 'Português (Brasil)' });
        a.hreflang = code; a.lang = code;
        if (code === lang) a.setAttribute('aria-current', 'page');
        selector.append(a);
        return [a, code];
    });
    return { selector, choices };
}

function wireImages(article, labels) {
    const dialog = node('dialog', { className: 'manual-lightbox' });
    const close = node('button', { type: 'button', className: 'btn btn-outline', textContent: labels.close, onclick: () => dialog.close() });
    const large = node('img', { alt: '' });
    const caption = node('p', { className: 'hint' });
    dialog.append(node('div', { className: 'manual-lightbox-head' }, caption, close), large);
    dialog.setAttribute('aria-label', labels.contents);
    dialog.addEventListener('click', event => { if (event.target === dialog) dialog.close(); });
    article.append(dialog);
    article.querySelectorAll('.manual-image').forEach(button => {
        button.addEventListener('click', () => {
            const img = button.querySelector('img');
            large.src = img.src; large.alt = img.alt;
            caption.textContent = img.alt;
            dialog.showModal(); close.focus();
        });
    });
}

function startNavigation(headings, links, choices, kind) {
    let ticking = false, active = '';
    const mark = id => {
        if (!links.has(id) || active === id) return;
        links.get(active)?.removeAttribute('aria-current');
        const a = links.get(id);
        a.setAttribute('aria-current', 'location');
        const chapter = a.closest('details');
        if (chapter) chapter.open = true;
        active = id;
        choices.forEach(([link, lang]) => { link.href = PATH[kind] + lang + '/#' + id; });
    };
    function scroll() {
        let current = headings[0];
        for (const h of headings) {
            if (h.getBoundingClientRect().top <= 125) current = h;
            else break;
        }
        mark(current.id);
        ticking = false;
    }
    function onScroll() {
        if (!ticking) { ticking = true; requestAnimationFrame(scroll); }
    }
    function openAnchor() {
        let id = location.hash.slice(1);
        try { id = decodeURIComponent(id); } catch { /* Leave an invalid escape unchanged. */ }
        const target = headings.find(h => h.id === id);
        if (target) { mark(id); target.scrollIntoView({ block: 'start' }); }
        else scroll();
    }
    // app.js mounts the card and moves the inner index to the area sidebar.
    requestAnimationFrame(() => requestAnimationFrame(() => {
        openAnchor();
        window.addEventListener('hashchange', openAnchor);
        window.addEventListener('scroll', onScroll, { passive: true });
        // Language navigation should preserve the currently visible heading even
        // when the reader arrived there by scrolling, not only by clicking the index.
        choices.forEach(([a, lang]) => a.addEventListener('click', () => { a.href = PATH[kind] + lang + '/#' + active; }));
    }));
}

export default async function render() {
    const kind = document.body.dataset.manual;
    const lang = document.body.dataset.language;
    const labels = LABELS[lang];
    if (!labels || !PATH[kind]) throw new Error('Unknown manual.');
    // The same role guard as Portal Admin, plus a server-authorized read
    // before rendering the administrative manual. Static assets are not ACL-protected.
    if (kind === 'admin') {
        if (role() !== 'ADMINISTRATOR') throw new Error('Only people with the Administrator profile can open this page.');
        await call('admin/pending');
    }
    const result = await fetch(PATH[kind] + lang + '/content.html');
    if (!result.ok) throw new Error(labels.error);
    const article = node('article', { className: 'manual-article' });
    article.innerHTML = await result.text(); // trusted, versioned local HTML fragment
    const headings = [...article.querySelectorAll('[data-manual-heading]')];
    if (!headings.length) throw new Error(labels.error);
    const { nav, links } = buildIndex(headings, labels);
    const { selector, choices } = makeLanguage(kind, lang, labels);
    wireImages(article, labels);
    startNavigation(headings, links, choices, kind);
    const box = card('', heading(labels[kind], { action: selector }), text(labels.author, 'hint manual-revision'), node('div', { className: 'with-index manual-layout' }, nav, article));
    box.classList.add('manual-card');
    return box;
}
