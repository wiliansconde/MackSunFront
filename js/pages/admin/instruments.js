/* Cadastro de instrumentos. O instrumento e as resolucoes chegam do pipeline. Aqui se completa o que e do portal. */
import { call, withPhoto } from '../../core/api.js';
import { calendarOf } from '../../core/calendar.js';
import { codesOf, loadCodes } from '../../core/codes.js';
import { closeHelp, helpButton } from '../../core/help.js';
import { SERIES, cadenceList, cadenceText, formatMoment, originOf, productText, resolutionText } from '../../core/labels.js';
import { badgeOf, byId as $, closeButton, closeModals, dialog, guardUnsaved, node, openModal, press, text as paragraph } from '../../core/ui.js';
import { ACCESS_LEVELS, GUIDE } from './instrument-guide.js';
import { LIST, follow, setExamples, toggleBlockHelp, toggleListHelp } from './instrument-help.js';
import { PREVIEWS } from './instrument-previews.js';

const PHOTO_WIDTH = 960;
const PHOTO_QUALITY = 0.85;
const form = $('form_instrumento');
const pathOf = ({ instrument }) => `admin/instruments/${encodeURIComponent(instrument)}`;
let instruments = [];
let current = null;      // o instrumento aberto
let saved = '';          // como estava quando abriu ou salvou
let chosenPhoto = null;
let files = [];
let notes = [];
let place = '';          // o arquivo cujos campos o grid mostra
let kind = 'column';     // o que o grid mostra: colunas do dado ou campos do cabecalho
let columns = [];        // as colunas do instrumento aberto, com o que ja foi mudado e ainda nao salvo

// Lista

/** Aqui nao se cria instrumento: sem o pipeline, ele nunca teria dado. O popup diz por onde comecar. */
function howToAdd() {
    const step = (name, what) => node('li', {}, node('strong', { textContent: `${name} ` }), what);
    dialog('How to add an instrument', [
        paragraph('A new instrument starts in the pipeline, not on this page. The pipeline is what reads the files of the telescope and creates the data, so an instrument created here would never have anything to download.'),
        node('ol', { className: 'help-steps' },
            step('In the pipeline:', 'whoever takes care of it creates the plugin, which reads the original files, and the catalog, with the resolutions and the formats.'),
            step('JOB 05:', 'sends the instrument to the portal. It can come before the first data.'),
            step('On this page:', 'the instrument appears in the list by itself, as Not registered. Visitors do not see it yet.'),
            step('You:', 'choose Register, write the texts, add the photo and choose who can search each resolution.')),
        paragraph('If the instrument is ready in the pipeline and is not in the list, JOB 05 has not run since then.', 'notice')], closeButton());
}

async function load() {
    try {
        instruments = (await call('admin/instruments')).map(withPhoto);
        $('tbody_instrumentos').innerHTML = instruments.length ? '' : '<tr><td colspan="6">No instrument arrived from the pipeline yet.</td></tr>';
        $('tbody_instrumentos').append(...instruments.map(row));
    } catch (error) {
        $('tbody_instrumentos').innerHTML = '';
        showMessage($('mensagem'), error.message, false);
    }
}

function status(item) {
    if (!item.registered) return ['Not registered', 'badge-wait'];
    if (!item.visible) return ['Hidden', ''];
    return item.firstDay ? ['Published', 'badge-ok'] : ['Coming soon', 'badge-wait'];
}

function row(item) {
    const tr = document.createElement('tr');
    const [text, style] = status(item);
    const cells = [item.registered ? item.order : '-', item.instrument, '', cadenceList(item.resolutions) || '-',
        item.firstDay ? `${item.firstDay} to ${item.lastDay}` : '-', ''];
    cells.forEach(value => { tr.insertCell().textContent = value; });
    tr.cells[2].append(badgeOf(text, style));
    if (item.registered && item.resolutions.some(({ decided }) => !decided)) tr.cells[2].append(' ', badgeOf('New resolution', 'badge-wait'));
    if (item.registered && item.toExplain) tr.cells[2].append(' ', badgeOf(`${item.toExplain} to explain`, 'badge-wait'));
    const actions = Object.assign(document.createElement('div'), { className: 'actions' });
    actions.append(press(item.registered ? 'Edit' : 'Register', () => open(item)));
    if (item.registered) actions.append(press('Delete', () => askDelete(item), 'danger'));
    tr.cells[5].append(actions);
    return tr;
}

