import { MAPS, SERIES, milliseconds, productText } from './labels.js';
import { link, node, press } from './ui.js';

/** As escolhas de dado como botoes, na previa do cadastro. */
const buttonsIn = id => (keys, chosen, open) => document.getElementById(id).replaceChildren(...keys.map(key => {
    const button = press(productText(key), () => open(key));
    button.setAttribute('aria-pressed', String(key === chosen));
    return button;
}));

/**
 * O conteudo dos arquivos de um instrumento.
 * prefix: o comeco dos ids, porque a previa mostra a mesma pagina dentro do cadastro. wanted: grupo|resolucao.
 * item: { instrument, resolutions, layouts, columns, notes, examples, codes }.
 * showChoices(produtos, aberto, abrir): onde ficam as escolhas de dado. Sem ela, botoes em cima da pagina.
 */
export function renderFilesPage(prefix, item, wanted, showChoices = buttonsIn(`${prefix}_resolucao`)) {
    const part = name => document.getElementById(`${prefix}_${name}`);
    const { columns: all, notes, layouts } = item;
    const columns = all.filter(({ removed, kind }) => !removed && kind === 'column');
    const header = all.filter(({ removed, kind }) => !removed && kind === 'header');
    const block = (title, ...content) => node('section', { className: 'publica_arquivo' }, node('h2', { className: 'titulo_telescopio', textContent: title }), ...content);
    const keyOf = ({ group, label }) => `${group}|${label}`;
    const products = item.resolutions.filter(entry => layouts.some(layout => layout.resolutions.includes(keyOf(entry))))
        .sort((a, b) => (a.group === SERIES ? 0 : 1) - (b.group === SERIES ? 0 : 1) || milliseconds(a.label) - milliseconds(b.label));
    if (!products.length) {
        showChoices([]);
        part('codigos').replaceChildren();
        part('arquivos').replaceChildren(node('p', { className: 'notice', textContent: 'The columns appear here after the first files are sent to the portal.' }));
        return;
    }
    const chosenKey = [wanted, `${SERIES}|1s_derived`, keyOf(products.at(-1))].find(key => products.some(entry => keyOf(entry) === key));
    const product = products.find(entry => keyOf(entry) === chosenKey);
    showChoices(products.map(keyOf), chosenKey, key => renderFilesPage(prefix, item, key, showChoices));
    /** O periodo escrito pelo administrador vale no lugar do medido. */
    const explained = ({ description, when, period: measured }) => {
        const text = when || measured;
        const period = !text ? '' : `${/^(until|from)/.test(text) ? `Only ${text}` : text[0].toUpperCase() + text.slice(1)}.`;
        return [period && description ? `${description.replace(/\.$/, '')}.` : description, period].filter(Boolean).join(' ') || '-';
    };
    function grid(heads, rows) {
        const table = node('table', { className: `table tabela_publica colunas_${heads.length}` });
        const top = table.createTHead().insertRow();
        heads.forEach(text => top.append(node('th', { textContent: text })));
        const body = table.createTBody();
        rows.forEach(cells => {
            const tr = body.insertRow();
            cells.forEach((text, index) => tr.insertCell().append(index ? text : node('strong', { textContent: text })));
        });
        return node('div', { className: 'table-wrap' }, table);
    }
    const formats = product.formats.map(format => format.replace('_MAP', '')).join(' and ');
    const tables = layouts.filter(layout => layout.resolutions.includes(chosenKey));
    const files = tables.map(layout => {
        const place = column => { const index = layout.columns.indexOf(column.names[0]); return index < 0 ? 999 : index; };
        const rows = columns.filter(({ files: where }) => where.includes(layout.name)).sort((a, b) => place(a) - place(b));
        return block(`${item.instrument}, ${productText(chosenKey)}${tables.length > 1 ? `, ${layout.name}` : ''}`,
            node('p', { className: 'hint', textContent: `${layout.description ? `${layout.description.replace(/\.$/, '')}. ` : ''}Format${product.formats.length > 1 ? 's' : ''}: ${formats}.` }),
            grid([product.group === MAPS ? 'Field' : 'Column', 'Type', 'Unit', 'Description'], rows.map(column =>
                [column.name, column.types[layout.name] || column.type, column.units.filter(Boolean).join(' or ') || '-', explained(column)])));
    });
    const codeView = node('div', { className: 'code-view' });
    const codeTable = node('table', { className: 'table tabela_codigos' });
    const codeHead = codeTable.createTHead().insertRow();
    ['Example', 'Format', 'Code'].forEach(text => codeHead.append(node('th', { textContent: text })));
    const codeBody = codeTable.createTBody();
    item.codes.forEach(({ title, format, code }) => {
        const tr = codeBody.insertRow();
        const show = press('Show', () => {
            const open = !tr.classList.contains('aberta');
            [...codeBody.rows].forEach(row => { row.classList.remove('aberta'); row.querySelector('button').textContent = 'Show'; });
            tr.classList.toggle('aberta', open);
            show.textContent = open ? 'Hide' : 'Show';
            codeView.replaceChildren(...(open ? [node('pre', { tabIndex: 0, textContent: code })] : []));
        });
        const copy = press('Copy', async () => {
            try { await navigator.clipboard.writeText(code); copy.textContent = 'Copied'; } catch { copy.textContent = 'Failed'; }
            setTimeout(() => { copy.textContent = 'Copy'; }, 2000);
        });
        show.setAttribute('aria-label', `Show or hide the code: ${title}`);
        copy.setAttribute('aria-label', `Copy the code: ${title}`);
        tr.insertCell().textContent = title;
        tr.insertCell().textContent = format;
        tr.insertCell().append(show, copy);
    });
    const closed = (title, content) => node('details', { className: 'publica_fechado' }, node('summary', { textContent: title }), content);
    part('codigos').replaceChildren(...(item.codes.length ? [
        node('div', { className: 'codigos_topo' }, node('p', { id: `${prefix}_rotulo_codigos`, textContent: `Code examples for ${item.instrument}` }),
            link('See all code examples', 'code-examples')),
        node('div', { className: 'codigos_grid', tabIndex: 0 }, codeTable), codeView] : []),
        node('p', {}, `Need help with the ${item.instrument} data? `, link('Contact us', 'contact'), '.'));
    part('arquivos').replaceChildren(
        ...files,
        closed('Header fields', grid(['Field', 'Type', 'Description'], header.map(({ name, type, description }) => [name, type, description || '-']))),
        ...(item.examples[chosenKey] ? [closed('Example of a CSV file', node('pre', { className: 'publica_exemplo', tabIndex: 0, textContent: item.examples[chosenKey] }))] : []),
        node('div', { className: `publica_notas ${notes.length % 3 ? 'em_2' : 'em_3'}` }, ...notes.map(({ title, text }) => block(title, node('p', { textContent: text })))));
}
