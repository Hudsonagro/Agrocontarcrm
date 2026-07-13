
const STORAGE_KEY = 'dashboard_bdr_registros_v1';

const moeda = new Intl.NumberFormat('pt-BR', {
  style: 'currency',
  currency: 'BRL'
});

let registros = carregarRegistros();
let charts = {};

const els = {
  sections: document.querySelectorAll('.content-section'),
  navItems: document.querySelectorAll('.nav-item'),
  form: document.getElementById('formRegistro'),
  registroId: document.getElementById('registroId'),
  data: document.getElementById('data'),
  bdr: document.getElementById('bdr'),
  vendedor: document.getElementById('vendedor'),
  atividades: document.getElementById('atividades'),
  agendadas: document.getElementById('agendadas'),
  ocorridas: document.getElementById('ocorridas'),
  propostas: document.getElementById('propostas'),
  valorPropostas: document.getElementById('valorPropostas'),
  valorFechado: document.getElementById('valorFechado'),
  btnCancelarEdicao: document.getElementById('btnCancelarEdicao'),
  btnSalvar: document.getElementById('btnSalvar'),
  formTitle: document.getElementById('formTitle'),
  tabela: document.getElementById('tabelaRegistros'),
  filtroTipoPeriodo: document.getElementById('filtroTipoPeriodo'),
  grupoFiltroSemana: document.getElementById('grupoFiltroSemana'),
  grupoFiltroMes: document.getElementById('grupoFiltroMes'),
  filtroSemana: document.getElementById('filtroSemana'),
  filtroMes: document.getElementById('filtroMes'),
  filtroBdr: document.getElementById('filtroBdr'),
  filtroVendedor: document.getElementById('filtroVendedor'),
  btnLimparFiltros: document.getElementById('btnLimparFiltros'),
  btnExportar: document.getElementById('btnExportar'),
  btnBackup: document.getElementById('btnBackup')
};

inicializar();

function inicializar() {
  if (!registros.length) {
    registros = [
      criarRegistroExemplo('2026-07-03', 'Mikaeli Costa', 'Davi Cruvinel', 82, 12, 9, 3, 210000, 85000),
      criarRegistroExemplo('2026-07-03', 'Leonardo Gomes', 'Davi Cruvinel', 95, 15, 11, 4, 320000, 120000)
    ];
    salvarRegistros();
  }

  els.data.value = new Date().toISOString().slice(0,10);
  configurarEventos();
  atualizarTudo();
}

function criarRegistroExemplo(data, bdr, vendedor, atividades, agendadas, ocorridas, propostas, valorPropostas, valorFechado) {
  return {
    id: crypto.randomUUID(),
    data,
    bdr,
    vendedor,
    atividades,
    agendadas,
    ocorridas,
    propostas,
    valorPropostas,
    valorFechado
  };
}

function configurarEventos() {
  els.navItems.forEach(btn => {
    btn.addEventListener('click', () => abrirSecao(btn.dataset.section, btn));
  });

  els.form.addEventListener('submit', salvarFormulario);
  els.btnCancelarEdicao.addEventListener('click', cancelarEdicao);

  [
    els.filtroTipoPeriodo,
    els.filtroSemana,
    els.filtroMes,
    els.filtroBdr,
    els.filtroVendedor
  ].forEach(el => el.addEventListener('change', atualizarTudo));

  els.filtroTipoPeriodo.addEventListener('change', atualizarVisibilidadePeriodo);
  els.btnLimparFiltros.addEventListener('click', limparFiltros);
  els.btnExportar.addEventListener('click', exportarCSV);
  els.btnBackup.addEventListener('click', backupJSON);
}

function abrirSecao(id, botao) {
  els.sections.forEach(s => s.classList.toggle('active', s.id === id));
  els.navItems.forEach(n => n.classList.remove('active'));
  if (botao) botao.classList.add('active');
}