// Formulario

const nextOrder = () => Math.max(0, ...instruments.filter(item => item.registered).map(item => item.order)) + 1;

/** Os exemplos da ajuda sao dos dois primeiros instrumentos cadastrados. */
async function loadExamples() {
    const first = instruments.filter(({ registered }) => registered).slice(0, 2);
    setExamples(await Promise.all(first.map(async item => ({ ...item, ...await call(`${pathOf(item)}/files`) }))));
}

/** O conteudo dos arquivos vem em outra chamada, porque e grande. */
async function open(item) {
    try {
        const contents = await call(`${pathOf(item)}/files`);
        const codes = codesOf(await loadCodes(), item.instrument);
        show({ ...item, ...contents, codes });
    } catch (error) {
        showMessage($('mensagem'), error.message, false);
    }
}

function show(item) {
    current = item;

    const values = item.registered ? item : { order: nextOrder(), visible: true };
    form.reset();
    [...form.elements].filter(input => input.name).forEach(input => {
        if (input.type === 'checkbox') input.checked = values[input.name];
        else input.value = values[input.name] ?? '';
    });
    $('titulo_edicao').textContent = item.registered ? item.instrument : `Register ${item.instrument}`;
    $('situacao_edicao').replaceChildren(badgeOf(...status(item)));
    $('foto_atual').hidden = !item.photoUrl;
    if (item.photoUrl) $('foto_atual').src = item.photoUrl;
    $('tbody_resolucoes').replaceChildren(...item.resolutions.map(resolutionRow));
    columns = structuredClone(item.columns || []);
    files = structuredClone(item.layouts || []);
    notes = structuredClone(item.notes || []);
    kind = 'column';
    place = files[0]?.name || '';
    renderFiles();
    renderNotes();
    document.querySelectorAll('.ultima_carga').forEach(place => { place.textContent = item.countedAt ? `${formatMoment(item.countedAt)} UTC` : 'not yet'; });
    $('molde_dias').replaceChildren(node('p', { className: 'hint', textContent: 'This is what visitors see. It changes by itself, and cannot be edited.' }), calendarOf(item.instrument, false));
    $('exemplo').textContent = item.examples[`${SERIES}|1s_derived`] || Object.values(item.examples)[0] || 'No CSV file yet.';
    $('nova_coluna').hidden = true;
    $('removidas').open = false;
    $('btn_nova_coluna').hidden = false;
    $('busca_coluna').value = '';
    $('so_sem_descricao').checked = false;
    renderColumns();
    chosenPhoto = null;
    saved = snapshot();
    showView('tela_edicao');
    refresh();
    followScroll();
}

// Partes da tela, montadas do roteiro

function input({ name, kind, label, hint, max, required, half, short }) {
    const id = `campo_${name}`;
    const box = node('div', { id: `caixa_${name}`, className: `field ${half ? 'half' : ''}` });
    const title = node('label', { htmlFor: id }, label, required && node('b', { textContent: ' *' }), node('span', { className: 'count vazio_aviso', textContent: 'Empty' }));
    const tip = node('p', { className: 'hint', id: `${id}_dica`, textContent: hint });
    const control = kind === 'area' ? node('textarea', { rows: short ? 3 : 9 })
        : node('input', { type: { check: 'checkbox', photo: 'file' }[kind] || kind });
    Object.assign(control, { id, required: Boolean(required) });
    if (max) control.maxLength = max;
    if (kind === 'url') control.placeholder = 'https://';
    if (kind === 'number') Object.assign(control, { min: 1, max: 999 });
    control.setAttribute('aria-describedby', tip.id);
    if (kind === 'photo') {
        control.accept = 'image/*';
        control.addEventListener('change', () => {
            chosenPhoto = control.files[0] || null;
            const url = chosenPhoto ? URL.createObjectURL(chosenPhoto) : current.photoUrl;
            $('foto_atual').hidden = !url;
            if (url) $('foto_atual').src = url;
        });
        box.append(title, tip, node('div', { className: 'foto_instrumento' }, node('img', { id: 'foto_atual', alt: 'Current photo', hidden: true }), control));
        return box;
    }
    control.name = name;
    if (kind === 'check') box.append(node('div', { className: 'campo_marcar' }, control, title), tip);
    else box.append(title, tip, control);
    return box;
}

