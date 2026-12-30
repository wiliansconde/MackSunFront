/* As paginas de dataset, feitas para os buscadores: HTML simples, com todo o texto na pagina.
   Funcoes que so montam texto, para servir ao gerador diario e ao navegador. */
export const SITE = 'https://www.macksun.org';
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const OPEN_YEARS = 3;
const CENTER = { '@type': 'Organization', name: 'CRAAM, Universidade Presbiteriana Mackenzie', url: 'https://www.mackenzie.br/craam' };

const AUTHOR = { '@type': 'Organization', '@id': `${SITE}/#organization`, name: 'MackSun Solar Data Portal', url: `${SITE}/`, parentOrganization: CENTER };
// Vale para todo instrumento sem licenca propria no cadastro.
const LICENSE = { name: 'Creative Commons Attribution-NonCommercial 4.0 International (CC BY-NC 4.0)', url: 'https://creativecommons.org/licenses/by-nc/4.0/' };
const licenseOf = ({ license }) => (license ? { name: license, url: license.match(/https?:\/\/[^\s,;)]+/)?.[0] } : LICENSE);

const e = value => String(value ?? '').replace(/[&<>"]/g, sign => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[sign]);
const unique = list => [...new Set(list)];
const plural = (count, name) => `${count.toLocaleString('en-US')} ${name}${count === 1 ? '' : 's'}`;
const listOf = names => (names.length < 2 ? names.join('') : `${names.slice(0, -1).join(', ')} and ${names.at(-1)}`);

export const slugOf = ({ instrument }) => instrument.toLowerCase().replace(/[^a-z0-9]+/g, '-');
export const pathOf = item => `/datasets/${slugOf(item)}/`;
const nameOf = item => `${item.instrument} ${hasObservations(item) ? 'data' : 'metadata'}${item.frequency ? ` at ${item.frequency}` : ''}`;
/** O titulo comeca pelo que se pesquisa e traz o nome completo: a sigla sozinha se confunde com a de outros telescopios. */
const headingOf = item => `Solar ${hasObservations(item) ? 'data' : 'metadata'}${item.frequency ? ` at ${item.frequency}` : ''}: ${item.fullName ? `${item.fullName} (${item.instrument})` : item.instrument}`;
const firstDay = ({ days }) => days[0].day;
const lastDay = ({ days }) => days.at(-1).day;
const formatsOf = item => unique(item.resolutions.flatMap(({ formats }) => formats || []).map(format => format.replace('FITS_MAP', 'FITS')));
const accessOf = ({ access }) => ({
    PUBLIC: 'Public', REGISTERED: 'Account required', RESEARCHER: 'CRAAM access required'
})[access] || 'Check access requirements';
const accessSummary = item => listOf(unique(item.resolutions.map(accessOf)));
const productsOf = item => listOf(unique(item.resolutions.map(({ group }) => group)));
const hasObservations = item => item.resolutions.some(({ group }) => group !== 'Metadata');

function coverage(item) {
    const counts = new Map();
    for (const { resolutions } of item.days) {
        const groups = new Set(resolutions.map(key => key.split('|')[0]));
        if (groups.size === 1 && groups.has('Metadata')) groups.add('Metadata only');
        for (const group of groups) counts.set(group, (counts.get(group) || 0) + 1);
    }
    return [...counts].map(([group, days]) => [group, plural(days, 'day')]);
}

const cadence = label => label.split('_')[0].replace(/(\d)([a-z])/, '$1 $2');
const originOf = label => label.split('_')[1] || '';
/** "Science data|1s_derived" vira "1 s derived". */
function fileText(name) {
    const [group, label] = name.split('|');
    if (label === 'map') return group.toLowerCase();
    return [group, cadence(label), originOf(label)].filter(Boolean).join(' ');
}

/** O resumo da pagina, com o que se pesquisa: nome, assunto, frequencia, periodo e formato. */
const summary = item => [
    `${item.fullName || item.instrument} (${item.instrument}).`, item.summary,
    `${plural(item.days.length, 'day')} with catalog records between ${firstDay(item)} and ${lastDay(item)}.`,
    `Products: ${productsOf(item)}.`, formatsOf(item).length && `Formats: ${listOf(formatsOf(item))}.`
].filter(Boolean).join(' ');
const short = item => [item.summary || `${nameOf(item)}.`, `${formatsOf(item).length ? `${listOf(formatsOf(item))} files` : 'Files'} from ${firstDay(item).slice(0, 4)} to ${lastDay(item).slice(0, 4)}, by day and time resolution.`].join(' ');
const paragraphs = item => (item.description || '').split(/\n\s*\n/).map(text => text.trim()).filter(Boolean);

function yearsOf({ days }) {
    const years = new Map();
    days.forEach(entry => years.set(entry.day.slice(0, 4), [...(years.get(entry.day.slice(0, 4)) || []), entry]));
    return [...years].reverse();
}

const facts = rows => `<table class="facts">${rows.filter(([, value]) => value).map(([name, value]) => `<tr><th scope="row">${name}</th><td>${e(value)}</td></tr>`).join('')}</table>`;
const table = (head, rows) => `<div class="wide"><table><thead><tr>${head.map(name => `<th scope="col">${name}</th>`).join('')}</tr></thead><tbody>${rows.map(row => `<tr>${row.map(value => `<td>${e(value)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
const crumbs = names => ({ '@type': 'BreadcrumbList', itemListElement: names.map(([name, path], index) => ({ '@type': 'ListItem', position: index + 1, name, item: SITE + path })) });

// A lista

export function listPage(items) {
    const places = unique(items.map(({ location }) => location).filter(Boolean));
    const frequencies = listOf(items.map(({ frequency }) => frequency).filter(Boolean));
    const about = items.length
        ? `Solar observations from ${listOf(items.map(item => (item.frequency ? `${item.instrument} (${item.frequency})` : item.instrument)))}. Files by day and time resolution.`
        : 'No datasets are currently listed. Visit Instruments for information about the observatories.';
    return {
        path: '/datasets/', title: 'Solar Datasets by Instrument and Frequency | MackSun', description: about,
        data: { '@context': 'https://schema.org', '@graph': [
            { '@type': 'DataCatalog', '@id': `${SITE}/#catalog`, name: 'MackSun Solar Data Portal', url: `${SITE}/datasets/`, description: about, publisher: CENTER,
                spatialCoverage: places.map(name => ({ '@type': 'Place', name })), dataset: items.filter(hasObservations).map(item => ({ '@id': SITE + pathOf(item) })) },
            crumbs([['MackSun', '/'], ['Datasets', '/datasets/']])] },
        body: `<h1>Solar datasets</h1>
<p>${e(about)}</p>
${frequencies ? `<p>Frequencies: ${e(frequencies)}</p>` : ''}
${items.map(item => `<section id="${slugOf(item)}">
<h2><a href="${pathOf(item)}">${e(headingOf(item))}</a></h2>
<p>${e(summary(item))}</p>
${facts([['Resolutions', unique(item.resolutions.filter(({ group }) => group === 'Science data').map(({ label }) => cadence(label))).join(', ')], ['Formats', formatsOf(item).join(', ')], ['Access', accessSummary(item)], ['Location', item.location]])}
<p class="years">${yearsOf(item).map(([year, days]) => `<a href="${pathOf(item)}#${year}">${year} (${days.length})</a>`).join(' ')}</p>
</section>`).join('\n')}`
    };
}

