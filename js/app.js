/* A entrada de todas as paginas. O data-page do body diz qual modulo monta o conteudo do main. */
import { ADMIN_NAME, isAdminPage, nestIndex, refreshPending, renderFrame, showBackLink } from './core/layout.js';
import { query } from './core/routes.js';
import { pendingNotice, role, startWatching } from './core/session.js';
import { card, failed, heading, text, toast } from './core/ui.js';

const { page, module } = document.body.dataset;

async function open() {
    if (!startWatching()) return;
    renderFrame(page);
    const main = document.querySelector('main');
    // Com returnTo, o recado e do login. Quem desistiu de entrar nao precisa mais dele.
    const notice = page !== 'login' && pendingNotice();
    if (notice?.message && !notice.returnTo) toast(notice.message);
    if (isAdminPage(page)) {
        if (role() !== 'ADMINISTRATOR') {
            main.replaceChildren(card('small', heading(ADMIN_NAME), text('Only people with the Administrator profile can open this page.')));
            return;
        }
        refreshPending().catch(console.error);
    }
    const wanted = query();
    if (module) {
        try {
            const { default: render } = await import(`./pages/${module}.js`);
            const content = await render(wanted);
            if (content) main.replaceChildren(...[].concat(content));
        } catch (error) {
            console.error(error);
            main.replaceChildren(card('small', failed(error)));
        }
    }
    showBackLink(wanted);
    nestIndex();
}

open();
