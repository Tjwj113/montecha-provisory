const PREVIA = true;  // true: noindex e "A informar" nos campos vazios. false: site oficial.

const fs = require('node:fs');
const path = require('node:path');
const { PRODUTOS } = require('../js/produtos-dados');
const { modeloProduto, estadoNutricional } = require('./modelo-produto');
const raiz = path.resolve(__dirname, '..');
const fichas = JSON.parse(fs.readFileSync(path.join(__dirname, 'fichas.json'), 'utf8'));
const origem = fs.readFileSync(path.join(raiz, 'produtos.html'), 'utf8');

function extrair(regex, nome) {
  const trecho = origem.match(regex);
  if (!trecho) throw new Error(`Trecho não encontrado em produtos.html: ${nome}`);
  return trecho[0];
}

function ajustar(trecho) {
  return trecho.replace(/(href|src)="(index\.html|produtos\.html|img\/|css\/|js\/)/g, '$1="../$2')
    .replace(/href="#produtos"/g, 'href="../produtos.html"')
    .replace(/href="#revenda"/g, 'href="../produtos.html#revenda"')
    .replace(/aria-current="page"/g, 'aria-current="true"');
}

const comum = {
  head: [
    extrair(/<meta name="theme-color"[^>]*>/, 'cor do navegador'),
    extrair(/<link rel="icon"[^>]*>/, 'ícone'),
    extrair(/<link rel="apple-touch-icon"[^>]*>/, 'ícone Apple'),
    extrair(/<link rel="preconnect" href="https:\/\/use\.typekit\.net"[^>]*>/, 'conexão Adobe'),
    extrair(/<link rel="stylesheet" href="https:\/\/use\.typekit\.net\/[^"]+"[^>]*>/, 'fontes Adobe'),
    extrair(/<link rel="stylesheet" href="css\/estilo\.css[^"]*"[^>]*>/, 'estilos'),
    extrair(/<script>\s*document\.documentElement\.classList\.add\([\s\S]*?<\/script>/, 'js-anima'),
  ].map(ajustar).join('\n'),
  menu: ajustar(extrair(/<header class="menu">[\s\S]*?<\/header>/, 'menu')),
  rodape: ajustar(extrair(/<footer class="rodape">[\s\S]*?<\/footer>/, 'rodapé')),
  flutuante: ajustar(extrair(/<a class="whats-flutuante"[\s\S]*?<\/a>/, 'WhatsApp flutuante')),
  site: ajustar(extrair(/<script src="js\/site\.js[^"]*"><\/script>/, 'site.js')),
};
const slugs = new Set();
for (const p of PRODUTOS) {
  if (slugs.has(p.slug)) throw new Error(`Slug repetido: ${p.slug}`);
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(p.slug)) throw new Error(`Slug inválido: ${p.slug}`);
  slugs.add(p.slug);
  for (const tipo of p.semAberto ? ['embalagem'] : ['embalagem', 'aberto']) {
    const foto = `img/produtos/${p.foto}-${tipo}.webp`;
    if (!fs.existsSync(path.join(raiz, foto))) throw new Error(`Foto não encontrada: ${foto}`);
  }
  if (!fichas[p.slug]) throw new Error(`Ficha não encontrada: ${p.slug}`);
}
for (const slug of Object.keys(fichas)) {
  if (!slugs.has(slug)) throw new Error(`Ficha de produto desconhecido: ${slug}`);
}

const paginas = PRODUTOS.map((p, i) => {
  const seguintes = [...PRODUTOS.slice(i + 1), ...PRODUTOS.slice(0, i)];
  const relacionados = [
    ...seguintes.filter(outro => outro.familia === p.familia),
    ...seguintes.filter(outro => outro.familia !== p.familia),
  ].slice(0, 4);
  const ficha = fichas[p.slug];
  const { temDados, completa } = estadoNutricional(ficha.nutricional);
  if (temDados && !completa) console.warn(`Atenção: tabela nutricional incompleta em ${p.nome}.`);
  return [p.slug, modeloProduto(p, ficha, relacionados, PREVIA, comum)];
});

fs.mkdirSync(path.join(raiz, 'produto'), { recursive: true });
for (const [slug, html] of paginas) fs.writeFileSync(path.join(raiz, 'produto', slug + '.html'), html, 'utf8');
const urls = ['', 'produtos.html', ...PRODUTOS.map(p => `produto/${p.slug}.html`)];
fs.writeFileSync(path.join(raiz, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map(url => `  <url><loc>https://montecha.com.br/${url}</loc></url>`).join('\n')}
</urlset>
`, 'utf8');
console.log(`${paginas.length} páginas e sitemap gerados.`);
