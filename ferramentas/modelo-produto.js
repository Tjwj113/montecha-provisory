const { cartaoProduto } = require('../js/produtos-dados');

const nutrientes = [
  ['valorEnergetico', 'Valor energético (kcal)'],
  ['carboidratos', 'Carboidratos (g)'],
  ['acucaresTotais', 'Açúcares totais (g)'],
  ['acucaresAdicionados', 'Açúcares adicionados (g)'],
  ['proteinas', 'Proteínas (g)'],
  ['gordurasTotais', 'Gorduras totais (g)'],
  ['gordurasSaturadas', 'Gorduras saturadas (g)'],
  ['gordurasTrans', 'Gorduras trans (g)'],
  ['fibrasAlimentares', 'Fibras alimentares (g)'],
  ['sodio', 'Sódio (mg)'],
];

const camposFicha = [
  ['codigo', 'Código', '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M7 9h10M7 13h6"/>'],
  ['dun', 'DUN', '<path d="M3 7v10M6 7v10M10 7v10M13 7v10M17 7v10M21 7v10"/>'],
  ['ean', 'EAN 13', '<path d="M3 4v14M7 4v14M10 4v10M13 4v14M17 4v10M21 4v14M7 21h10"/>'],
  ['pesoCaixa', 'Peso por caixa', '<path d="M8 8a4 4 0 1 1 8 0M6 8h12l3 13H3z"/>'],
  ['unidadesCaixa', 'Unidades por caixa', '<path d="m3 7 9-4 9 4v10l-9 4-9-4zM3 7l9 4 9-4M12 11v10M7.5 5l9 4"/>'],
  ['validade', 'Validade', '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4M17 3v4M3 10h18m-13 5 2 2 4-4"/>'],
];

