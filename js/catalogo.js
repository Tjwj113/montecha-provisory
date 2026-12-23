(function montarCatalogo() {
  const grade = document.querySelector('.grade-produtos');
  const barraFiltros = document.querySelector('.filtros');   // só existe na página de produtos
  if (!grade) return;

  // Página inicial: data-destaques="foto1,foto2,..." mostra só esses produtos
  const destaques = grade.dataset.destaques ? grade.dataset.destaques.split(',').map(s => s.trim()) : null;
  const lista = destaques ? destaques.map(f => PRODUTOS.find(p => p.foto === f)).filter(Boolean) : PRODUTOS;

  // Cartões
  grade.innerHTML = lista.map(p => cartaoProduto(p, '')).join('');

  observarRevelar(grade);
  prepararCarrossel(grade);

  // Filtros (só na página de produtos)
  if (!barraFiltros) return;
  const contagem = f => PRODUTOS.filter(p => !f || p.familia === f).length;
  const opcoes = [['', 'Todos'], ...Object.entries(FAMILIAS)];
  barraFiltros.innerHTML = opcoes.map(([chave, rotulo]) =>
    `<button class="filtro" type="button" data-filtro="${chave}" aria-pressed="${chave === ''}">${rotulo}</button>`
  ).join('');

  barraFiltros.addEventListener('click', e => {
    const botao = e.target.closest('.filtro');
    if (!botao) return;
    const filtro = botao.dataset.filtro;
    barraFiltros.querySelectorAll('.filtro').forEach(b => b.setAttribute('aria-pressed', b === botao));
    grade.querySelectorAll('.produto').forEach(card => {
      card.hidden = !!filtro && card.dataset.familia !== filtro;
      if (!card.hidden) card.classList.add('visivel');
    });
    // Aviso curto para leitores de tela (em vez de ler a lista inteira de novo)
    const n = contagem(filtro);
    const status = document.getElementById('status-filtro');
    if (status) status.textContent = `${n} ${n === 1 ? 'produto' : 'produtos'}${filtro ? ' em ' + FAMILIAS[filtro] : ''}`;
  });
})();