function salvarFormulario(event) {
  event.preventDefault();

  const registro = {
    id: els.registroId.value || crypto.randomUUID(),
    data: els.data.value,
    bdr: els.bdr.value,
    vendedor: els.vendedor.value,
    atividades: numero(els.atividades.value),
    agendadas: numero(els.agendadas.value),
    ocorridas: numero(els.ocorridas.value),
    propostas: numero(els.propostas.value),
    valorPropostas: numero(els.valorPropostas.value),
    valorFechado: numero(els.valorFechado.value)
  };

  if (registro.ocorridas > registro.agendadas) {
    alert('Reuniões ocorridas não podem ser maiores que reuniões agendadas.');
    return;
  }

  if (registro.propostas > registro.ocorridas) {
    alert('Propostas geradas não podem ser maiores que reuniões ocorridas.');
    return;
  }

  const indice = registros.findIndex(r => r.id === registro.id);
  if (indice >= 0) registros[indice] = registro;
  else registros.push(registro);

  salvarRegistros();
  resetarFormulario();
  atualizarTudo();
  abrirSecao('historicoSection', document.querySelector('[data-section="historicoSection"]'));
}

function editarRegistro(id) {
  const r = registros.find(item => item.id === id);
  if (!r) return;

  els.registroId.value = r.id;
  els.data.value = r.data;
  els.bdr.value = r.bdr;
  els.vendedor.value = r.vendedor;
  els.atividades.value = numero(r.atividades);
  els.agendadas.value = r.agendadas;
  els.ocorridas.value = r.ocorridas;
  els.propostas.value = r.propostas;
  els.valorPropostas.value = r.valorPropostas;
  els.valorFechado.value = r.valorFechado;

  els.formTitle.textContent = 'Editar dados semanais';
  els.btnSalvar.textContent = 'Atualizar registro';
  els.btnCancelarEdicao.hidden = false;

  abrirSecao('cadastroSection', document.querySelector('[data-section="cadastroSection"]'));
}

function excluirRegistro(id) {
  if (!confirm('Deseja excluir este registro?')) return;
  registros = registros.filter(r => r.id !== id);
  salvarRegistros();
  atualizarTudo();
}

function cancelarEdicao() {
  resetarFormulario();
}

function resetarFormulario() {
  els.form.reset();
  els.registroId.value = '';
  els.data.value = new Date().toISOString().slice(0,10);
  els.formTitle.textContent = 'Lançar dados semanais';
  els.btnSalvar.textContent = 'Salvar registro';
  els.btnCancelarEdicao.hidden = true;
}

function atualizarTudo() {
  atualizarVisibilidadePeriodo();
  atualizarFiltros();
  const filtrados = filtrarRegistros();
  atualizarKPIs(filtrados);
  atualizarGraficos(filtrados);
  atualizarFunil(filtrados);
  renderizarTabela();
}

function atualizarVisibilidadePeriodo() {
  const tipo = els.filtroTipoPeriodo.value;
  els.grupoFiltroSemana.hidden = tipo !== 'semana';
  els.grupoFiltroMes.hidden = tipo !== 'mes';
}

function atualizarFiltros() {
  preencherSelect(els.filtroBdr, [...new Set(registros.map(r => r.bdr))].sort());
  preencherSelect(els.filtroVendedor, [...new Set(registros.map(r => r.vendedor))].sort());
}

function preencherSelect(select, valores) {
  const atual = select.value;
  select.innerHTML = '<option value="">Todos</option>' +
    valores.map(v => `<option value="${escapeHtml(v)}">${escapeHtml(v)}</option>`).join('');
  if (valores.includes(atual)) select.value = atual;
}

function filtrarRegistros() {
  return registros.filter(r => {
    const data = new Date(r.data + 'T00:00:00');
    const tipo = els.filtroTipoPeriodo.value;

    let periodoOk = true;
    if (tipo === 'semana' && els.filtroSemana.value) {
      periodoOk = obterSemanaISO(data) === els.filtroSemana.value;
    }
    if (tipo === 'mes' && els.filtroMes.value) {
      periodoOk = r.data.slice(0,7) === els.filtroMes.value;
    }

    const bdrOk = !els.filtroBdr.value || r.bdr === els.filtroBdr.value;
    const vendedorOk = !els.filtroVendedor.value || r.vendedor === els.filtroVendedor.value;

    return periodoOk && bdrOk && vendedorOk;
  });
}

