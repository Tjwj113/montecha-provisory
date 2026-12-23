// O mouse troca a foto pelo CSS. Toque e teclado alternam a mesma foto.
const trocaFoto = document.querySelector('.foto-troca');
if (trocaFoto) {
  trocaFoto.addEventListener('click', evento => {
    if (evento.detail && matchMedia('(hover: hover)').matches && evento.pointerType !== 'touch') return;
    trocaFoto.setAttribute('aria-pressed', String(trocaFoto.getAttribute('aria-pressed') !== 'true'));
  });
}

// Computador: a primeira rolagem com o mouse para com o produto inteiro logo abaixo da barra fixa.
// Dali em diante a rolagem é livre. No celular e no teclado, nada muda.
const produtoTopo = document.querySelector('.apresentacao-produto');
const barraMenu = document.querySelector('.menu-barra');
if (produtoTopo && barraMenu) {
  const FOLGA = 16;
  let ajustandoAte = 0;
  window.addEventListener('wheel', evento => {
    if (evento.ctrlKey || evento.shiftKey || evento.deltaY <= Math.abs(evento.deltaX) || !matchMedia('(min-width: 861px)').matches) return;
    if (document.querySelector('.menu.aberto')) return;
    if (performance.now() < ajustandoAte) { evento.preventDefault(); return; }
    const alvo = Math.round(produtoTopo.getBoundingClientRect().top + scrollY - barraMenu.offsetHeight - FOLGA);
    if (scrollY >= alvo - 2) return;
    evento.preventDefault();
    ajustandoAte = performance.now() + 450;
    const semMovimento = matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({ top: alvo, behavior: semMovimento ? 'instant' : 'smooth' });
  }, { passive: false });
}