function whereItAppears(block, section) {
    const help = helpButton(block, () => toggleBlockHelp(block));
    return node('div', { className: 'onde' },
        node('div', { className: 'onde_textos' }, node('p', {}, node('strong', { textContent: 'Filled in by: ' }), `${block.by}.`), node('p', {}, node('strong', { textContent: 'Appears on: ' }), `${block.where}.`),
            (block.items || []).some(({ who }) => who === 'pipeline') && node('p', {}, node('strong', { textContent: 'Updated: ' }), 'automatically, every time JOB 05 runs. ', node('strong', { textContent: 'Last update: ' }), node('span', { className: 'ultima_carga' }), '.')),
        node('div', { className: 'onde_botoes' }, press('Page preview', () => preview(section)), help));
}

function build() {
    form.replaceChildren(...GUIDE.map(section => node('section', { id: `secao_${section.id}`, className: 'secao_edicao' },
        node('h2', { textContent: section.nav }),
        node('p', { className: 'hint', textContent: section.about }),
        ...section.blocks.map(block => node('div', { className: 'bloco' }, node('h3', { textContent: block.title }), whereItAppears(block, section),
            block.part ? $(`molde_${block.part}`) : node('div', { className: 'fields' }, ...block.fields.map(input)))))));
    let group = '';
    $('menu_edicao').replaceChildren(...GUIDE.flatMap(section => {
        const title = section.group !== group && section.group ? [node('p', { textContent: section.group })] : [];
        group = section.group;
        const count = node('button', { type: 'button', className: 'count', hidden: true, title: 'Go to the first one', onclick: () => goToMissing(section.id) });
        const choice = node('div', { id: `menu_${section.id}`, className: 'ancora' }, node('button', { type: 'button', onclick: () => goTo($(`secao_${section.id}`)) },
            node('strong', { textContent: section.nav }), node('small', { textContent: section.brief })), count);
        return [...title, choice];
    }));
    $('niveis').replaceChildren(...ACCESS_LEVELS.map(([, name, text]) => node('p', {}, node('strong', { textContent: `${name}. ` }), text)));
}

const goTo = element => element.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });

/** Leva ao primeiro item que falta na parte. */
function goToMissing(id) {
    if (id === 'fields') {
        place = files.find(({ name }) => documented().some(column => isHere(column, name) && isMissing(column)))?.name || HEADER;
        kind = place === HEADER ? 'header' : 'column';
        renderColumns();
    }
    const missing = $(`secao_${id}`).querySelector('.falta');
    if (!missing) return;
    missing.scrollIntoView({ block: 'center' });
    (missing.querySelector('textarea') || missing.querySelector('input, select'))?.focus({ preventScroll: true });
}

/** O menu mostra a parte que esta na tela. No fim da pagina, a ultima. */
function followScroll() {
    if ($('tela_edicao').hidden) return;
    const atEnd = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4;
    const seen = GUIDE.filter(({ id }) => $(`secao_${id}`).getBoundingClientRect().top < window.innerHeight * 0.4);
    const here = atEnd ? GUIDE.at(-1) : seen.at(-1) || GUIDE[0];
    GUIDE.forEach(({ id }) => $(`menu_${id}`).setAttribute('aria-current', id === here.id ? 'true' : 'false'));
}

// O que esta na tela, salvo ou nao

const typed = () => ({ ...Object.fromEntries(new FormData(form)), order: Number(form.elements.order.value), visible: form.elements.visible.checked });
const snapshot = () => JSON.stringify([typed(), chosenAccess(), columns, files, notes, chosenPhoto?.name, chosenPhoto?.lastModified]);

function draft() {
    const access = chosenAccess();
    return { ...current, ...typed(), columns, layouts: files, notes, photoUrl: $('foto_atual').hidden ? null : $('foto_atual').src,
        resolutions: current.resolutions.map((entry, index) => ({ ...entry, access: access[index].access })) };
}

