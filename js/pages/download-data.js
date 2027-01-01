/*
 * A busca. Os cartoes, as resolucoes e o que cada perfil abre vem do back (public/products/instruments).
 * Nao ha nada por instrumento aqui: instrumento ou resolucao nova no catalogo aparece sozinha.
 */
import { call } from '../core/api.js';
import { FORMATS, SearchResult } from './download-result.js';
import { DOWNLOAD_HELP } from './download-help.js';
import { MAPS, ORIGINS, cadenceText, originOf } from '../core/labels.js';
import { profileName } from '../core/profiles.js';
import { keepInAddress, withQuery } from '../core/routes.js';
import { refreshHeader } from '../core/layout.js';
import { endSession, role, updateUser, user } from '../core/session.js';
import { busy, byId, card, field, heading, inputOf, link, node, part, press, submit, text, validate, withIcon } from '../core/ui.js';

const DAY = 864e5;
const IN_A_LINE = 3;        // resolucoes em uma linha do cartao
const LOCKS = {
    VISITOR: ['Resolutions with a lock only need a free account. ', ['Create account', 'register']],
    SOLAR_PHYSICIST: ['Resolutions with a lock need the CRAAM Researcher profile. ', ['Ask for another profile', 'request-upgrade']]
};

let catalog;            // o que o back respondeu
let choice;             // { instrument, group, label }
let format = 'FITS';
const period = { from: '', to: '' };
const known = new Map();        // o periodo com dado de cada opcao ja escolhida

const isSame = (a, b) => a && a.instrument === b.instrument && a.group === b.group && a.label === b.label;
const groupOf = ({ instrument, group }) => catalog.instruments.find(item => item.instrument === instrument)?.groups.find(({ name }) => name === group);
const optionOf = wanted => groupOf(wanted)?.options.find(({ label }) => label === wanted.label);
const optionText = (group, label) => (group === MAPS ? 'Map images' : cadenceText(label));
const addDays = (day, count) => new Date(Date.parse(day) + count * DAY).toISOString().slice(0, 10);

/** A cadencia mais longa que o perfil abre no instrumento pedido, ou no primeiro da lista. */
function firstChoice(instrument) {
    const item = catalog.instruments.find(entry => entry.instrument === instrument) || catalog.instruments[0];
    for (const { name, options } of item?.groups || []) {
        const open = options.filter(({ allowed }) => allowed);
        if (open.length) return { instrument: item.instrument, group: name, label: open.at(-1).label };
    }
    return null;
}

async function loadCatalog() {
    catalog = await call('public/products/instruments');
    if (catalog.profile === 'VISITOR' && role() !== 'VISITOR') {
        endSession();       // o servidor nao aceitou o token, mas a busca e aberta e nao responde 401
        return;
    }
    if (user() && catalog.profile !== role()) {
        updateUser({ profile: { ...user().profile, type: catalog.profile } });
        refreshHeader('download-data');
    }
    if (!choice || !optionOf(choice)?.allowed) choice = firstChoice(choice?.instrument);
}

const result = new SearchResult({
    /** O perfil mudou desde que a pagina abriu: os cadeados sao desenhados de novo. */
    onDenied: () => loadCatalog().then(draw),
    onDay: day => { Object.assign(period, { from: day, to: day }); draw(); search(); }
});

function optionInput(instrument, group, { label, allowed }) {
    const value = { instrument, group, label };
    const input = node('input', { type: 'radio', name: 'resolucao', disabled: !allowed, checked: isSame(choice, value),
        onchange: () => { choice = value; draw(); document.querySelector('[name=resolucao]:checked').focus({ preventScroll: true }); } });
    return node('label', { className: 'choice' }, input, !allowed && node('span', { className: 'lock', role: 'img', ariaLabel: 'Locked for this profile' }), optionText(group, label));
}

