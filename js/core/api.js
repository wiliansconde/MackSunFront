/* Toda chamada ao servidor passa por aqui: o token, o erro em palavras e o fim da sessao. */
import { endSession, token } from './session.js';

const LONGEST_WAIT = 120000;       // o servidor pode estar acordando

/** Devolve o data da resposta. Em erro, lanca um Error com o texto que a pessoa le. */
export async function call(path, { method = 'GET', body, type } = {}) {
    const sent = token();
    const headers = {};
    if (sent) headers.Authorization = `Bearer ${sent}`;
    if (body) headers['Content-Type'] = type || 'application/json';
    let response;
    try {
        response = await fetch(BASE_URL + path, { method, headers, body: body && !type ? JSON.stringify(body) : body, signal: AbortSignal.timeout(LONGEST_WAIT) });
    } catch (error) {
        await new Promise(done => { setTimeout(done, 500); });       // o Firefox cancela a chamada quando a pessoa sai da pagina: nao e erro
        throw new Error(error.name === 'TimeoutError'
            ? 'The server took too long to answer. Reload the page and check before trying again.'
            : 'Network error or server unavailable. Try again.');
    }
    if (response.status === 401 && sent) {
        endSession();
        return new Promise(() => {});       // a pagina esta sendo trocada
    }
    const answer = await response.json().catch(() => ({}));
    if (!response.ok || answer.success === false) {
        const reason = response.status === 403 ? 'Your profile does not open this. Log in again if it changed.' : 'The server did not answer. Try again.';
        throw Object.assign(new Error(answer.message || reason), { status: response.status, field: answer.data?.field });
    }
    return answer.data;
}

let instruments;
/** Os instrumentos do portal. Unica origem de nome, texto, foto e resolucao nas paginas publicas. */
export function loadInstruments() {
    instruments ||= call('public/instruments').then(list => list.map(withPhoto));
    return instruments;
}
/** A foto vem com o endereco dentro do servidor. */
export const withPhoto = item => ({ ...item, photoUrl: item.photoUrl && BASE_URL + item.photoUrl });