function preview(section) {
    const file = section.id === 'fields' && files.find(({ name }) => name === place);
    const { page, render: draw } = PREVIEWS[section.preview];
    $('previa_titulo').textContent = `Page preview: ${page}`;
    $('previa_conteudo').replaceChildren(draw(draft(), file ? file.resolutions[0] : undefined));
    openModal('modal_previa', 'previa_fechar');
    document.querySelector('.previa_janela').scrollTop = 0;
}

/** Menu e barra acompanham o que falta e o que mudou. */
function refresh() {
    const changed = snapshot() !== saved;
    $('btn_cancelar').disabled = !changed;
    if (changed) {
        showMessage($('mensagem_modal'), 'You have unsaved changes.');
        $('mensagem_modal').className = 'por_salvar';
    }
    else if ($('mensagem_modal').textContent.startsWith('You have')) showMessage($('mensagem_modal'), '');
    const count = (id, total, text) => {
        const mark = $(`menu_${id}`).querySelector('.count');
        mark.hidden = !total;
        mark.textContent = `${total} ${text}`;
    };
    const isEmpty = ({ name, kind, canBeEmpty }) => !canBeEmpty && kind !== 'check' && (kind === 'photo' ? $('foto_atual').hidden : !form.elements[name].value.trim());
    const empty = section => section.blocks.flatMap(({ fields = [] }) => fields).filter(field => {
        $(`caixa_${field.name}`).classList.toggle('falta', isEmpty(field));
        return isEmpty(field);
    }).length;
    count('home', empty(GUIDE[0]), 'empty');
    count('instruments', empty(GUIDE[1]), 'empty');
    count('search', current.resolutions.filter(({ decided }) => !decided).length, 'new');
    [...$('lista_arquivos').children].forEach((box, index) => box.classList.toggle('falta', !files[index].description.trim()));
    [...$('tbody_resolucoes').rows].forEach((tr, index) => tr.classList.toggle('falta', !current.resolutions[index].decided));
    count('files', files.filter(({ description }) => !description.trim()).length, 'empty');
    count('fields', documented().filter(isMissing).length, 'to explain');
}

function leave(next) {
    if (snapshot() === saved) { next(); return; }
    $('texto_sair').textContent = `The changes in ${current.instrument} were not saved.`;
    $('btn_sair').onclick = () => { closeModals(); next(); };
    openModal('modal_sair', 'btn_ficar');
}

// Colunas: a linha vem do arquivo. So a descricao e escrita aqui.

const documented = () => columns.filter(({ removed }) => !removed);
const isMissing = ({ description }) => !description.trim();

function renderColumns() {
    const text = $('busca_coluna').value.trim().toLowerCase();
    renderPlaces();
    const found = documented().filter(column => isHere(column) && (!$('so_sem_descricao').checked || isMissing(column))
        && [...column.names, column.description].some(value => value.toLowerCase().includes(text)));
    $('tbody_colunas').replaceChildren(...found.map(columnRow));
    if (!found.length) $('tbody_colunas').innerHTML = '<tr><td colspan="5">No column found.</td></tr>';
    const removed = columns.filter(column => column.removed);
    $('removidas').hidden = !removed.length;
    $('removidas').querySelector('summary').textContent = `Hidden from the page (${removed.length})`;
    $('lista_removidas').replaceChildren(...removed.map(column => {
        const line = document.createElement('li');
        line.append(Object.assign(document.createElement('strong'), { textContent: column.name }), ' ',
            press('Show again', () => { column.removed = false; renderColumns(); }));
        return line;
    }));
    countColumns();
}

const HEADER = 'Header fields';
const isHere = (column, name = place) => (name === HEADER ? column.kind === 'header'
    : column.kind === 'column' && column.files.includes(name));

/** Um botao por tipo de arquivo, com o que falta explicar em cada um. As cadencias com os mesmos campos ficam juntas. */
function renderPlaces() {
    $('campos_de').replaceChildren(...[...files.map(({ name }) => name), HEADER].map(name => {
        const missing = documented().filter(column => isHere(column, name) && isMissing(column)).length;
        const choice = press(missing ? `${name} (${missing})` : name, () => { place = name; kind = name === HEADER ? 'header' : 'column'; toggleNewColumn(false); renderColumns(); });
        choice.setAttribute('aria-pressed', String(name === place));
        return choice;
    }));
    const file = files.find(({ name }) => name === place);
    const where = file ? file.resolutions.map(productText).join(', ') : 'every file';
    $('campos_onde').textContent = where === place ? '' : `In ${where}.`;
}