// A pagina de um instrumento

function monthRow(item, month, days) {
    const size = new Date(Date.UTC(Number(month.slice(0, 4)), Number(month.slice(5)), 0)).getUTCDate();
    const cells = Array.from({ length: 31 }, (_, index) => {
        const number = index + 1;
        const found = days.get(`${month}-${String(number).padStart(2, '0')}`);
        if (!found) return number > size ? '<td class="none"></td>' : '<td></td>';
        const available = item.resolutions.filter(r => found.resolutions.includes(`${r.group}|${r.label}`));
        const product = available.find(r => r.access === 'PUBLIC') || available.find(r => r.access === 'REGISTERED') || available[0];
        const address = `/download-data.html?${new URLSearchParams({
            instrument: item.instrument, data: `${product.group}|${product.label}`, day: found.day, until: found.day
        })}`;
        return `<td><a rel="nofollow" href="${e(address)}" title="${e(`${item.instrument} ${found.day}: ${found.resolutions.map(fileText).join(', ')}`)}">${number}</a></td>`;
    });
    return `<tr><th scope="row">${MONTHS[Number(month.slice(5)) - 1]}</th>${cells.join('')}</tr>`;
}

function yearSection(item, [year, entries], index) {
    const days = new Map(entries.map(entry => [entry.day, entry]));
    const months = unique(entries.map(({ day }) => day.slice(0, 7)));
    const files = item.resolutions.map(({ group, label }) => `${group}|${label}`).filter(name => entries.some(({ resolutions }) => resolutions.includes(name)));
    return `<details id="${year}"${index < OPEN_YEARS ? ' open' : ''}><summary><h3>${e(item.instrument)} data of ${year}</h3> <span>${plural(entries.length, 'day')}</span></summary>
<div class="wide"><table class="days"><thead><tr><th scope="col">Month</th>${Array.from({ length: 31 }, (_, day) => `<th scope="col">${day + 1}</th>`).join('')}</tr></thead><tbody>${months.map(month => monthRow(item, month, days)).join('')}</tbody></table></div>
<p>${e(item.instrument)} files of ${year}: ${e(files.map(fileText).join(', '))}.</p></details>`;
}

