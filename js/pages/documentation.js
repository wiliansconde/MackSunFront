import { DOCUMENTATION, itemCard } from '../core/layout.js';
import { card, heading, link, node, text } from '../core/ui.js';

export default function render() {
    return card('', heading('Documentation'), text('How to get the data, what is inside the files, and how to use them.', 'intro'),
        node('div', { className: 'gerenciar' }, ...DOCUMENTATION.map(itemCard)),
        node('p', { className: 'intro' }, 'First time here? Start with ', link('How to download', 'how-to-download'), '. Did not find what you need? ', link('Write to us', 'contact'), '.'));
}
