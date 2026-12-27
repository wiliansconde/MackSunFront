/* A ajuda do cadastro: a de cada bloco, montada do mesmo roteiro da tela, e a da lista. Cada item responde quem preenche, o que fazer e com que criterio. */
import { closeHelp, isShown, openHelp, partTitle as title } from '../../core/help.js';
import { productText } from '../../core/labels.js';
import { byId, node, text as p } from '../../core/ui.js';
import { ACCESS_LEVELS, GUIDE } from './instrument-guide.js';

const BLOCKS = GUIDE.flatMap(({ blocks }) => blocks);
const b = text => node('strong', { textContent: text });
const items = list => node('ul', {}, ...list.map(item => node('li', {}, ...[].concat(item))));
/** Os instrumentos com o conteudo dos arquivos, para os exemplos. A tela avisa quando eles mudam. */
let known = [];
export const setExamples = instruments => { known = instruments; };

/** Os exemplos sao os dois primeiros instrumentos cadastrados. */
const examples = render => known.filter(item => item.registered).sort((a, c) => a.order - c.order).slice(0, 2)
    .map(item => [item, render(item)]).filter(([, content]) => content)
    .map(([item, content]) => node('div', { className: 'help-example' }, node('h4', { textContent: `Example: ${item.instrument}` }), content));

const EXAMPLES = {
    acesso: item => items(ACCESS_LEVELS.map(([level, name]) => [name, item.resolutions.filter(({ access }) => access === level)]).filter(([, found]) => found.length)
        .map(([name, found]) => [b(`${name}: `), found.map(entry => productText(`${entry.group}|${entry.label}`)).join(', ')])),
    arquivos: item => items(item.layouts.map(({ name, description }) => [b(`${name}: `), description])),
    notas: item => items(item.notes.slice(0, 2).map(({ title, text }) => [b(`${title}: `), text])),
    campos: item => items(item.columns.filter(({ kind, description, removed }) => kind === 'column' && description && !removed)
        .sort((a, c) => c.description.length - a.description.length).slice(0, 2).map(({ name, description }) => [b(`${name}: `), description]))
};

function value({ name, kind, example }, item) {
    if (example) return EXAMPLES[example](item);
    if (!name || kind === 'check') return null;
    if (kind === 'photo') return item.photoUrl && node('img', { src: item.photoUrl, alt: item.photoDescription });
    return item[name] ? node('div', {}, ...String(item[name]).split(/\n\s*\n/).map(text => p(text))) : null;
}

function answers({ name, who = 'you', source, often, what, todo, choose, empty, wrong, max }) {
    const yours = who === 'you';
    const rows = [
        ['What is it?', what], ['Who fills it in?', yours ? 'Administrator. No program writes here.' : 'Pipeline, automatically.', yours ? 'answer-person' : 'answer-pipeline'],
        ['Where does it come from?', yours ? '' : source], ['How often is it updated?', often],
        ['What do I do here?', todo], ['How do I decide?', choose && max ? `${choose} Up to ${max} characters.` : choose],
        [name === 'visible' ? 'And if I turn it off?' : name ? 'And if I leave it empty?' : 'And if I do nothing?', empty],
        ['And if it is wrong?', wrong || (yours ? 'Correct it here and save. The portal changes at once.' : '')]
    ];
    return node('dl', { className: 'answers' }, ...rows.filter(([, text]) => text).flatMap(([question, text, style = '']) =>
        [node('dt', { textContent: question }), node('dd', { textContent: text, className: style })]));
}

/** Collection e campos, no fim de cada item, como as outras perguntas. So para quem administra. */
const techOf = ({ tech, name, kind }) => tech || (kind === 'photo' ? [['Where is it saved?', 'Collection instrument_photo, in the portal database, one document for each instrument'], ['Which fields?', 'contentType and content']]
    : name ? [['Where is it saved?', 'Collection instrument_registration, in the portal database, one document for each instrument'], ['Which field?', name]] : []);
const questions = rows => node('dl', { className: 'answers' }, ...rows.flatMap(([question, text]) => [node('dt', { textContent: question }), node('dd', { textContent: text })]));

const entry = (item, chosen) => node('details', { name: 'ajuda', open: chosen, ...(item.name && { id: `ajuda_${item.name}` }) },
    node('summary', {}, node('span', { textContent: item.label }), node('span', { className: `source source-${item.who === 'pipeline' ? 'pipeline' : 'person'}`, textContent: item.who === 'pipeline' ? 'Pipeline' : 'Administrator' })),
    answers(item), ...examples(instrument => value(item, instrument)), questions(techOf(item)));

/** Um item aberto por vez. Sem campo escolhido, abre o primeiro que e do administrador. */
function openBlock(block, name) {
    const all = block.fields || block.items;
    const chosen = all.find(item => item.name && item.name === name) || all.find(({ who = 'you' }) => who === 'you') || all[0];
    const { intro, steps, know } = block.doc;
    openHelp(block.title, [
        p(intro, 'ajuda_resumo'),
        ...(steps.length ? [title('Step by step'), node('ol', { className: 'help-steps' }, ...steps.map(text => node('li', { textContent: text })))] : []),
        title('Item by item'), ...all.map(item => entry(item, item === chosen)),
        title('Good to know'), ...know.map(([question, answer]) => node('details', {}, node('summary', {}, node('span', { textContent: question })), p(answer)))], block);
    if (name) byId(`ajuda_${name}`).scrollIntoView({ block: 'start' });
}

/** Com o painel aberto, a ajuda acompanha o campo em que a pessoa esta. */
export function follow(name) {
    const block = BLOCKS.find(({ fields = [] }) => fields.some(field => field.name === name));
    if (BLOCKS.some(isShown) && block && !byId(`ajuda_${name}`)?.open) openBlock(block, name);
}

export const LIST = { title: 'How this list works' };
export const toggleListHelp = () => (isShown(LIST) ? closeHelp() : openHelp(LIST.title, [
    node('ol', { className: 'help-steps' },
        node('li', {}, b('The pipeline creates the files. '), 'JOB 04 also notes which columns each file has.'),
        node('li', {}, b('The pipeline tells the portal. '), 'JOB 05 sends the instruments, the resolutions, the columns and the days with data. This list is updated every time JOB 05 runs.'),
        node('li', {}, b('The administrator explains. '), 'Choose Edit or Register and complete the texts, the photo and who can search. No program writes in your texts.')),
    b('What do I do now?'),
    items([[b('Not registered: '), 'the instrument arrived and visitors do not see it yet. Choose Register.'], [b('New resolution: '), 'choose who can search it, in Download Data.'],
        [b('To explain: '), 'there are fields without an explanation, in Fields.'], [b('Hidden: '), '"Show on the portal" is off. Turn it on when it is ready.'],
        [b('Coming soon or Published: '), 'nothing. "Coming soon" changes by itself when the first data arrive.']]),
    b('Edit or Delete?'),
    p('Delete erases the texts and the photo. To take an instrument off the portal for a while, choose Edit and turn off "Show on the portal". The data files stay in both cases.')], LIST));

export const toggleBlockHelp = block => (isShown(block) ? closeHelp() : openBlock(block));
