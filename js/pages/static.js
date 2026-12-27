/* Paginas de texto. O conteudo esta no HTML, e aqui so se monta o indice com os titulos das secoes. */
import { withIndex } from '../core/ui.js';

export default function render() {
    const sections = document.querySelector('[data-index]');
    if (sections) sections.replaceWith(withIndex([...sections.children].map(section => {
        const [title, ...content] = section.children;
        return [title.textContent, ...content];
    })));
}
