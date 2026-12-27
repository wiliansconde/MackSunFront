/* Os exemplos de codigo. Um exemplo pode servir para varios instrumentos, separados por virgula. */
import { call } from './api.js';

export const instrumentsOf = ({ instrument }) => (instrument || '').split(',').map(name => name.trim()).filter(Boolean);
export const loadCodes = () => call('wiki');
export const codesOf = (codes, instrument) => codes.filter(code => instrumentsOf(code).includes(instrument));
