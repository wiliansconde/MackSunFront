import { call, loadInstruments } from '../core/api.js';
import { CLASSES, flareTable, loadFlares } from '../core/flares.js';
import { resolutionText, sizeText } from '../core/labels.js';
import { keepInAddress } from '../core/routes.js';
import { user } from '../core/session.js';
import { card, closeButton, dialog, filters, has, heading, later, node, text } from '../core/ui.js';

const FLARE_HELP = {
    title: 'How the flare catalog works', intro: 'Solar flares chosen by the team. When there is a file for that moment, you can download it from here.',
    items: [
        ['What does the class mean?', ['The strength of the flare in X-rays, measured by the GOES satellites. From the weakest to the strongest: A, B, C, M and X.', 'Each letter is ten times stronger than the one before. The number multiplies it: X2 is twice X1, and M5 is half of X1.']],
        ['Which file does "Download FITS" get?', 'The FITS file of science data that covers the time of the flare, in the lightest resolution open to everyone. It is a good first look.'],
        ['How do I get a finer resolution?', 'Choose Details. It lists every resolution available at that time. A lock means that the resolution needs an account or another profile.'],
        ['Why does a flare have more than one telescope?', 'More than one instrument was observing at that moment. Each one has its own file.']],
    know: [['Is this list complete?', 'No. It has only the flares chosen by the team. "No file yet" means that there is no data for that moment.'], ['Which time is used?', 'UTC, in the whole portal.']]
};

/** Uma linha por resolucao que cobre o flare. A que o perfil nao abre vem sem o link. */
function fileLine(file) {
    const about = file.manual ? 'File informed by the team' : `${file.start.slice(11, 16)} to ${file.end.slice(11, 16)} UTC, ${sizeText(file.size)}`;
    return node('div', { className: 'linha_flare' }, node('strong', { textContent: file.manual ? 'File' : resolutionText(file.label) }), node('span', { textContent: about }),
        file.url ? node('a', { className: 'btn', href: file.url, download: '', textContent: file.manual ? 'Download' : `Download ${file.format}` }) : node('span', { className: 'trancado', textContent: user() ? 'Needs another profile' : 'Needs a free account' }));
}

function flareDetails(flare) {
    const facts = [['Date and time', `${flare.when} UTC`], ['Class', flare.classType], ['Description', flare.description || '-']];
    dialog('Flare details', [node('dl', { className: 'facts' }, ...facts.flatMap(([name, value]) => [node('dt', { textContent: name }), node('dd', { textContent: value })])),
        later(call(`flares/public/${flare.id}/files`), files => flare.instruments.map(name => {
            const found = files.filter(({ instrument }) => instrument === name);
            return node('div', { className: 'flare_grupo' }, node('h3', { textContent: name }), ...(found.length ? found.map(fileLine) : [text('No file covers the time of this flare yet.', 'hint')]));
        }))], closeButton());
}

export default async function render(wanted) {
    const [flares, instruments] = await Promise.all([loadFlares(), loadInstruments()]);
    const list = node('div');
    let firstPage = Math.max(0, (parseInt(wanted.page, 10) || 1) - 1);
    /** O filtro e a pagina da lista ficam no endereco. Um filtro novo volta para a primeira pagina. */
    const show = (test, values) => {
        const onPage = page => keepInAddress({ ...values, page: page && page + 1, from: wanted.from });
        list.replaceChildren(flareTable(flares.filter(test), flareDetails, { firstPage, onPage }));
        onPage(firstPage);
        firstPage = 0;
    };
    return card('', heading('Solar Flare Catalog', { help: FLARE_HELP }), text('Solar flares chosen by the team. When MackSun has a file for that moment, "Download FITS" gets a light one that covers the flare.', 'intro'),
        filters([
            { key: 'date', value: wanted.date, label: 'Date (UTC)', type: 'date', test: (flare, value) => flare.when.startsWith(value) },
            { key: 'class', value: wanted.class, label: 'Class', options: CLASSES, test: (flare, value) => flare.classType.startsWith(value) },
            { key: 'telescope', value: wanted.telescope, label: 'Telescope', options: instruments.map(({ instrument }) => instrument), test: (flare, value) => flare.instruments.includes(value) },
            { key: 'description', value: wanted.description, label: 'Description', test: (flare, value) => has(flare.description, value) }], show), list);
}
