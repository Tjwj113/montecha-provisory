/* ==========================================================
   Montechã — dados do catálogo
   Para incluir, tirar ou mudar um produto, edite só a lista PRODUTOS.
   Fotos ficam em img/produtos/<foto>-embalagem.webp e <foto>-aberto.webp
   ========================================================== */

const FAMILIAS = {
  peca:      'Bacon em peça',
  fatiados:  'Fatiados e cubos',
  embutidos: 'Embutidos',
  cozidos:   'Cozidos',
};

const PRODUTOS = [
  { slug: 'bacon-manta', nome: 'Bacon Manta', familia: 'peca', foto: 'bacon-manta', formatos: ['Peça'],
    desc: 'Bacon defumado em manta inteira, para fatiar do jeito que o seu cliente preferir.' },
  { slug: 'bacon-de-paleta-cozida', nome: 'Bacon de Paleta Cozida', familia: 'peca', foto: 'bacon-paleta-peca', formatos: ['Peça'],
    desc: 'Paleta suína cozida e defumada, em peça.' },
  { slug: 'bacon-triangulo', nome: 'Bacon Triângulo', familia: 'peca', foto: 'bacon-triangulo', formatos: ['Peça'],
    desc: 'Corte triangular defumado, muito usado em feijão, tropeiro e caldos.' },
  { slug: 'bacon-em-cubos', nome: 'Bacon em Cubos', familia: 'fatiados', foto: 'bacon-cubos-200g', formatos: ['200 g'],
    desc: 'Pronto para usar, direto na panela. Tamanho ideal para a gôndola.' },
  { slug: 'bacon-de-paleta-cozida-em-cubos', nome: 'Bacon de Paleta Cozida em Cubos', familia: 'fatiados', foto: 'paleta-cubos-1kg', formatos: ['1 kg'],
    desc: 'Cubos padronizados, prontos para usar.' },
  { slug: 'bacon-de-paleta-cozida-fatiado', nome: 'Bacon de Paleta Cozida Fatiado', familia: 'fatiados', foto: 'paleta-fatiado-1kg', formatos: ['1 kg'],
    desc: 'Fatias prontas para lanches, pizzas e pratos executivos.' },
  { slug: 'papada-temperada-fatiada', nome: 'Papada Temperada Fatiada', familia: 'fatiados', foto: 'papada-fatiada-1kg', formatos: ['1 kg'],
    desc: 'Papada suína temperada, cozida e defumada, já fatiada.' },
  { slug: 'linguica-tipo-calabresa', nome: 'Linguiça Tipo Calabresa', familia: 'embutidos', foto: 'calabresa', semAberto: true, formatos: ['2,5 kg'],
    desc: 'Cozida e defumada. Clássica na pizza, no lanche e no petisco.' },
  { slug: 'salaminho-maria-rosa', nome: 'Salaminho Maria Rosa', familia: 'embutidos', foto: 'salaminho', formatos: ['1 kg a vácuo', '5 kg a granel'],
    desc: 'Embutido cozido estilo calabresa, em peça longa enrolada.' },
  { slug: 'carne-suina-temperada-em-cubos', nome: 'Carne Suína Temperada em Cubos', familia: 'cozidos', foto: 'carne-suina-cubos-1kg', formatos: ['1 kg'],
    desc: 'Carne suína sem osso, temperada e cozida, com sabor defumado.' },
];


function escaparHTML(texto) {
  return String(texto).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
}

function cartaoProduto(p, raiz = '') {
  const e = escaparHTML;
  return `
    <article class="produto revelar" data-familia="${e(p.familia)}">
      <figure class="produto-foto">
        ${p.semAberto ? '' : '<div class="fotos-trilho">'}
        <img class="embalagem" src="${e(raiz)}img/produtos/${e(p.foto)}-embalagem.webp" alt="Embalagem: ${e(p.nome)}" width="640" height="800" loading="lazy">
        ${p.semAberto ? '' : `
        <img class="aberto" src="${e(raiz)}img/produtos/${e(p.foto)}-aberto.webp" alt="${e(p.nome)} fora da embalagem" width="640" height="800" loading="lazy">
        </div>`}
      </figure>
      <div class="produto-corpo">
        <span class="produto-familia">${e(FAMILIAS[p.familia])}</span>
        <h3><a href="${e(raiz)}produto/${e(p.slug)}.html">${e(p.nome)}</a></h3>
        <p class="produto-desc">${e(p.desc)}</p>
        <ul class="formatos" aria-label="Formatos disponíveis">${p.formatos.map(f => `<li>${e(f)}</li>`).join('')}</ul>
      </div>
    </article>`;
}

if (typeof module !== 'undefined') module.exports = { FAMILIAS, PRODUTOS, cartaoProduto };
