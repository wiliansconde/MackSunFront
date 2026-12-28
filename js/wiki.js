document.addEventListener('DOMContentLoaded', () => {
  const snippetsContainer = document.getElementById('snippets-container');
  const filtroInstrument = document.getElementById('filtro_instrument');
  const filtroFormat = document.getElementById('filtro_format');
  const filtroDescription = document.getElementById('filtro_description');
  const btnBuscar = document.getElementById('btn_buscar');
  const btnLimpar = document.getElementById('btn_limpar_filtro');
  const paginacaoContainer = document.getElementById('paginacao_container');
  const toggleFiltroTelescopios = document.getElementById('btn-toggle-telescopios');
  const contentFiltroTelescopios = document.getElementById('lista-telescopios');

  let snippetsData = [];
  let dadosFiltrados = [];
  let paginaAtual = 1;
  const itensPorPagina = 10;
  let telescopeOptions = [];

  function initTelescopeDropdown() {
    if (toggleFiltroTelescopios && contentFiltroTelescopios) {
      toggleFiltroTelescopios.addEventListener('click', (e) => {
        e.stopPropagation();
        const isOpen = contentFiltroTelescopios.style.display === 'block';
        contentFiltroTelescopios.style.display = isOpen ? 'none' : 'block';
        toggleFiltroTelescopios.classList.toggle('active', !isOpen);
      });

      window.addEventListener('click', (e) => {
        if (contentFiltroTelescopios && !contentFiltroTelescopios.contains(e.target) && 
            toggleFiltroTelescopios && !toggleFiltroTelescopios.contains(e.target)) {
          contentFiltroTelescopios.style.display = 'none';
          toggleFiltroTelescopios.classList.remove('active');
        }
      });
    }
  }

  function getSelectedTelescopes() {
    if (!contentFiltroTelescopios) return [];
    const checkboxes = document.querySelectorAll('#lista-telescopios input[type="checkbox"]:checked');
    return Array.from(checkboxes).map(cb => cb.value);
  }

  async function loadTelescopeOptions() {
    try {
      const response = await fetch(`${BASE_URL}instruments`);
      if (!response.ok) throw new Error('Error loading telescopes');
      const result = await response.json();
      if (!result.success) throw new Error('Failed to obtain telescope data');
      
      telescopeOptions = result.data || [];
      populateTelescopeDropdown();
    } catch (error) {
      console.error('Error loading telescopes:', error);
    }
  }

  function populateTelescopeDropdown() {
    if (!contentFiltroTelescopios) return;
    contentFiltroTelescopios.innerHTML = '';
    telescopeOptions.forEach(telescope => {
      const label = document.createElement('label');
      label.style.display = 'block';

      const checkbox = document.createElement('input');
      checkbox.type = 'checkbox';
      checkbox.name = 'telescopes';
      checkbox.value = telescope.name;

      label.appendChild(checkbox);
      label.append(` ${telescope.name}`);
      contentFiltroTelescopios.appendChild(label);
    });
  }

  async function fetchSnippets(params = {}) {
    try {
      const query = new URLSearchParams(params).toString();
      const url = `https://macksun-back-prod.azurewebsites.net/wiki${query ? `?${query}` : ''}`;
      const response = await fetch(url, {
        headers: {
          'Content-Type': 'application/json'
        }
      });
      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Erro ao buscar snippets: ${response.status} - ${errorText}`);
      }
      const result = await response.json();
      snippetsData = Array.isArray(result.data) ? result.data : result.data ? [result.data] : [];
      dadosFiltrados = snippetsData;
      paginaAtual = 1;
      renderizarPagina();
    } catch (error) {
      snippetsContainer.innerHTML = `<p class="invalid_message_error">An error occurred while loading the snippets: ${error.message}</p>`;
      paginacaoContainer.innerHTML = '';
    }
  }

  function renderSnippets(data) {
    snippetsContainer.innerHTML = '';
    if (!data.length) {
      snippetsContainer.innerHTML = '<p>No results found for the selected filters.</p>';
      return;
    }

    data.forEach(snippet => {
      const card = document.createElement('div');
      card.classList.add('snippet-card');

      const codeId = `code-${Math.random().toString(36).substring(2, 9)}`;

      card.innerHTML = `
        <div class="snippet-header">
          <div>
            <h3>Instrument: ${snippet.instrument}</h3>
            <p><strong>Format:</strong> ${snippet.format}</p>
            <p><strong>Description:</strong> ${snippet.description}</p>
          </div>
          <div class="snippet-actions">
            <button class="btnGray_table show-code-btn" data-target="${codeId}">Show Code</button>
            <button class="btnGray_table copy-btn" data-target="${codeId}">Copy code</button>
          </div>
        </div>
        <div class="code-wrapper" id="${codeId}" style="display:none;">
          <pre><code class="language-python">
  ${Prism.highlight(snippet.code, Prism.languages.python, 'python')}
          </code></pre>
        </div>
      `;
      snippetsContainer.appendChild(card);

      document.querySelectorAll('.copy-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const targetId = btn.getAttribute('data-target');
        const codeElement = document.getElementById(targetId);
        if (!codeElement) return;

        navigator.clipboard.writeText(codeElement.textContent).then(() => {
            const originalText = "Copy code";
            btn.textContent = 'Copied!';
            setTimeout(() => {
              btn.textContent = originalText;
            }, 2000);
          }
        );
      });
    });
    });

    // Ativar eventos dos botões
    const buttons = document.querySelectorAll('.show-code-btn');
    buttons.forEach(btn => {
      btn.addEventListener('click', () => {
        const target = document.getElementById(btn.dataset.target);
        if (target.style.display === 'none') {
          target.style.display = 'block';
          btn.textContent = 'Hide Code';
        } else {
          target.style.display = 'none';
          btn.textContent = 'Show Code';
        }
      });
    });
  }

  function renderizarPagina() {
    const inicio = (paginaAtual - 1) * itensPorPagina;
    const fim = inicio + itensPorPagina;
    const dadosPagina = dadosFiltrados.slice(inicio, fim);
    renderSnippets(dadosPagina);
    renderizarPaginacao();
  }

  function renderizarPaginacao() {
    paginacaoContainer.innerHTML = '';
    const totalPaginas = Math.ceil(dadosFiltrados.length / itensPorPagina);
    if (totalPaginas <= 1) return;
    const criarBotao = (texto, pagina, isActive = false, isDisabled = false) => {
      const btn = document.createElement('button');
      btn.textContent = texto;
      if (isActive) btn.classList.add('active');
      if (isDisabled) {
        btn.disabled = true;
        btn.classList.add('disabled');
      } else {
        btn.addEventListener('click', () => {
          paginaAtual = pagina;
          renderizarPagina();
        });
      }
      return btn;
    };
    paginacaoContainer.appendChild(criarBotao('Previous', paginaAtual - 1, false, paginaAtual === 1));
    const adicionarReticencias = () => {
      const span = document.createElement('span');
      span.textContent = '...';
      span.classList.add('reticencias');
      paginacaoContainer.appendChild(span);
    };
    const mostrarIntervalo = (start, end) => {
      for (let i = start; i <= end; i++) {
        paginacaoContainer.appendChild(criarBotao(i, i, i === paginaAtual));
      }
    };
    const mostrarInicio = () => {
      paginacaoContainer.appendChild(criarBotao(1, 1, paginaAtual === 1));
    };
    const mostrarFim = () => {
      paginacaoContainer.appendChild(criarBotao(totalPaginas, totalPaginas, paginaAtual === totalPaginas));
    };
    if (totalPaginas <= 7) {
      mostrarIntervalo(1, totalPaginas);
    } else {
      if (paginaAtual <= 4) {
        mostrarIntervalo(1, 5);
        adicionarReticencias();
        mostrarFim();
      } else if (paginaAtual >= totalPaginas - 3) {
        mostrarInicio();
        adicionarReticencias();
        mostrarIntervalo(totalPaginas - 4, totalPaginas);
      } else {
        mostrarInicio();
        adicionarReticencias();
        mostrarIntervalo(paginaAtual - 1, paginaAtual + 1);
        adicionarReticencias();
        mostrarFim();
      }
    }
    paginacaoContainer.appendChild(criarBotao('Next', paginaAtual + 1, false, paginaAtual === totalPaginas));
  }

  btnBuscar.addEventListener('click', () => {
    const params = {};
    const selectedTelescopes = getSelectedTelescopes();
    const format = filtroFormat.value.trim();
    const description = filtroDescription.value.trim();
    
    if (selectedTelescopes.length > 0) {
      params.instrument = selectedTelescopes.join(',');
    }
    if (format) params.format = format;
    if (description) params.description = description;
    
    fetchSnippets(params);
  });

  btnLimpar.addEventListener('click', () => {
    filtroFormat.value = '';
    filtroDescription.value = '';
    if (contentFiltroTelescopios) {
      const checkboxes = document.querySelectorAll('#lista-telescopios input[type="checkbox"]');
      checkboxes.forEach(cb => cb.checked = false);
    }
    fetchSnippets();
  });

  initTelescopeDropdown();
  loadTelescopeOptions().then(() => fetchSnippets());
});
