/*
 * A ajuda, em um painel ao lado da pagina. Cada pagina tem uma, escrita em um objeto:
 * { title, intro, steps, itemsTitle, items, knowTitle, know, tech, more }. items, know e tech sao [pergunta, resposta].
 */
import { byId, link, node, press, text } from './ui.js';

let shown = null;
export const isShown = guide => shown === guide;
export const partTitle = value => node('h3', { className: 'help-part', textContent: value });

function panel() {
    if (byId('ajuda')) return;
    const box = node('aside', { id: 'ajuda', className: 'help', hidden: true },
        node('div', { className: 'help-head' }, node('h2', { id: 'ajuda_titulo' }), press('Close', closeHelp, 'outline')),
        node('div', { id: 'ajuda_conteudo', className: 'help-body' }));
    box.setAttribute('aria-labelledby', 'ajuda_titulo');
    document.body.append(box);
}

const markButtons = title => document.querySelectorAll('[data-ajuda]').forEach(button => button.setAttribute('aria-expanded', String(button.dataset.ajuda === title)));

/** guide: o que esta aberto, para o mesmo botao fechar. */
export function openHelp(title, content, guide) {
    panel();
    shown = guide;
    byId('ajuda_titulo').textContent = title;
    byId('ajuda_conteudo').replaceChildren(...content);
    byId('ajuda_conteudo').scrollTop = 0;
    byId('ajuda').hidden = false;
    document.body.classList.add('help-open');
    markButtons(title);
}

export function closeHelp() {
    if (!shown) return;
    shown = null;
    byId('ajuda').hidden = true;
    document.body.classList.remove('help-open');
    markButtons(null);
}

/** O botao de ajuda, igual em toda pagina. */
export function helpButton(guide, onclick = () => openPage(guide)) {
    const button = press('Help', onclick, 'help');
    button.dataset.ajuda = guide.title;
    button.setAttribute('aria-expanded', 'false');
    button.setAttribute('aria-label', `Help: ${guide.title}`);
    return button;
}

/** Resumo, passos, itens e perguntas. A resposta de um item pode ser texto ou conteudo. */
function openPage(guide) {
    if (isShown(guide)) { closeHelp(); return; }
    const box = ([question, answer], index, chosen) => node('details', { name: 'ajuda', open: chosen && !index }, node('summary', {}, node('span', { textContent: question })),
        ...[].concat(answer).map(part => (typeof part === 'string' ? text(part) : part.cloneNode(true))));
    openHelp(guide.title, [text(guide.intro, 'ajuda_resumo'),
        ...(guide.steps ? [partTitle('Step by step'), node('ol', { className: 'help-steps' }, ...guide.steps.map(step => node('li', { textContent: step })))] : []),
        ...(guide.items ? [partTitle(guide.itemsTitle || 'Item by item'), ...guide.items.map((item, index) => box(item, index, true))] : []),
        ...(guide.know ? [partTitle(guide.knowTitle || 'Good to know'), ...guide.know.map((item, index) => box(item, index, false))] : []),
        ...(guide.tech ? [partTitle('Technical details'), ...guide.tech.map((item, index) => box(item, index, false))] : []),
        ...(guide.more ? [node('p', { className: 'help-more' }, link(...guide.more))] : [])], guide);
}

document.addEventListener('keydown', event => { if (event.key === 'Escape' && !document.querySelector('.modal:not(.is-closed)')) closeHelp(); });
