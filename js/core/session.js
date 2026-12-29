/*
 * A sessao da pessoa. Unico lugar que decide se ela vale e o que acontece quando acaba.
 * Ela acaba quando o token vence, mesmo com a pagina aberta, quando o servidor recusa o token, ou quando a pessoa sai em outra aba.
 */
import { urlOf } from './routes.js';

/** As paginas de conta e de administracao. A "Page not found" aparece em qualquer endereco e nao pede login. */
const needsLogin = () => /^\/pages\/(?!wiki)/.test(window.location.pathname) && document.body.dataset.page !== 'not-found';
const STORED = ['userData', 'token', 'name', 'email', 'perfilUsuario', 'lembrarSenha', 'salvarEmail', 'salvarSenha'];
const EXPIRED = 'Your session has expired. Please log in again.';
const MAX_TIMEOUT = 2 ** 31 - 1;
let timer;

const read = (storage, key) => {
    try { return JSON.parse(storage.getItem(key)); } catch { return null; }
};
export const token = () => localStorage.getItem('token');
export const user = () => (token() ? read(localStorage, 'userData') : null);
export const role = () => user()?.profile?.type || 'VISITOR';

function expiration() {
    try {
        return (JSON.parse(atob(token().split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))).exp || 0) * 1000;
    } catch {
        return 0;
    }
}

export function startSession({ user: person, token: value }) {
    localStorage.setItem('userData', JSON.stringify(person));
    localStorage.setItem('token', value);
}

/** Depois de trocar a senha, as outras sessoes acabam e esta recebe um token novo. */
export const updateToken = value => localStorage.setItem('token', value);

/** O servidor sabe o perfil de agora. O guardado aqui e o do dia do login. */
export function updateUser(person) {
    localStorage.setItem('userData', JSON.stringify({ ...user(), ...person }));
}

function clear() {
    STORED.forEach(key => localStorage.removeItem(key));
    sessionStorage.removeItem('userInfo');
}

export function logOut() {
    clear();
    window.location.href = urlOf('home');
}

/** Pagina que exige conta vai para o login e volta depois dele. As outras recarregam como visitante. */
export function endSession(message = EXPIRED) {
    clear();
    if (needsLogin()) {
        askLogin(message);
        window.location.replace(urlOf('login'));
        return;
    }
    sessionStorage.setItem('sessionNotice', JSON.stringify({ message }));
    window.location.reload();
}

/** Guarda a pagina aberta, para voltar a ela depois do login. */
export function askLogin(message) {
    sessionStorage.setItem('sessionNotice', JSON.stringify({ message, returnTo: window.location.pathname + window.location.search + window.location.hash }));
}

/** O recado da pagina anterior. Some depois de lido, menos no login, que ainda precisa saber para onde voltar. */
export function pendingNotice(keep = false) {
    const notice = read(sessionStorage, 'sessionNotice');
    if (!keep) sessionStorage.removeItem('sessionNotice');
    return notice;
}

function check() {
    clearTimeout(timer);
    if (!token()) return;
    const remaining = expiration() - Date.now();
    if (remaining <= 0) endSession();
    else timer = setTimeout(check, Math.min(remaining, MAX_TIMEOUT));
}

/** Falso quando a pessoa foi mandada para o login: a pagina nao deve ser montada. */
export function startWatching() {
    // O relogio da pagina para quando o computador dorme ou a aba fica em segundo plano.
    document.addEventListener('visibilitychange', () => { if (!document.hidden) check(); });
    window.addEventListener('pageshow', event => { if (event.persisted) check(); });
    window.addEventListener('storage', event => {       // entrou ou saiu em outra aba
        if (event.key !== 'token' && event.key !== null) return;
        if (token()) window.location.reload();
        else endSession('You have been logged out.');
    });
    if (token() && (!user() || expiration() <= Date.now())) {
        endSession();
        return false;
    }
    if (!token() && needsLogin()) {
        endSession('Please log in to open this page.');
        return false;
    }
    check();
    return true;
}