function datasetOf(item, columns) {
    if (!hasObservations(item)) return {
        '@type': 'WebPage', name: headingOf(item), url: SITE + pathOf(item), description: summary(item)
    };
    const text = [summary(item), ...paragraphs(item), item.dataNotes].filter(Boolean).join(' ');
    return {
        '@type': 'Dataset', '@id': SITE + pathOf(item), name: headingOf(item), alternateName: unique([item.instrument, item.fullName]),
        description: text.slice(0, 4900), url: SITE + pathOf(item),
        keywords: unique([item.instrument, item.frequency, ...item.resolutions.map(r => r.group), ...formatsOf(item)].filter(Boolean)),
        license: licenseOf(item).url || licenseOf(item).name, citation: [item.citation, item.citationUrl].filter(Boolean).join(' ') || undefined,
        temporalCoverage: `${firstDay(item)}/${lastDay(item)}`, spatialCoverage: item.location ? { '@type': 'Place', name: item.location } : undefined,
        creator: AUTHOR, publisher: CENTER, measurementTechnique: item.technique || undefined,
        variableMeasured: columns.map(({ name, units, description }) => ({ '@type': 'PropertyValue', name, unitText: units.join(', ') || undefined, description: description || undefined })),
        includedInDataCatalog: { '@type': 'DataCatalog', '@id': `${SITE}/#catalog`, name: 'MackSun Solar Data Portal', url: `${SITE}/datasets/` }
    };
}