function atualizarKPIs(lista) {
  const total = somar(lista);
  document.getElementById('kpiAtividades').textContent = total.atividades;
  document.getElementById('kpiAgendadas').textContent = total.agendadas;
  document.getElementById('kpiOcorridas').textContent = total.ocorridas;
  document.getElementById('kpiPropostas').textContent = total.propostas;
  document.getElementById('kpiValorPropostas').textContent = moeda.format(total.valorPropostas);
  document.getElementById('kpiValorFechado').textContent = moeda.format(total.valorFechado);
  document.getElementById('kpiComparecimento').textContent =
    total.agendadas ? `${((total.ocorridas / total.agendadas) * 100).toFixed(1)}%` : '0%';
}

function atualizarGraficos(lista) {
  Object.values(charts).forEach(c => c.destroy());
  charts = {};

  const porSemana = agrupar(lista, r => obterSemanaISO(new Date(r.data + 'T00:00:00')));
  const semanas = Object.keys(porSemana).sort();

  charts.evolucao = new Chart(document.getElementById('chartEvolucao'), {
    type: 'line',
    data: {
      labels: semanas,
      datasets: [
        { label: 'Atividades', data: semanas.map(s => somar(porSemana[s]).atividades), tension: .3 },
        { label: 'Agendadas', data: semanas.map(s => somar(porSemana[s]).agendadas), tension: .3 },
        { label: 'Ocorridas', data: semanas.map(s => somar(porSemana[s]).ocorridas), tension: .3 },
        { label: 'Propostas', data: semanas.map(s => somar(porSemana[s]).propostas), tension: .3 }
      ]
    },
    options: opcoesBase()
  });

  const porBdr = agrupar(lista, r => r.bdr);
  const bdrs = Object.keys(porBdr);

  charts.bdr = new Chart(document.getElementById('chartBdr'), {
    type: 'bar',
    data: {
      labels: bdrs,
      datasets: [
        { label: 'Atividades', data: bdrs.map(b => somar(porBdr[b]).atividades) },
        { label: 'Agendadas', data: bdrs.map(b => somar(porBdr[b]).agendadas) },
        { label: 'Ocorridas', data: bdrs.map(b => somar(porBdr[b]).ocorridas) },
        { label: 'Propostas', data: bdrs.map(b => somar(porBdr[b]).propostas) }
      ]
    },
    options: opcoesBase()
  });

  charts.financeiro = new Chart(document.getElementById('chartFinanceiro'), {
    type: 'bar',
    data: {
      labels: bdrs,
      datasets: [
        { label: 'Valor propostas', data: bdrs.map(b => somar(porBdr[b]).valorPropostas) },
        { label: 'Valor fechado', data: bdrs.map(b => somar(porBdr[b]).valorFechado) }
      ]
    },
    options: {
      ...opcoesBase(),
      scales: {
        y: {
          beginAtZero: true,
          ticks: { callback: valor => moeda.format(valor) }
        }
      },
      plugins: {
        legend: { position: 'bottom' },
        tooltip: {
          callbacks: {
            label: ctx => `${ctx.dataset.label}: ${moeda.format(ctx.raw)}`
          }
        }
      }
    }
  });
}

function atualizarFunil(lista) {
  const total = somar(lista);
  const maior = Math.max(total.atividades, total.agendadas, 1);

  const etapas = [
    ['Atividades totais', total.atividades],
    ['Reuniões agendadas', total.agendadas],
    ['Reuniões ocorridas', total.ocorridas],
    ['Propostas geradas', total.propostas]
  ];

  document.getElementById('funilComercial').innerHTML = etapas.map(([nome, valor]) => {
    const largura = Math.max(28, (valor / maior) * 100);
    return `
      <div class="funnel-step" style="width:${largura}%">
        ${nome}: ${valor}
        <small>${maior ? ((valor / maior) * 100).toFixed(1) : 0}% da etapa inicial</small>
      </div>
    `;
  }).join('');
}