function countColumns() {
    const shown = documented().filter(column => isHere(column));


    $('colunas_texto').textContent = `${shown.length} rows. ${shown.some(isMissing) ? `${shown.filter(isMissing).length} without explanation` : 'All have an explanation'}`;
}

/** A que veio do pipeline fica guardada como removida, senao voltaria no proximo envio. A incluida a mao e apagada. */
function removeColumn(column) {
    if (column.manual) columns = columns.filter(other => other !== column);
    else column.removed = true;
    renderColumns();
    $('colunas_texto').textContent = `${column.name} ${column.manual ? 'removed from' : 'hidden from'} the page. Save to apply.`;
}

function toggleNewColumn(show) {
    $('nova_coluna').hidden = !show;
    $('btn_nova_coluna').hidden = show;
    ['nova_nome', 'nova_unidade', 'nova_texto'].forEach(id => { $(id).value = ''; });
    $('nova_onde').replaceChildren(...current.layouts.map(({ name }) => new Option(name)));
    $('nova_erro').textContent = '';
    if (kind === 'column') $('nova_onde').value = place;
    if (show) $('nova_nome').focus();
}

function includeColumn() {
    const name = $('nova_nome').value.trim().toUpperCase();
    const existing = columns.find(({ names }) => names.includes(name));
    const error = !name || !$('nova_texto').value.trim() ? 'Enter the column and the description.'
        : !/^[A-Z][A-Z0-9_]*$/.test(name) ? 'Use letters, numbers and underscore.'
        : existing ? (existing.removed ? `${name} is hidden. Show it again at the end of the list.` : `${name} is already on the list.`) : '';
    $('nova_erro').textContent = error;
    if (error) return;
    columns.push({ kind, type: $('nova_tipo').value, types: {}, when: '', period: '', name, names: [name], units: [$('nova_unidade').value.trim()].filter(Boolean), files: kind === 'column' ? [$('nova_onde').value] : [], description: $('nova_texto').value.trim(), manual: true });
    $('busca_coluna').value = '';
    $('so_sem_descricao').checked = false;
    toggleNewColumn(false);
    renderColumns();
    $('tbody_colunas').lastElementChild.scrollIntoView({ block: 'center' });
}

const line = text => Object.assign(document.createElement('div'), { textContent: text });

function field(label, value, onInput, tag = 'textarea') {
    const box = Object.assign(document.createElement('label'), { textContent: label });
    const input = Object.assign(document.createElement(tag), { value, oninput: () => onInput(input.value) });
    box.append(' ', input);
    return box;
}

function renderFiles() {
    $('lista_arquivos').replaceChildren(...files.map(file => {
        const box = Object.assign(document.createElement('div'), { className: 'linha_arquivo' });
        const name = Object.assign(document.createElement('div'), {});
        name.append(Object.assign(document.createElement('strong'), { textContent: file.name }), line(file.resolutions.map(productText).join(', ')));
        const input = field('', file.description, value => { file.description = value; });
        input.querySelector('textarea').rows = 2;
        input.querySelector('textarea').setAttribute('aria-label', `Description of ${file.name}`);
        box.append(name, input);
        return box;
    }));
}

function renderNotes() {
    $('lista_notas').replaceChildren(...notes.map((note, index) => {
        const box = Object.assign(document.createElement('div'), { className: 'nota' });
        const actions = Object.assign(document.createElement('div'), { className: 'actions' });
        const move = (text, to) => {
            const choice = press(text, () => {
                notes.splice(to, 0, ...notes.splice(index, 1));
                renderNotes();
                $('lista_notas').children[to].scrollIntoView({ block: 'nearest' });
            });
            choice.disabled = to < 0 || to >= notes.length;
            return choice;
        };
        actions.append(move('Move up', index - 1), move('Move down', index + 1), press('Remove', () => { notes.splice(index, 1); renderNotes(); }, 'danger'));
        box.append(field('Title', note.title, value => { note.title = value; }, 'input'), actions, field('Text', note.text, value => { note.text = value; }));
        return box;
    }));
}