function e(texto) {
  return String(texto).replace(/[&<>"']/g, c => ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'})[c]);
}

function topo(p, previa, head) {
  const url = `https://montecha.com.br/produto/${p.slug}.html`;
  const titulo = `${p.nome} para revenda | Montechã Alimentos`;
  const descricao = `${p.desc} Fábrica em Pará de Minas (MG).`;
  const breadcrumb = {
    '@context': 'https://schema.org', '@type': 'BreadcrumbList',
    itemListElement: [
      ['Início', 'https://montecha.com.br/'],
      ['Produtos', 'https://montecha.com.br/produtos.html'],
      [p.nome, url],
    ].map(([name, item], i) => ({ '@type': 'ListItem', position: i + 1, name, item })),
  };
  return `<!doctype html>
<!-- Página gerada: não edite aqui, rode ferramentas/gerar-paginas.js -->
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${e(titulo)}</title>
<meta name="description" content="${e(descricao)}">
${previa ? '<meta name="robots" content="noindex, nofollow">\n' : ''}<link rel="canonical" href="${e(url)}">
<meta property="og:type" content="website">
<meta property="og:locale" content="pt_BR">
<meta property="og:site_name" content="Montechã Alimentos">
<meta property="og:url" content="${e(url)}">
<meta property="og:title" content="${e(titulo)}">
<meta property="og:description" content="${e(descricao)}">
<meta property="og:image" content="https://montecha.com.br/img/compartilhar/${e(p.slug)}.jpg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="Embalagem: ${e(p.nome)}">
${head}
<link rel="stylesheet" href="../css/produto.css?v=20261223s">
<script type="application/ld+json">
${JSON.stringify(breadcrumb, null, 2).replace(/</g, '\\u003c')}
</script>
</head>`;
}

function caminho(p) {
  return `<nav class="caminho" aria-label="Você está em">
  <a href="../produtos.html">Produtos</a><span aria-hidden="true">/</span><span aria-current="page">${e(p.nome)}</span>
</nav>`;
}

function apresentacao(p, informacaoNutricional) {
  const foto = tipo => `../img/produtos/${e(p.foto)}-${tipo}.webp`;
  const embalagem = `<img class="foto-principal" src="${foto('embalagem')}" alt="Embalagem: ${e(p.nome)}" width="640" height="800">`;
  return `<section class="apresentacao-produto" aria-labelledby="nome-produto">
  <div class="galeria-produto">
    ${p.semAberto ? embalagem : `<div class="foto-troca">
      <div class="fotos-trilho">
      ${embalagem}
      <img class="foto-aberta" src="${foto('aberto')}" alt="${e(p.nome)} fora da embalagem" width="640" height="800">
      </div>
      <button class="foto-botao" type="button" aria-pressed="false" aria-label="Ver ${e(p.nome)} fora da embalagem"></button>
    </div>`}
  </div>
  <div class="apresentacao-texto">
    <h1 id="nome-produto">${e(p.nome)}</h1>
    ${informacaoNutricional}
  </div>
</section>`;
}

function fichaTecnica(ficha, previa) {
  const grupos = ficha.apresentacoes.map(a => {
    const cards = camposFicha.filter(([chave]) => previa || a[chave]).map(([chave, rotulo, desenho]) => `<div class="ficha-card">
      <dt><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${desenho}</svg>${rotulo}</dt>
      <dd>${e(a[chave] || 'A informar')}</dd>
    </div>`).join('\n    ');
    if (!cards) return '';
    return `${ficha.apresentacoes.length > 1 ? `<h3>${e(a.nome)}</h3>` : ''}<dl class="ficha-grade">${cards}</dl>`;
  }).filter(Boolean).join('\n');
  return grupos ? `<section class="ficha-tecnica" aria-labelledby="titulo-ficha">
  <h2 id="titulo-ficha">Ficha técnica</h2>
  ${grupos}
</section>` : '';
}

function estadoNutricional(n) {
  const valores = nutrientes.flatMap(([chave]) => {
    const linha = n.linhas[chave];
    return chave === 'acucaresTotais' ? [linha.g100, linha.porcao] : [linha.g100, linha.porcao, linha.vd];
  });
  const temDados = valores.some(Boolean) || Boolean(n.porcao || n.medidaCaseira || n.porcoesEmbalagem);
  return { temDados, completa: valores.every(Boolean) && Boolean(n.porcao && n.medidaCaseira && n.porcoesEmbalagem) };
}

function nutricional(n, previa) {
  const { completa } = estadoNutricional(n);
  if (!previa && !completa) return '';
  return `<section class="nutricional" aria-labelledby="titulo-nutricional">
  <h2 id="titulo-nutricional">Informação nutricional</h2>
  <div class="nutricional-caixa">
    <p>Porções por embalagem: ${e(n.porcoesEmbalagem || 'A informar')}<br>
    Porção: ${e(n.porcao || 'A informar')}${n.medidaCaseira ? ` (${e(n.medidaCaseira)})` : previa ? ' (medida caseira a informar)' : ''}</p>
    <table>
      <caption class="so-leitor">Valores nutricionais por 100 g e por porção</caption>
      <thead><tr><th scope="col">Nutriente</th><th scope="col">100 g</th><th scope="col">Porção</th><th scope="col">%VD*</th></tr></thead>
      <tbody>
        ${nutrientes.map(([chave, rotulo]) => {
          const l = n.linhas[chave];
          return `<tr><th scope="row">${rotulo}</th><td>${e(l.g100 || '–')}</td><td>${e(l.porcao || '–')}</td><td>${chave === 'acucaresTotais' ? '' : e(l.vd || '–')}</td></tr>`;
        }).join('\n        ')}
      </tbody>
    </table>
    <p class="nota-nutri">*Percentual de valores diários fornecidos pela porção.</p>
    ${!completa ? '<p class="nota-nutri">Valores a informar.</p>' : ''}
  </div>
</section>`;
}

function vejaTambem(produtos) {
  return `<section class="veja-tambem" aria-labelledby="titulo-veja">
  <h2 id="titulo-veja">Veja também</h2>
  <div class="grade-produtos">${produtos.map(p => cartaoProduto(p, '../')).join('\n')}</div>
</section>`;
}

function modeloProduto(p, ficha, relacionados, previa, comum) {
  return `${topo(p, previa, comum.head)}
<body>
<a class="pular" href="#conteudo">Pular para o conteúdo</a>
${comum.menu}
<main id="conteudo" class="pagina-produto conteiner">
  ${caminho(p)}
  ${apresentacao(p, nutricional(ficha.nutricional, previa))}
  ${fichaTecnica(ficha, previa)}
  ${vejaTambem(relacionados)}
</main>
${comum.rodape}
${comum.flutuante}
${comum.site}
<script src="../js/pagina-produto.js?v=20261223s"></script>
</body>
</html>
`;
}

module.exports = { modeloProduto, nutrientes, estadoNutricional };
