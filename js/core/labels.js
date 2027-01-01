/* Textos que varias telas mostram do mesmo jeito. */
export const MAPS = 'Solar maps';
export const SERIES = 'Science data';

/** AAAA-MM-DD HH:MM em UTC, como vem do back. Nao usa Date, que passaria para o fuso do computador de quem le. */
export function formatMoment(value) {
    return value ? value.slice(0, 16).replace('T', ' ') : '-';
}

/* A resolucao vem do catalogo como 100ms_native ou 100ms_derived. */
export const ORIGINS = ['Native', 'Derived'];

/** 100ms_native: "100 ms". */
export const cadenceText = label => label.split('_')[0].replace(/(\d)([a-z])/, '$1 $2');

/** 100ms_native: "Native". Vazio para o que nao e serie, como os mapas. */
export const originOf = label => ORIGINS.find(origin => label.endsWith(`_${origin.toLowerCase()}`)) || '';

/** 100ms_native: "100 ms native". */
export const resolutionText = label => `${cadenceText(label)} ${originOf(label).toLowerCase()}`.trim();

/** As cadencias da lista, sem repetir. */
export const cadenceList = resolutions => [...new Set(resolutions.map(({ label }) => cadenceText(label)))].join(', ');

/** Uma serie pelo nome da resolucao, e o resto pelo grupo: "8 ms native", "Solar maps", "Metadata". */
export function productText(key) {
    const [group, label] = key.split('|');
    return group === SERIES ? resolutionText(label) : group;
}

/** FITS_IMAGE: "FITS". Para quem baixa, e um FITS como os outros. */
export const formatText = format => format.replace('_IMAGE', '');

/** O tamanho como o sistema operacional mostra. */
export const sizeText = bytes => (bytes < 1e5 ? `${Math.max(1, Math.round(bytes / 1e3))} KB` : bytes < 1e9 ? `${(bytes / 1e6).toFixed(1)} MB` : `${(bytes / 1e9).toFixed(1)} GB`);

export const plural = (count, name) => `${count.toLocaleString('en-US')} ${name}${count === 1 ? '' : 's'}`;

/** 100ms ou 1s, em milissegundos. */
export const milliseconds = label => parseFloat(label) * (/^[\d.]+ms/.test(label) ? 1 : 1000);