function renderizarTabela() {
  const ordenados = [...registros].sort((a,b) => b.data.localeCompare(a.data));

  if (!ordenados.length) {
    els.tabela.innerHTML = '<tr><td colspan="11" class="empty-state">Nenhum registro cadastrado.</td></tr>';
    return;
  }

  els.tabela.innerHTML = ordenados.map(r => `
    <tr>
      <td>${formatarData(r.data)}</td>
      <td>${obterSemanaISO(new Date(r.data + 'T00:00:00'))}</td>
      <td>${escapeHtml(r.bdr)}</td>
      <td>${escapeHtml(r.vendedor)}</td>
      <td>${numero(r.atividades)}</td>
      <td>${r.agendadas}</td>
      <td>${r.ocorridas}</td>
      <td>${r.propostas}</td>
      <td>${moeda.format(r.valorPropostas)}</td>
      <td>${moeda.format(r.valorFechado)}</td>
      <td>
        <div class="action-group">
          <button class="icon-button" onclick="editarRegistro('${r.id}')">Editar</button>
          <button class="icon-button delete" onclick="excluirRegistro('${r.id}')">Excluir</button>
        </div>
      </td>
    </tr>
  `).join('');
}

function limparFiltros() {
  els.filtroTipoPeriodo.value = 'todos';
  els.filtroSemana.value = '';
  els.filtroMes.value = '';
  els.filtroBdr.value = '';
  els.filtroVendedor.value = '';
  atualizarTudo();
}

function exportarCSV() {
  const cabecalho = [
    'Data','Semana','BDR','Vendedor','Atividades Totais','Reuniões Agendadas','Reuniões Ocorridas',
    'Propostas Geradas','Valor Propostas','Valor Fechado'
  ];

  const linhas = registros.map(r => [
    r.data,
    obterSemanaISO(new Date(r.data + 'T00:00:00')),
    r.bdr,
    r.vendedor,
    numero(r.atividades),
    r.agendadas,
    r.ocorridas,
    r.propostas,
    r.valorPropostas,
    r.valorFechado
  ]);

  const csv = [cabecalho, ...linhas]
    .map(linha => linha.map(v => `"${String(v).replaceAll('"','""')}"`).join(';'))
    .join('\n');

  baixarArquivo('dados-bdr.csv', '\ufeff' + csv, 'text/csv;charset=utf-8');
}

function backupJSON() {
  baixarArquivo(
    'backup-dashboard-bdr.json',
    JSON.stringify(registros, null, 2),
    'application/json'
  );
}

function baixarArquivo(nome, conteudo, tipo) {
  const blob = new Blob([conteudo], { type: tipo });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = nome;
  link.click();
  URL.revokeObjectURL(url);
}

function carregarRegistros() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
  } catch {
    return [];
  }
}

function salvarRegistros() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(registros));
}

function somar(lista) {
  return lista.reduce((acc, r) => {
    acc.atividades += numero(r.atividades);
    acc.agendadas += numero(r.agendadas);
    acc.ocorridas += numero(r.ocorridas);
    acc.propostas += numero(r.propostas);
    acc.valorPropostas += numero(r.valorPropostas);
    acc.valorFechado += numero(r.valorFechado);
    return acc;
  }, { atividades: 0, agendadas: 0, ocorridas: 0, propostas: 0, valorPropostas: 0, valorFechado: 0 });
}

function agrupar(lista, chaveFn) {
  return lista.reduce((acc, item) => {
    const chave = chaveFn(item);
    (acc[chave] ||= []).push(item);
    return acc;
  }, {});
}

function obterSemanaISO(data) {
  const d = new Date(Date.UTC(data.getFullYear(), data.getMonth(), data.getDate()));
  const dia = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dia);
  const inicioAno = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  const semana = Math.ceil((((d - inicioAno) / 86400000) + 1) / 7);
  return `${d.getUTCFullYear()}-W${String(semana).padStart(2,'0')}`;
}

function formatarData(data) {
  return new Date(data + 'T00:00:00').toLocaleDateString('pt-BR');
}

function opcoesBase() {
  return {
    responsive: true,
    maintainAspectRatio: false,
    interaction: { mode: 'index', intersect: false },
    plugins: { legend: { position: 'bottom' } },
    scales: { y: { beginAtZero: true } }
  };
}

function numero(valor) {
  const n = Number(valor);
  return Number.isFinite(n) ? n : 0;
}

function escapeHtml(valor) {
  return String(valor)
    .replaceAll('&','&amp;')
    .replaceAll('<','&lt;')
    .replaceAll('>','&gt;')
    .replaceAll('"','&quot;')
    .replaceAll("'","&#039;");
}

window.editarRegistro = editarRegistro;
window.excluirRegistro = excluirRegistro;
