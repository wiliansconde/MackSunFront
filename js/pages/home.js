import { loadInstruments } from '../core/api.js';
import { instrumentCard } from '../core/instrument-views.js';
import { flareTable, loadFlares, strength } from '../core/flares.js';
import { byId, later, node } from '../core/ui.js';

const FLARES_SHOWN = 5;

/** A faixa do topo esta no HTML, para aparecer na hora. Aqui entra o que vem do servidor. */
export default function render() {
    byId('home_instruments').replaceChildren(later(loadInstruments(), items => node('div', { className: 'instrument-grid' }, ...items.map(instrumentCard))));
    byId('home_flares').replaceChildren(later(loadFlares(), flares => flareTable([...flares].sort((a, b) => strength(b) - strength(a)).slice(0, FLARES_SHOWN))));
}
