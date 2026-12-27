/* O que as paginas de dataset mostram. O gerador diario e o navegador usam a mesma leitura. */

/** get(address): devolve o data da resposta do back. */
export async function loadDatasets(get) {
    const instruments = (await get('public/instruments')).filter(({ firstDay }) => firstDay);
    return Promise.all(instruments.map(async instrument => {
        const address = `public/instruments/${encodeURIComponent(instrument.instrument)}`;
        const [files, found] = await Promise.all([get(`${address}/files`), get(`${address}/days`)]);
        // O dia conta quando tem dado cientifico, como no calendario do portal.
        const days = Object.entries(found.days).map(([day, positions]) => ({ day, resolutions: positions.map(position => found.resolutions[position]) }))
            .filter(({ resolutions }) => resolutions.some(name => name.startsWith('Science data|')));
        return { ...instrument, columns: files.columns.filter(({ kind }) => kind === 'column'), days };
    })).then(datasets => datasets.filter(({ days }) => days.length));
}
