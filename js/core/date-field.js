/**
 * Campos de data sempre em ingles e em YYYY-MM-DD, como nas tabelas do portal. O campo e o
 * calendario nativos seguem o idioma do navegador e nao aceitam outro.
 * Como no campo nativo, `value` e a data completa ou vazio.
 */
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const WEEKDAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];

/** Troca um campo de data do navegador pelo do portal. */
export function asDate(input) {
    const text = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value');
    const typed = () => text.get.call(input).trim();
    const isDate = value => /^\d{4}-\d{2}-\d{2}$/.test(value)
        && !Number.isNaN(Date.parse(value)) && new Date(value).toISOString().startsWith(value);

    input.type = 'text';
    input.placeholder = 'YYYY-MM-DD';
    input.maxLength = 10;
    input.inputMode = 'numeric';
    input.autocomplete = 'off';
    Object.defineProperty(input, 'value', {
        get: () => (isDate(typed()) ? typed() : ''),
        set: value => {
            text.set.call(input, value);
            input.removeAttribute('aria-invalid');
        }
    });

    const button = document.createElement('button');
    button.type = 'button';
    button.setAttribute('aria-label', 'Open calendar');
    button.setAttribute('aria-expanded', 'false');
    button.innerHTML = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/></svg>';
    const field = document.createElement('span');
    field.className = 'campo_data';
    input.replaceWith(field);
    field.append(input, button);

    input.addEventListener('input', event => {
        const value = typed();
        if (event.inputType?.startsWith('delete') || input.selectionStart < value.length) return;
        const [, year, month, day] = value.replace(/\D/g, '').match(/^(\d{0,4})(\d{0,2})(\d{0,2})/);
        text.set.call(input, [year, month, day].filter(Boolean).join('-'));
    });
    input.addEventListener('change', () => input.setAttribute('aria-invalid', Boolean(typed()) && !input.value));

    let calendar = null;

    function close() {
        calendar?.remove();
        calendar = null;
        button.setAttribute('aria-expanded', 'false');
    }

    function choose(day) {
        input.value = day;
        close();
        input.focus();
        input.dispatchEvent(new Event('change', { bubbles: true }));
    }

    /** Desenha o mes. month vai de 0 a 11, e -1 ou 12 passam para o ano vizinho. */
    function draw(year, month) {
        const first = new Date(Date.UTC(year, month, 1));
        year = first.getUTCFullYear();
        month = first.getUTCMonth();
        const today = new Date().toISOString().slice(0, 10);
        const min = input.min || '1990-01-01';
        const max = input.max || today;
        const make = (tag, props, ...children) => {
            const element = Object.assign(document.createElement(tag), props);
            element.append(...children);
            return element;
        };
        const select = (label, options, value, onchange) => {
            const element = make('select', { onchange: () => onchange(Number(element.value)) },
                ...options.map(([key, name]) => make('option', { value: key }, String(name))));
            element.value = value;
            element.setAttribute('aria-label', label);
            return element;
        };
        const step = (label, sign, delta, off) => {
            const element = make('button', { type: 'button', disabled: off, onclick: () => draw(year, month + delta) }, sign);
            element.setAttribute('aria-label', label);
            return element;
        };
        const firstYear = Math.min(Number(min.slice(0, 4)), year);
        const lastYear = Math.max(Number(max.slice(0, 4)), year);
        const years = Array.from({ length: lastYear - firstYear + 1 }, (_, index) => [lastYear - index, lastYear - index]);
        const shown = first.toISOString().slice(0, 7);
        const head = make('div', { className: 'calendario_topo' },
            step('Previous month', '\u2039', -1, shown <= min.slice(0, 7)),
            select('Month', MONTHS.map((name, index) => [index, name]), month, value => draw(year, value)),
            select('Year', years, year, value => draw(value, month)),
            step('Next month', '\u203a', 1, shown >= max.slice(0, 7)));

        const days = make('div', { className: 'calendario_dias' }, ...WEEKDAYS.map(name => make('span', {}, name)));
        for (let index = 0; index < first.getUTCDay(); index++) days.append(make('span', {}));
        const total = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
        for (let number = 1; number <= total; number++) {
            const day = `${shown}-${String(number).padStart(2, '0')}`;
            const element = make('button', { type: 'button', disabled: day < min || day > max, onclick: () => choose(day) }, String(number));
            element.setAttribute('aria-label', day);
            if (day === input.value) element.setAttribute('aria-current', 'date');
            days.append(element);
        }
        calendar.replaceChildren(head, days);
    }

    button.addEventListener('click', event => {
        event.preventDefault();
        if (calendar) return close();
        calendar = document.createElement('div');
        calendar.className = 'calendario';
        calendar.setAttribute('role', 'dialog');
        calendar.setAttribute('aria-label', 'Choose a date');
        field.append(calendar);
        button.setAttribute('aria-expanded', 'true');
        const [year, month] = (input.value || input.max || new Date().toISOString()).split('-').map(Number);
        draw(year, month - 1);
    });
    // O campo fica dentro de um label: sem isto, o clique no calendario passaria para o campo.
    field.addEventListener('click', event => calendar?.contains(event.target) && event.preventDefault());
    // No inicio do clique, porque ao trocar de mes o botao clicado sai da pagina.
    document.addEventListener('pointerdown', event => field.contains(event.target) || close());
    field.addEventListener('focusout', event => event.relatedTarget && !field.contains(event.relatedTarget) && close());
    field.addEventListener('keydown', event => {
        if (event.key !== 'Escape' || !calendar) return;
        event.stopPropagation();
        close();
        button.focus();
    });
}
