/* O que as páginas de dataset mostram, lido das rotas públicas do back. */
export async function loadDatasets(get) {
    const instruments = await get('public/instruments');
    if (!Array.isArray(instruments)) throw new Error('Invalid instrument catalog.');
    const datasets = [];
    for (const instrument of instruments) {
        const address = `public/instruments/${encodeURIComponent(instrument.instrument)}`;
        const found = await get(`${address}/days`);
        const days = Object.entries(found.days).map(([day, positions]) => ({
            day, resolutions: positions.map(position => found.resolutions[position])
        })).sort((a, b) => a.day.localeCompare(b.day));
        if (!days.length) continue;
        const published = new Set(days.flatMap(day => day.resolutions));
        const resolutions = instrument.resolutions.filter(({ group, label }) => published.has(`${group}|${label}`));
        if (published.size !== resolutions.length) throw new Error(`Inconsistent products for ${instrument.instrument}.`);
        const files = await get(`${address}/files`);
        const columns = files.columns.filter(field => field.kind === 'column' && !field.removed);
        datasets.push({ ...instrument, resolutions, columns, days });
    }
    return datasets;
}
