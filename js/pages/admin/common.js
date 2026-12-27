/* O que as paginas da administracao tem em comum. */
import { closeButton, closeModals, busy, card, dialog, dialogError, failed, heading, node, press, text } from '../../core/ui.js';
import { refreshPending } from '../../core/layout.js';

export const PORTAL = name => `Collection ${name}, in the portal database`;

/** Uma pagina com titulo, texto, ajuda e uma lista que se refaz depois de cada mudanca. */
export function listPage(title, intro, { help, action, before }, load, draw) {
    const list = node('div');
    const reload = async () => {
        try {
            list.replaceChildren(...[].concat(draw(await load(), reload)));
        } catch (error) {
            console.error(error);
            list.replaceChildren(failed(error));
        }
    };
    reload();
    return card('', heading(title, { help, action: action?.(reload) }), text(intro, 'intro'), before, list);
}

/** Uma decisao dentro do popup. O erro aparece nele, e ele so fecha quando deu certo. */
export const decide = (button, action, after) => busy(button, async () => {
    const result = await action();
    closeModals();
    refreshPending().catch(console.error);
    await after(result);
}, dialogError);

export const askDelete = (what, consequence, remove, after) =>
    dialog(`Delete ${what}?`, text(consequence), press('Delete', event => decide(event.target, remove, after), 'danger-solid'), closeButton('Cancel'));