function columnRow(column) {
    const tr = document.createElement('tr');
    const unit = column.units.join(' or ');
    const name = Object.assign(document.createElement('strong'), { textContent: column.name });
    tr.insertCell().append(name);
    tr.insertCell().append(line(column.type), unit ? line(unit) : '');
    const when = Object.assign(document.createElement('input'), { type: 'text', value: column.when, placeholder: column.period || 'Every date', maxLength: 100 });
    when.setAttribute('aria-label', `When ${column.name} exists`);
    when.addEventListener('input', () => { column.when = when.value; });
    tr.insertCell().append(...(column.kind === 'column' ? [when] : [line('Every file')]));
    const input = Object.assign(document.createElement('textarea'), { value: column.description, maxLength: 300, rows: 1 });
    input.setAttribute('aria-label', `Description of ${column.name}`);
    const mark = badgeOf('New', 'badge-wait');
    const fit = () => { input.style.height = 'auto'; input.style.height = `${input.scrollHeight + 2}px`; };
    input.addEventListener('input', () => {
        column.description = input.value;
        mark.hidden = Boolean(input.value.trim());
        tr.classList.toggle('falta', !input.value.trim());
        fit();
        countColumns();
        renderPlaces();
    });
    mark.hidden = Boolean(input.value.trim());
    tr.classList.toggle('falta', !input.value.trim());
    name.after(' ', mark);
    if (column.manual) mark.after(' ', badgeOf('Not read from the files', ''));
    if (column.days === 1) mark.after(' ', badgeOf('Only 1 day', 'badge-error'));
    tr.insertCell().append(input);
    tr.insertCell().append(press(column.manual ? 'Remove' : 'Hide', () => removeColumn(column)));
    requestAnimationFrame(fit);
    return tr;
}

function resolutionRow(resolution) {
    const tr = document.createElement('tr');
    const origin = originOf(resolution.label) === 'Native' ? 'Native' : `Derived from ${resolution.sources.map(cadenceText).join(', ')}`;
    [resolution.group, originOf(resolution.label) ? cadenceText(resolution.label) : '1 scan', origin,
        resolution.formats.join(', '), resolution.days ?? '-', ''].forEach(value => { tr.insertCell().textContent = value; });
    const select = document.createElement('select');
    select.setAttribute('aria-label', `Access to ${resolution.group}, ${resolutionText(resolution.label)}`);
    select.append(...ACCESS_LEVELS.map(([value, text]) => new Option(text, value, false, value === resolution.access)));
    tr.cells[5].append(select);
    if (!resolution.decided) tr.cells[5].append(' ', badgeOf('New', 'badge-wait'));
    return tr;
}

/** A escolha de cada linha da tabela, na mesma ordem das resolucoes. */
const chosenAccess = () => [...$('tbody_resolucoes').querySelectorAll('select')].map((select, index) => {
    const { group, label } = current.resolutions[index];
    return { group, label, access: select.value };
});

async function save(event) {
    event.preventDefault();
    if (!form.checkValidity()) {
        form.reportValidity();
        return;
    }
    if ($('btn_salvar').disabled) return;
    const { instrument } = current;
    const values = typed();
    const path = pathOf(current);
    $('btn_salvar').disabled = true;
    try {
        const photo = chosenPhoto && await reduce(chosenPhoto);
        current.updatedAt = await call(path, { method: 'PUT', body: { ...values, updatedAt: current.updatedAt, access: chosenAccess(), files: files.map(({ name, description }) => ({ name, description })), fields: columns.map(toText),
            notes: notes.filter(({ title, text }) => title.trim() && text.trim()) } });
        if (photo) await call(`${path}/photo`, { method: 'PUT', body: photo, type: photo.type })
            .catch(error => { throw new Error(`The texts were saved, but the photo was not. ${error.message} Choose Save to send it.`); });
        await load();
        const position = window.scrollY;
        await open(instruments.find(entry => entry.instrument === instrument));
        window.scrollTo(0, position);
        showMessage($('mensagem_modal'), `${instrument} saved on the portal.`, true);
    } catch (error) {
        showMessage($('mensagem_modal'), error.message, false);
    } finally {
        $('btn_salvar').disabled = false;
    }
}