/** As opcoes de um tipo de dado. A nativa e a derivada ficam em linhas separadas, porque sao dados diferentes. */
function kindPart(instrument, { name, options }) {
    const lines = ['', ...ORIGINS].map(origin => [origin, options.filter(({ label }) => originOf(label) === origin)]).filter(([, list]) => list.length);
    return node('div', { className: 'grupo_opcoes' }, node('p', { className: 'grupo_nome', textContent: name }), ...lines.map(([origin, list]) => {
        const choices = node('div', { className: 'choices' }, ...list.map(option => optionInput(instrument, name, option)));
        return origin ? node('div', { className: 'choices-named' }, node('span', { textContent: origin }), choices) : choices;
    }));
}

/** Com muitas opcoes, o cartao e mais largo e os outros tipos de dado ficam ao lado do primeiro. */
function instrumentCard({ instrument, frequency, groups }) {
    const [first, ...others] = groups;
    const isWide = ORIGINS.some(origin => first?.options.filter(({ label }) => originOf(label) === origin).length > IN_A_LINE);
    return node('fieldset', { className: `choice-group ${isWide ? 'is-wide' : ''} ${instrument === choice?.instrument ? 'is-chosen' : ''}` },
        node('legend', {}, instrument, frequency && node('small', { textContent: ` ${frequency}` })),
        node('div', { className: 'choice-kinds' }, first && kindPart(instrument, first),
            others.length > 0 && node('div', { className: 'choice-others' }, ...others.map(group => kindPart(instrument, group)))));
}

/** O periodo com dado da opcao escolhida, embaixo das datas e nos limites do calendario. */
async function showPeriod() {
    const wanted = choice;
    const key = JSON.stringify(wanted);
    if (!known.has(key)) {
        const answer = await call(withQuery('public/products/period', wanted)).catch(() => null);
        if (!answer) return;     // sem o periodo a busca funciona do mesmo jeito
        known.set(key, answer);
    }
    if (!isSame(choice, wanted)) return;
    const { firstDay, lastDay } = known.get(key);
    const origin = originOf(wanted.label).toLowerCase();
    byId('periodo').replaceChildren(firstDay ? `${optionText(wanted.group, wanted.label)}${origin && ` ${origin}`}: data ${firstDay === lastDay ? `only on ${firstDay}` : `from ${firstDay} to ${lastDay}`}. ` : 'No data available yet.',
        ...(firstDay ? [link('See the days with data', withQuery('instruments', { instrument: wanted.instrument, part: 'days' }))] : []));
    if (firstDay) ['inicio', 'fim'].forEach(id => Object.assign(byId(id), { min: firstDay, max: lastDay }));
}

const date = (id, label, key) => field(label, inputOf(id, { type: 'date', value: period[key], onchange: event => { period[key] = event.target.value; } }), { half: true });

/** O formato que nao serve para a escolha fica desabilitado, com o motivo escrito. */
function formatChoice(isOffered) {
    const options = Object.keys(FORMATS).map(name => node('label', { className: 'choice' },
        node('input', { type: 'radio', name: 'formato', checked: name === format, disabled: !isOffered(name), onchange: () => { format = name; } }),
        FORMATS[name].length > 1 && !isOffered(name) ? `${name} (images only)` : name));
    const group = node('div', { className: 'field field-choices', role: 'radiogroup' }, node('span', { id: 'formato_nome', textContent: 'File type' }), node('div', { className: 'choices' }, ...options));
    group.setAttribute('aria-labelledby', 'formato_nome');
    return group;
}

