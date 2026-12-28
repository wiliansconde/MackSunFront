/* O calendario dos dias com dado de um instrumento. O pipeline conta, e aqui so se pinta. */
import { call } from './api.js';
import { plural, resolutionText } from './labels.js';
import { urlOf, withQuery } from './routes.js';
import { later, node, press, text } from './ui.js';

/** months: a resposta de public/products/coverage. */
function draw(instrument, months, clickable, wanted) {
    if (!months.length) return node('div', { className: 'days' }, text('Coming soon. No day has been sent yet.'));
    const names = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const tone = days => (days < 10 ? 'poucos' : days < 20 ? 'metade' : 'muitos');
    const total = months.reduce((sum, { days }) => sum + days, 0);
    const known = new Map(months.map(item => [item.month, item]));
    const years = [...new Set(months.map(({ month }) => month.slice(0, 4)))].reverse();
    const showAll = years.indexOf(wanted) >= 6;
    const table = node('table', { className: 'days-table' }, node('caption', { className: 'sr-only', textContent: `Days with ${instrument} data in each month` }));
    const top = table.createTHead().insertRow();
    ['Year', ...names].forEach(name => top.append(node('th', { scope: 'col', textContent: name })));
    const body = table.createTBody();
    years.forEach((year, index) => {
        const tr = body.insertRow();
        tr.hidden = index >= 6 && !showAll;
        if (year === wanted) tr.className = 'is-wanted';
        tr.append(node('th', { scope: 'row', textContent: year }));
        names.forEach((name, position) => {
            const td = tr.insertCell();
            const month = known.get(`${year}-${String(position + 1).padStart(2, '0')}`);
            if (!month) return;
            const { days, firstDay, lastDay, resolutions } = month;
            const about = `${name} ${year}: ${plural(days, 'day')} with data. ${resolutions.map(({ label }) => resolutionText(label)).join(', ')}`;
            const cell = clickable ? node('a', { href: urlOf(withQuery('download-data', { instrument, day: firstDay, until: lastDay })) }) : node('span');
            Object.assign(cell, { className: tone(days), textContent: days, title: about });
            if (clickable) cell.setAttribute('aria-label', about);
            td.append(cell);
        });
    });
    const legend = node('ul', { className: 'days-legend' }, ...[['', 'No data'], ['poucos', '1 to 9 days'], ['metade', '10 to 19'], ['muitos', '20 or more']].map(([style, name]) => node('li', {}, node('span', { className: style }), name)));
    const more = years.length > 6 && !showAll && press(`Show all ${years.length} years`, () => { [...body.rows].forEach(row => { row.hidden = false; }); more.remove(); });
    return node('div', { className: 'days' }, text(`${plural(total, 'day')} with data, from ${months[0].firstDay} to ${months.at(-1).lastDay}.${clickable ? ' Click a month to see its files.' : ''}`), legend, table, more);
}

/** clickable: cada mes abre a busca com os dias dele. year: o ano que ja aparece marcado. */
export const calendarOf = (instrument, clickable = true, year = '') => later(call(withQuery('public/products/coverage', { instrument })), months => draw(instrument, months, clickable, year));
