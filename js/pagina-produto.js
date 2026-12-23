// Computador: o mouse troca a foto pelo CSS e o teclado usa o botão.
// Celular: arrastar troca (js/site.js); tocar na foto também.
const trocaFoto = document.querySelector('.foto-troca');
if (trocaFoto) {
  const trilho = trocaFoto.querySelector('.fotos-trilho');
  trocaFoto.addEventListener('click', evento => {
    const segunda = !trocaFoto.classList.contains('na-segunda');
    if (matchMedia('(pointer: coarse)').matches) {
      const semMovimento = matchMedia('(prefers-reduced-motion: reduce)').matches;
      trilho.scrollBy({ left: larguraFoto(trilho), behavior: semMovimento ? 'instant' : 'smooth' });
    } else if (!evento.detail) {   // detail 0 = teclado
      marcarFoto(trocaFoto, segunda);
    }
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
