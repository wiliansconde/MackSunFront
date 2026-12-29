/* A página e os metadados usam o mesmo snapshot. A consulta ao vivo fica em Download Data. */
function openYear() {
    const year = document.getElementById(decodeURIComponent(window.location.hash.slice(1)));
    if (year?.tagName === 'DETAILS') { year.open = true; year.scrollIntoView(); }
}

openYear();
window.addEventListener('hashchange', openYear);
