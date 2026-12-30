/* O endereço com #2013 abre o calendário daquele ano. */
function openYear() {
    const year = document.getElementById(decodeURIComponent(window.location.hash.slice(1)));
    if (year?.tagName === 'DETAILS') { year.open = true; year.scrollIntoView(); }
}

openYear();
window.addEventListener('hashchange', openYear);
