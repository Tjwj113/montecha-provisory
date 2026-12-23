/* ==========================================================
   Montechã — vídeo do defumador controlado pelo scroll
   (mesma técnica do site-bacon: sequência de frames num <canvas>)
   ========================================================== */
(function () {
  const canvas = document.getElementById('video-defumador');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const etapas = document.querySelectorAll('.etapa');
  const TOTAL = 240;
  // Os dois usam o mesmo vídeo do Gemini (mascote de uniforme branco), com a logo oficial aplicada na camisa.
  // frames (computador): horizontal, 1920x1080.
  // frames-v (celular): recorte vertical 720x1280 que acompanha o mascote, só 1 a cada 2 quadros (arquivos ímpares) para gastar menos memória.
  // Para refazer: docs/revisao-logo-animacao/celular (limpa.py mede o movimento da camisa, final.py gera os quadros).
  const CELULAR = innerWidth < 768;
  const PASTA = CELULAR ? 'frames-v' : 'frames';
  const PASSO = CELULAR ? 2 : 1;
  if (CELULAR) { canvas.width = 720; canvas.height = 1280; } else { canvas.width = 1920; canvas.height = 1080; }
  const K = Math.max(canvas.width, canvas.height) / 1280;   // escala dos cantos e sombras do efeito
  const arquivo = (i, pasta = PASTA) => `${pasta}/frame_${String(i + 1).padStart(4, '0')}.webp`;
  // Os textos das etapas trocam em frames diferentes em cada vídeo (data-ini/data-fim ou data-ini-m/data-fim-m)
  const faixa = el => CELULAR ? [+el.dataset.iniM, +el.dataset.fimM] : [+el.dataset.ini, +el.dataset.fim];

  // ---- Sem animação: mostra as 5 etapas como fotos fixas ----
  // Usado quando a pessoa pediu "reduzir movimento" OU quando as bibliotecas de animação
  // não carregaram (bloqueador, sem internet...). Assim nunca fica uma imagem congelada.
  function modoSemAnimacao(motivo) {
    if (motivo) console.warn('[Montechã] Animação desligada:', motivo);
    document.documentElement.classList.remove('js-anima');
    document.documentElement.classList.add('sem-movimento');
    document.querySelectorAll('.revelar').forEach(el => el.classList.add('visivel'));
    const lista = document.querySelector('.etapas-fixas');
    if (lista.children.length) return;
    etapas.forEach(el => {
      const meio = Math.round((+el.dataset.ini + +el.dataset.fim) / 2);   // usa sempre o vídeo horizontal
      const li = document.createElement('li');
      li.innerHTML = `<img src="${arquivo(meio, 'frames')}" alt="" width="1280" height="720" loading="lazy">
        <strong>${el.querySelector('.etapa-titulo').textContent}</strong>
        <span>${el.querySelector('.etapa-texto').textContent}</span>`;
      lista.appendChild(li);
    });
    if (window.ScrollTrigger) ScrollTrigger.getAll().forEach(t => t.kill());
  }
  if (SEM_MOVIMENTO) {
    modoSemAnimacao(/[?&]sem-movimento/.test(location.search)
      ? 'endereço com ?sem-movimento'
      : 'o aparelho está com "reduzir movimento" ligado (acessibilidade ou economia de bateria)');
    return;
  }
  // A janela mudou entre celular e computador (girar o celular, sair do modo celular do F12):
  // recarrega para trocar entre o vídeo vertical e o horizontal.
  matchMedia('(max-width: 767.98px)').addEventListener('change', () => location.reload());

  if (!window.gsap || !window.ScrollTrigger) { modoSemAnimacao('GSAP/ScrollTrigger não carregou'); return; }

  // ---- AJUSTES — mexa aqui ----
  //  "dur" = quanto de scroll a cena ocupa (1 = normal)
  // Os vídeos têm transições próprias entre as cenas; esses trechos ficam de fora e entra o efeito do site.
  const cenas = CELULAR ? [
    { ini: 0,   fim: 46,  dur: 1 },    // mascote pendurando o bacon
    { ini: 60,  fim: 94,  dur: 1 },    // lenha no defumador
    { ini: 106, fim: 142, dur: 1 },    // fumaça
    { ini: 156, fim: 238, dur: 1.7 },  // fatiadora → embalagens (a câmera desliza do fatiado para a peça)
  ] : [
    { ini: 0,   fim: 47,  dur: 1 },    // mascote de uniforme branco pendurando o bacon
    { ini: 60,  fim: 94,  dur: 1 },    // lenha no defumador
    { ini: 106, fim: 142, dur: 1 },    // fumaça
    { ini: 155, fim: 239, dur: 1.7 },  // fatiadora → embalagens (o vídeo já tem transição própria aqui)
  ];
  const PAUSA = 0.3;        // respiro no fim da cena, antes do efeito
  const TRANSICAO = 0.6;    // duração do efeito de troca de cena
  const FUNDO = '#1E1517';  // cor que aparece atrás dos "cartões" na transição

  // ---- Carregamento dos frames ----
  // Só começa a baixar quando a seção está chegando perto da tela.
  // Os quadros das trocas de cena do vídeo nunca aparecem: não são baixados.
  const ordem = [];                              // números dos quadros que aparecem, em sequência
  for (let i = 0; i < TOTAL; i += PASSO) if (cenas.some(c => i >= c.ini && i <= c.fim)) ordem.push(i);
  const posicao = new Map(ordem.map((n, k) => [n, k]));

  // Abrir uma imagem grande na hora de mostrar faz a animação engasgar. Por isso os arquivos ficam
  // guardados fechados e só os quadros vizinhos do atual ficam abertos, prontos para desenhar.
  // Celular deitado usa os quadros grandes do computador: abre menos de cada vez, para poupar memória.
  const DEITADO = !CELULAR && innerHeight < 500;
  const ATRAS = DEITADO ? 3 : 6, FRENTE = DEITADO ? 6 : 12, FOLGA = DEITADO ? 1 : 4;
  const cenaDe = ordem.map(n => cenas.findIndex(c => n >= c.ini && n <= c.fim));
  const primeiros = new Set(cenas.map(c => posicao.get(c.ini)));   // o 1º quadro de cada cena fica sempre aberto (reserva)
  const emUso = new Set();                                         // quadros que estão na tela agora: não fecham
  const arquivos = [], abertos = [], abrindo = new Set();
  let centro = 0, sentido = 1;
  const naJanela = (k, folga = 0) => {
    const d = (k - centro) * sentido;
    return primeiros.has(k) || emUso.has(k) || (d >= -ATRAS - folga && d <= FRENTE + folga);
  };
  const fechar = k => { if (abertos[k].close) { abertos[k].close(); delete abertos[k]; } };
  function abrir(k) {
    if (abertos[k] || abrindo.has(k) || !arquivos[k]) return;
    abrindo.add(k);
    createImageBitmap(arquivos[k]).then(img => {
      abertos[k] = img;
      if (!naJanela(k, FOLGA)) fechar(k); else redesenhar();
    }, () => { delete arquivos[k]; comoImagem(k); }).finally(() => abrindo.delete(k));
  }
  function moverJanela(k) {
    if (k !== centro) { sentido = k > centro ? 1 : -1; centro = k; }
    for (let d = 0; d <= FRENTE; d++) {
      abrir(k + d * sentido);
      if (d <= ATRAS) abrir(k - d * sentido);
    }
    abertos.forEach((_, j) => { if (!naJanela(j, FOLGA)) fechar(j); });
  }
  // Navegador sem createImageBitmap, ou página aberta direto do computador: usa a imagem comum
  function comoImagem(k) {
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => { abertos[k] = img; redesenhar(); };
    img.src = arquivo(ordem[k]);
  }
  function baixar(k) {
    if (!window.createImageBitmap || !window.fetch) { comoImagem(k); return; }
    fetch(arquivo(ordem[k]), { priority: k ? 'low' : 'high' })   // não atrasa as fotos dos produtos
      .then(r => { if (!r.ok) throw r.status; return r.blob(); })
      .then(b => { arquivos[k] = b; if (naJanela(k)) abrir(k); })
      .catch(() => comoImagem(k));
  }
  let pedido = 0;
  function redesenhar() { if (!pedido) pedido = requestAnimationFrame(() => { pedido = 0; desenhar(); }); }

  baixar(0);
  new IntersectionObserver((entradas, obs) => {
    if (!entradas[0].isIntersecting) return;
    for (let k = 1; k < ordem.length; k++) baixar(k);
    obs.disconnect();
  }, { rootMargin: '1500px 0px' }).observe(canvas.closest('.defumador'));

  function maisProximo(k) {                      // o quadro pedido, ou o aberto mais perto dele na mesma cena
    for (let d = 0; d < ordem.length; d++) {
      for (const j of [k - d, k + d]) if (abertos[j] && cenaDe[j] === cenaDe[k]) { emUso.add(j); return abertos[j]; }
    }
    return null;
  }

  // ---- Sequência: cena → respiro → transição → próxima cena ----
  // Cada cena já entra em movimento durante a transição e termina um pouco antes da próxima,
  // para dar tempo de ver a última imagem (na cena 1, é quando a logo da camisa aparece).
  let DURACAO = 0;
  cenas.forEach((c, i) => {
    c.entra = i ? cenas[i - 1].troca : 0;        // começa a aparecer
    DURACAO += c.dur;
    if (i < cenas.length - 1) { c.troca = DURACAO += PAUSA; DURACAO += TRANSICAO; }
    c.sai = DURACAO;                             // já foi coberta (ou acabou o vídeo)
    c.parou = c.troca ? c.troca - PAUSA / 2 : c.sai;
  });
  function quadro(c, t) {                        // número do quadro, com casas decimais; começa e termina suave
    const u = Math.min(1, Math.max(0, (t - c.entra) / (c.parou - c.entra)));
    return c.ini + (c.fim - c.ini) * (0.55 * u + 0.45 * u * u * (3 - 2 * u));
  }

  // ---- Desenho ----
  const estado = { t: 0, mistura: 1 };
  // Entre dois quadros, um se dissolve no outro. Com a rolagem parada, "mistura" vai a 0 e fica um quadro só, nítido.
  function imagem(f, x, y, w, h) {
    f = Math.round(f / PASSO) + (f / PASSO - Math.round(f / PASSO)) * estado.mistura;
    const a = Math.floor(f), k = posicao.get(a * PASSO);
    const img = maisProximo(k);
    if (!img) return;                            // nada desta cena chegou ainda: mantém o que está na tela
    ctx.drawImage(img, x, y, w, h);
    const q = Math.min(1, Math.max(0, (f - a - 0.2) / 0.6)), prox = posicao.get((a + 1) * PASSO);
    if (q > 0 && abertos[k] && abertos[prox]) {
      ctx.globalAlpha = q * q * (3 - 2 * q);
      ctx.drawImage(abertos[prox], x, y, w, h);
      ctx.globalAlpha = 1;
    }
  }

  // Frame como "cartão": tamanho, deslocamento, cantos, escurecimento e sombra
  function cartao(f, escala, desceY, raio, escuro, sombra) {
    const w = canvas.width * escala, h = canvas.height * escala;
    const x = (canvas.width - w) / 2, y = (canvas.height - h) / 2 + desceY;
    ctx.save();
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(x, y, w, h, raio); else ctx.rect(x, y, w, h);
    if (sombra) {
      ctx.shadowColor = 'rgba(0,0,0,.6)';
      ctx.shadowBlur = 60 * K;
      ctx.fillStyle = FUNDO;
      ctx.fill();
      ctx.shadowColor = 'transparent';
    }
    ctx.clip();
    imagem(f, x, y, w, h);
    if (escuro > 0) { ctx.fillStyle = `rgba(0,0,0,${escuro})`; ctx.fillRect(x, y, w, h); }
    ctx.restore();
  }

  // Efeito "subir": a cena atual encolhe para trás e a próxima sobe por cima
  function transicao(de, para, p) {
    const encolhe = 1 - Math.pow(1 - Math.min(1, p * 1.4), 3);
    const sobe = p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
    ctx.fillStyle = FUNDO;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    cartao(de, 1 - 0.2 * encolhe, 0, 28 * K * encolhe, 0.6 * encolhe, false);
    cartao(para, 1, canvas.height * (1 - sobe), 28 * K * (1 - sobe), 0, true);
  }

  function desenhar() {
    emUso.clear();
    const t = estado.t;
    let i = cenas.findIndex(c => t <= c.sai);
    if (i < 0) i = cenas.length - 1;
    const c = cenas[i], prox = cenas[i + 1];
    let f = quadro(c, t);
    if (prox && t > c.troca) {
      const p = (t - c.troca) / TRANSICAO, fProx = quadro(prox, t);
      transicao(f, fProx, p);
      if (p >= 0.5) f = fProx;                   // texto troca no meio do efeito
    } else imagem(f, 0, 0, canvas.width, canvas.height);
    const n = Math.round(f);
    moverJanela(posicao.get(Math.round(f / PASSO) * PASSO));
    etapas.forEach(el => { const [a, b] = faixa(el); el.classList.toggle('ativa', n >= a && n <= b); });
  }

  // ---- Ligação com o scroll ----
  try {
  gsap.registerPlugin(ScrollTrigger);
  // No celular, a barra de endereço aparece/some e muda a altura da tela: não recalcula por isso
  ScrollTrigger.config({ ignoreMobileResize: true });

  // O vídeo termina 1 tela antes do fim da seção: essa última tela é quando o catálogo sobe por cima
  const assentar = gsap.to(estado, { mistura: 0, duration: 0.25, delay: 0.08, paused: true, onUpdate: desenhar });
  gsap.to(estado, {
    t: DURACAO,
    ease: 'none',
    onUpdate() { estado.mistura = 1; assentar.restart(true); desenhar(); },
    scrollTrigger: { trigger: '.historia', start: 'top top', end: 'bottom 200%', scrub: 1 },
  });

  // Enquanto o catálogo sobe, o vídeo (já parado nas embalagens) encolhe e escurece
  gsap.fromTo(canvas,
    { scale: 1, borderRadius: 0, filter: 'brightness(1)' },
    { scale: 0.9, borderRadius: 28, filter: 'brightness(0.45)', ease: 'none',
      scrollTrigger: { trigger: '#produtos', start: 'top bottom', end: 'top top', scrub: true } });

  // As fontes e imagens mudam a altura da página depois de carregar: recalcula as posições
  if (document.fonts) document.fonts.ready.then(() => ScrollTrigger.refresh());
  window.addEventListener('load', () => ScrollTrigger.refresh());

  // Esconde os textos das etapas quando o catálogo começa a subir
  ScrollTrigger.create({
    trigger: '#produtos', start: 'top 85%',
    onEnter: () => etapas.forEach(el => el.style.visibility = 'hidden'),
    onLeaveBack: () => etapas.forEach(el => el.style.visibility = ''),
  });

  // Botão "Pular animação": aparece quando a animação ocupa a tela e some quando o catálogo começa a subir
  const pular = document.querySelector('.pular-animacao');
  const produtos = document.getElementById('produtos');
  if (pular && produtos) {
    ScrollTrigger.create({
      trigger: '.historia', start: 'top 40%', endTrigger: produtos, end: 'top 85%',
      toggleClass: { targets: pular, className: 'visivel' },
    });
    pular.addEventListener('click', e => {
      e.preventDefault();
      produtos.scrollIntoView({ block: 'start', behavior: 'instant' });   // pulo direto: a rolagem suave passaria pela animação
      produtos.tabIndex = -1;                                             // o teclado continua a partir do catálogo
      produtos.style.outline = 'none';
      produtos.focus({ preventScroll: true });
    });
  }
  } catch (erro) {
    modoSemAnimacao(erro);
  }
})();
