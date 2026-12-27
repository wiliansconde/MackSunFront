/* A ajuda da busca. A pagina How to download usa a mesma tabela e as mesmas perguntas. */
import { dataTable, node } from '../core/ui.js';

export const ORIGIN_TEXT = 'Native is the resolution recorded by the telescope. Derived is calculated by MackSun from the native data, in smaller files.';
const RESOLUTION_GUIDE = [
    ['See how a day or several days looked', '1 s', 'Small files, open to everyone, also in CSV.'],
    ['Study the shape of a flare', '100 ms', 'Shows fast changes with files that are still easy to handle.'],
    ['Study pulses and very fast structures', 'Native', 'Every sample that the telescope recorded. Large files.'],
    ['See the solar disk', 'Map images', 'One image of the Sun for each complete scan.'],
    ['Check the weather or the pointing', 'Metadata', 'Explains a strange signal: clouds, humidity, position of the telescope.']
];
export const guideTable = () => dataTable('Which resolution to choose', [{ text: 'You want to', cell: ([want]) => want }, { text: 'Choose', cell: ([, choose]) => node('strong', { textContent: choose }) }, { text: 'Why', cell: ([, , why]) => why }], RESOLUTION_GUIDE);
const FULL_GUIDE = ['Open the full guide, with examples', 'how-to-download'];

export const DOWNLOAD_HELP = {
    title: 'How to download data', intro: 'Choose what you want, the days and the format, and choose Search. The files appear below the form.',
    steps: ['Choose one resolution of one instrument.', 'Type the start and the end dates.', 'Choose the format.', 'Choose Search.', 'Download one file, or all of them.'],
    itemsTitle: 'Which resolution to choose',
    items: [
        ['What do you want to do?', [node('ul', {}, ...RESOLUTION_GUIDE.map(([want, choose, why]) => node('li', {}, node('strong', { textContent: `${want}: ` }), `${choose}. ${why}`)))]],
        ['Native or Derived?', ['Native is what the telescope recorded, sample by sample. Derived is calculated from it.', 'The same resolution can appear in both lines. In some years the telescope recorded it (native). In others, it was calculated (derived).']],
        ['Why can an instrument have several native resolutions?', 'The way it recorded changed over the years. Each one exists only in part of the dates. The text below the dates shows the period of the one that you chose.'],
        ['What does the lock mean?', 'That resolution needs an account or another profile. The data are free: the account only tells us who uses them.']],
    knowTitle: 'If something goes wrong',
    know: [
        ['The search found nothing', 'That instrument has no data on those days. Choose "See the days with data", under the dates, and click a month.'],
        ['I cannot select a resolution', 'It has a lock. Create a free account, or ask for another profile if you already have one.'],
        ['The period is too long', 'There is a limit of days for each search: 30, or 90 for CRAAM Researcher. Divide the period in parts.'],
        ['CSV is disabled', 'CSV exists only for 1 s and for metadata. The other resolutions would be too large in text. Use FITS.']],
    more: FULL_GUIDE
};