export function instrumentPage(item, items) {
    const { instrument } = item;
    const query = new URLSearchParams({ instrument });
    const columns = item.columns.filter(column => column.description?.trim() && column.units.length && !column.manual && !/^(?:time|date|utc|flag|status|index|id|husec)(?:_|$)/i.test(column.name))
        .sort((a, b) => a.name.localeCompare(b.name) || a.units.join().localeCompare(b.units.join()));
    const measures = [...new Map(columns.map(column => [JSON.stringify([column.name, column.units, column.description]), column])).values()];
    const others = items.filter(other => other.instrument !== instrument);
    return {
        path: pathOf(item), title: `${headingOf(item)} | MackSun`, description: short(item),
        data: { '@context': 'https://schema.org', '@graph': [datasetOf(item, measures), crumbs([['MackSun', '/'], ['Datasets', '/datasets/'], [nameOf(item), pathOf(item)]])] },
        body: `<p class="crumbs"><a href="/datasets/">Datasets</a> / ${e(instrument)}</p>
<h1>${e(headingOf(item))}</h1>
<p>${e(summary(item))}</p>
${paragraphs(item).map(text => `<p>${e(text)}</p>`).join('\n')}
${item.dataNotes ? `<p><strong>Before using.</strong> ${e(item.dataNotes)}</p>` : ''}
${facts([['Instrument', item.fullName], ['Frequencies', item.frequency], ['Measurement', item.technique], ['Period', `${firstDay(item)} to ${lastDay(item)}`], ['Location', item.location], ['Institution', item.institution], ['Access', accessSummary(item)], ['Author', AUTHOR.name], ['License', licenseOf(item).name]])}
${licenseOf(item) === LICENSE ? `<p>Free for research and other non-commercial use, with credit to the source. <a rel="license" href="${e(licenseOf(item).url)}">Read the license</a></p>\n` : ''}<p><a href="/download-data.html?${e(query)}"><strong>Explore ${e(instrument)} data</strong></a> · <a href="#days">Days with data</a></p>
<h2>Available products</h2>
${table(['Data', 'Resolution', 'Formats', 'Access', 'Content'], item.resolutions.map(product => [
    product.group, product.label === 'map' ? 'Per scan' : `${cadence(product.label)} ${originOf(product.label)}`.trim(),
    unique((product.formats || []).map(format => format.replace('FITS_MAP', 'FITS'))).join(', ') || 'Check availability',
    accessOf(product), product.description
]))}
${measures.length ? `<h2>What is measured</h2>
${table(['Column', 'Unit', 'Description'], measures.map(({ name, units, description }) => [name, units.join(', ') || '-', description]))}
<p><a href="/pages/wiki/arquivos-telescopios.html?${e(query)}">All columns of the ${e(instrument)} files</a> · <a href="/pages/wiki/index.html?${e(query)}">Python examples</a></p>` : ''}
${item.citation ? `<h2>How to cite</h2>
<p>${e(item.citation)}${item.citationUrl ? ` <a href="${e(item.citationUrl)}">${e(item.citationUrl)}</a>` : ''}</p>` : ''}
<h2 id="days">Days with ${e(instrument)} products</h2>
${facts(coverage(item))}
<p class="years">${yearsOf(item).map(([year]) => `<a href="#${year}">${year}</a>`).join(' ')}</p>
${yearsOf(item).map((year, index) => yearSection(item, year, index)).join('\n')}
${others.length ? `<h2>Other datasets</h2>
<p>${others.map(other => `<a href="${pathOf(other)}">${e(nameOf(other))}</a>`).join(' · ')}</p>` : ''}`
    };
}

// O documento

export function documentOf({ path, title, description, data, body }) {
    const [name, about, url] = [e(title), e(description), SITE + path];
    return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${name}</title>
<meta name="description" content="${about}">
<link rel="canonical" href="${url}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="MackSun">
<meta property="og:title" content="${name}">
<meta property="og:description" content="${about}">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${SITE}/assets/img/solar-data-macksun.webp">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="/assets/img/favicon-32x32.png">
<link rel="stylesheet" href="/css/tokens.css">
<link rel="stylesheet" href="/css/datasets.css">
<script type="application/ld+json">${JSON.stringify(data).replace(/</g, '\\u003c')}</script>
<script type="module" src="/js/datasets/open-year.js"></script>
</head>
<body>
<header><nav aria-label="Main"><a href="/"><img src="/assets/img/logoMackenzie.png" alt="MackSun, home page"></a><a href="/download-data.html">Download Data</a><a href="/pages/wiki/telescopios.html">Instruments</a><a href="/datasets/">Datasets</a></nav></header>
<main>
${body}
</main>
<footer>MackSun, solar data portal of CRAAM, Universidade Presbiteriana Mackenzie. <a href="/about.html">About</a> · <a href="/terms.html">Terms of Use</a> · <a href="/contact-and-support.html">Contact</a></footer>
</body>
</html>
`;
}