/** A foto vai reduzida, para a pagina abrir rapido. Navegador que nao grava WebP grava JPEG. */
async function reduce(file) {
    const image = await createImageBitmap(file).catch(() => { throw new Error('This file is not an image.'); });
    const scale = Math.min(1, PHOTO_WIDTH / image.width);
    const canvas = Object.assign(document.createElement('canvas'), { width: Math.round(image.width * scale), height: Math.round(image.height * scale) });
    canvas.getContext('2d').drawImage(image, 0, 0, canvas.width, canvas.height);
    const write = type => new Promise(resolve => { canvas.toBlob(resolve, type, PHOTO_QUALITY); });
    const webp = await write('image/webp');
    return webp?.type === 'image/webp' ? webp : write('image/jpeg');
}

// Exclusao

function askDelete(item) {
    current = item;
    $('texto_excluir').textContent = `Delete the registration of ${item.instrument}, with its texts, photo and access choices? This cannot be undone. `
        + 'The instrument leaves the portal until someone registers it again. The data files are not touched.';
    showMessage($('mensagem_excluir'), '');
    openModal('modal_excluir', 'btn_cancelar_exclusao');
}

async function remove() {
    try {
        await call(pathOf(current), { method: 'DELETE' });
        closeModals();
        showMessage($('mensagem'), `${current.instrument} deleted.`, true);
        await load();
    } catch (error) {
        showMessage($('mensagem_excluir'), error.message, false);
    }
}

// Comuns

/** O que o portal guarda de um campo. O resto vem do pipeline a cada leitura. */
const toText = ({ kind, names, files: where, description, when, removed, manual, type, units }) => ({ kind, names, files: where, description, when, hidden: removed, manual, type, unit: units[0] || '' });

function showMessage(target, text, success) {
    target.textContent = text;
    target.className = `notice notice-${success ? 'ok' : 'danger'}`;
    target.hidden = !text;
}

function toList() {
    closeHelp();
    load();
    showView('tela_admin');
}

/** Na edicao, as partes da pagina ocupam o lugar do menu da administracao. */
function showView(id) {
    ['tela_admin', 'tela_edicao'].forEach(view => { $(view).hidden = view !== id; });
    $('area_nav').hidden = id === 'tela_edicao';
    window.scrollTo(0, 0);
}

/** O HTML ja esta na pagina. Aqui entram os eventos e os dados. */
export default async function render() {
    build();
    $('busca_coluna').addEventListener('input', renderColumns);
    $('busca_coluna').addEventListener('keydown', event => { if (event.key === 'Enter') event.preventDefault(); });
    $('so_sem_descricao').addEventListener('change', renderColumns);
    $('btn_nova_nota').addEventListener('click', () => { notes.push({ title: '', text: '' }); renderNotes(); $('lista_notas').lastElementChild.querySelector('input').focus(); });
    $('btn_nova_coluna').addEventListener('click', () => toggleNewColumn(true));
    $('btn_desistir').addEventListener('click', () => toggleNewColumn(false));
    $('btn_incluir').addEventListener('click', includeColumn);
    $('nova_coluna').addEventListener('keydown', event => { if (event.key === 'Enter' && event.target.tagName === 'INPUT') { event.preventDefault(); includeColumn(); } });
    form.addEventListener('submit', save);
    $('btn_cancelar').addEventListener('click', () => leave(() => show(current)));
    $('btn_voltar').addEventListener('click', () => leave(toList));
    $('btn_ficar').addEventListener('click', closeModals);
    $('previa_fechar').addEventListener('click', closeModals);
    $('modal_previa').addEventListener('click', event => { if (event.target === $('modal_previa')) closeModals(); });
    window.addEventListener('scroll', followScroll, { passive: true });
    form.addEventListener('focusin', ({ target }) => follow(target.id.replace('campo_', '')));
    ['input', 'change', 'click'].forEach(type => form.addEventListener(type, () => setTimeout(() => { if (current) refresh(); })));
    $('btn_cancelar_exclusao').addEventListener('click', closeModals);
    $('btn_confirmar_exclusao').addEventListener('click', remove);
    load();$('ajuda_lista').append(press('How to add an instrument', howToAdd, 'outline'), helpButton(LIST, toggleListHelp));
    $('previa_conteudo').addEventListener('click', event => { if (event.target.closest('a')) event.preventDefault(); });
    guardUnsaved(() => !$('tela_edicao').hidden && snapshot() !== saved);
    await load();
    loadExamples().catch(console.error);
}
