/* Help: as perguntas mais comuns, em uma coluna. Incluir uma pergunta e incluir uma linha no grupo dela. */
import { loadInstruments } from '../core/api.js';
import { originOf } from '../core/labels.js';
import { card, copyText, dataTable, heading, link, node, press, text } from '../core/ui.js';
import { DOWNLOAD_HELP, guideTable } from './download-help.js';

const PROFILES = [['Visitor, without an account', '1 s, solar maps and metadata', '30'], ['Solar Physicist', 'Also 100 ms', '30'], ['CRAAM Researcher', 'All resolutions', '90']];
const [NOTHING_FOUND, LOCKED, TOO_LONG, NO_CSV] = DOWNLOAD_HELP.know.map(([, value]) => value);

const strong = value => node('strong', { textContent: value });
const line = (...content) => node('p', {}, ...content);
const profiles = () => dataTable('What each profile opens', [{ text: 'Profile', cell: ([name]) => strong(name) }, { text: 'What it opens', cell: ([, opens]) => opens }, { text: 'Days per search', cell: ([, , days]) => days }], PROFILES);

/** O texto para citar o portal, com o dia de hoje. */
function citation() {
    const value = `MackSun, CRAAM, Universidade Presbiteriana Mackenzie. www.macksun.org. Accessed on ${new Date().toISOString().slice(0, 10)}.`;
    return node('div', { className: 'faq-citation' }, text(value), press('Copy citation', () => copyText(value, 'Citation copied.')));
}

/** Como cada instrumento calcula o derivado, no texto do cadastro dele. */
function derivedOf(instruments) {
    const found = instruments.map(({ instrument, resolutions }) => [instrument, resolutions.find(({ label }) => originOf(label) === 'Derived')?.description]).filter(([, description]) => description);
    return node('ul', { className: 'list' }, ...found.map(([name, description]) => node('li', {}, strong(`${name}: `), `${description.replace(/\.$/, '')}.`)));
}

const groups = instruments => [
    ['Account and access', [
        ['Do I need an account?', 'No. Without an account you can already download the 1 s data, the solar maps and the metadata. The other resolutions need a profile. All the data are free.', profiles(),
            line(link('Create an account', 'register'), ', or ', link('ask for another profile', 'request-upgrade'), '.')],
        ['Why can I not select a resolution?', LOCKED],
        ['How long does it take to approve my account?', 'MackSun is managed by CRAAM, and each request is read by a person. It can take from a few hours to a few days. The answer arrives by e-mail.']]],
    ['Search and download', [
        ['Which resolution should I choose?', 'It depends on what you want to see. The smaller the time between two values, the more detail, and the larger the file.', guideTable()],
        ['Why did the search find nothing?', NOTHING_FOUND, line(link('See the days with data', 'instruments?part=days'))],
        ['How many days can I search at once?', TOO_LONG],
        ['How do I download many files at once?', 'After the search, choose Copy all URLs. The guide has a short Python program that downloads all of them.', line(link('How to download', 'how-to-download'))],
        ['Why is CSV disabled?', NO_CSV]]],
    ['Files', [
        ['What is the difference between Native and Derived?', 'Native is what the telescope recorded, sample by sample. Derived is calculated by MackSun from the native data:', derivedOf(instruments),
            'The same resolution can appear in both. In some years the telescope recorded it, and in others it was calculated.'],
        ['How do I open a FITS file?', 'The file comes in a ZIP. Copy a Python example that opens it and plots the data, on your computer or in Google Colab.', line(link('Code examples', 'code-examples'))],
        ['Are the times in UTC?', 'Yes, always: in the search, in the name of the file and inside the file.'],
        ['Why is a value empty in the file?', 'There was no valid sample at that moment. MackSun does not invent values.']]],
    ['Using the data', [
        ['Can I use the data in a paper? Do I need permission?', 'Yes, you can use the data, and you do not need to ask for permission. We only ask you to cite MackSun:', citation(),
            line('If the instrument has a paper, cite it too. It is in How to cite, in ', link('Instruments', 'instruments'), '.')],
        ['Are the values calibrated?', 'It depends on the instrument, so do not compare the values of two instruments before you check this. SST, for example, is in receiver counts (ADC), and POEMAS is in antenna temperature.',
            line('Read "Before using", in the text of each telescope, in ', link('Instruments', 'instruments'), '.')],
        ['How often are new data added?', 'Our goal is to add new data every day, but it depends on the observations and on the data available from each telescope.',
            line('To see the last day of each instrument, open ', link('Days with data', 'instruments?part=days'), '.')]]]
];

const question = ([title, ...content]) => node('details', {}, node('summary', { textContent: title }), node('div', {}, ...content.map(item => (typeof item === 'string' ? text(item) : item))));

export default async function render() {
    const instruments = await loadInstruments();
    return card('medium', heading('Help'), text('Common questions about the account, the search, the files and the use of the data.', 'intro'),
        node('div', { className: 'faq' }, ...groups(instruments).flatMap(([title, questions]) => [node('h2', { textContent: title }), ...questions.map(question)])),
        line('For detailed instructions with screenshots, open the ', link('User Manual', 'user-manual'), '.'),
        line('Did not find the answer? ', link('Contact and Support', 'contact')));
}