function draw() {
    const { profile, maxDays, instruments } = catalog;
    if (!choice) {
        byId('busca').replaceChildren(card('', heading('Download Solar Data', { help: DOWNLOAD_HELP }), text('No data is available at the moment.')));
        return;
    }
    const { formats } = optionOf(choice);
    const isOffered = name => FORMATS[name].every(entry => formats.includes(entry));
    if (!isOffered(format)) format = Object.keys(FORMATS).find(isOffered);
    const limited = profile !== 'ADMINISTRATOR';
    const lock = LOCKS[profile];
    const form = node('form', { noValidate: true, onsubmit: event => { event.preventDefault(); search(event.submitter); } },
        heading('Download Solar Data', { help: DOWNLOAD_HELP, note: ['Your profile: ', node('strong', { textContent: profileName(profile) }), limited ? `. Up to ${maxDays} days per search.` : '. No limit of days.'] }),
        part('1. Instrument and resolution', text('Native is recorded by the telescope. Derived is calculated by MackSun, in smaller files. Not sure? Start with 1 s.', 'intro'),
            lock && node('p', { className: 'notice' }, node('strong', { textContent: 'All data is free. ' }), lock[0], link(...lock[1])), node('div', { className: 'choice-groups' }, ...instruments.map(instrumentCard))),
        node('div', { className: 'duas' },
            part('2. Period (UTC)', node('div', { className: 'fields' }, date('inicio', 'Start', 'from'), date('fim', 'End', 'to')), node('p', { className: 'hint', id: 'periodo' })),
            part('3. Format', formatChoice(isOffered), node('p', { className: 'hint' }, isOffered('CSV') ? 'FITS for research, CSV for any program. ' : isOffered('FITS and PNG') ? 'The data in FITS and a picture to see in PNG. ' : 'CSV exists only for 1 s and metadata. ',
                link('See the columns', withQuery('columns', { instrument: choice.instrument, data: `${choice.group}|${choice.label}` }))))),
        node('div', { className: 'form-actions' }, press('Clear', clear, 'outline'), withIcon('search', submit('Search'))));
    byId('busca').replaceChildren(card('', form));
    showPeriod();
}

function clear() {
    keepInAddress({});
    Object.assign(period, { from: '', to: '' });
    format = 'FITS';
    choice = firstChoice();
    result.clear();
    draw();
}

function isPeriodRight() {
    const limited = catalog.profile !== 'ADMINISTRATOR';
    const days = (Date.parse(period.to) - Date.parse(period.from)) / DAY + 1;
    const end = !period.to ? 'Enter the end date.' : days < 1 ? 'The end is before the start.'
        : limited && days > catalog.maxDays ? `This period has ${days} days. The limit is ${catalog.maxDays} per search.` : '';
    return validate([['inicio', period.from ? '' : 'Enter the start date.'], ['fim', end]]);
}

async function search(button) {
    if (!isPeriodRight()) return;
    keepInAddress({ instrument: choice.instrument, data: `${choice.group}|${choice.label}`, day: period.from, until: period.to, format });
    await busy(button, () => result.search({ ...choice, formats: FORMATS[format], startDate: period.from, endDate: period.to }));
}

/** O link do calendario traz o instrumento e os dias. O da busca traz tambem a resolucao e o formato. A pagina abre com a busca feita. */
function searchLinked({ instrument, day, until, data }) {
    if (!day) return;
    if (choice?.instrument !== instrument) {
        result.showNothingOpen(instrument);
        return;
    }
    if (data && data !== `${choice.group}|${choice.label}`) {
        result.place.replaceChildren(card('', heading('Product unavailable'),
            text('This product is unavailable for your profile. Choose another product or sign in with an eligible account.')));
        return;
    }
    const limit = catalog.profile === 'ADMINISTRATOR' ? until || day : addDays(day, catalog.maxDays - 1);
    Object.assign(period, { from: day, to: (until || day) < limit ? until || day : limit });
    draw();
    search();
}

export default async function render(linked) {
    const [group, label] = (linked.data || '').split('|');
    choice = linked.instrument && { instrument: linked.instrument, group, label };
    if (Object.hasOwn(FORMATS, linked.format || '')) format = linked.format;
    await loadCatalog();
    setTimeout(() => { draw(); searchLinked(linked); });
    return [node('div', { id: 'busca' }), result.place, card('strip', node('p', {}, node('strong', { textContent: 'Need a specific data structure? ' }),
        'For raw files, extra metadata or a custom selection, ', link('contact our support team', 'contact'), '.'))];
}
