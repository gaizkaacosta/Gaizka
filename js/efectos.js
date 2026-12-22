/* Efectos pequeños: línea de avance, frase que se enciende, filas que entran y botones con imán */

const conAnimaciones = !matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- Línea de avance y frase ---------- */

const avance = document.querySelector('#avance');
const frase = document.querySelector('#frase');
let palabras = [];

function separarPalabras() {
  palabras = frase.textContent.split(' ').map((palabra) => {
    const span = document.createElement('span');
    span.textContent = palabra;
    return span;
  });
  frase.replaceChildren(...palabras.flatMap((span) => [span, ' ']));
}

function alBajar() {
  const total = document.documentElement.scrollHeight - innerHeight;
  avance.style.transform = `scaleX(${total > 0 ? scrollY / total : 0})`;

  // Empieza cuando la frase asoma y acaba cuando llega al centro de la pantalla
  const caja = frase.getBoundingClientRect();
  const inicio = innerHeight * 0.85;
  const fin = innerHeight * 0.5 - caja.height / 2;
  const parte = (inicio - caja.top) / (inicio - fin);
  palabras.forEach((span, i) => span.classList.toggle('encendida', i < parte * palabras.length));
}

/* ---------- Filas que entran ---------- */

function prepararEntradas() {
  const observador = new IntersectionObserver((entradas) => {
    for (const entrada of entradas) {
      if (entrada.isIntersecting) {
        entrada.target.classList.add('vista');
        observador.unobserve(entrada.target); // solo la primera vez
      }
    }
  }, { rootMargin: '0px 0px -8% 0px' });

  document.querySelectorAll('.bloque h2, .pasos li, .carta div').forEach((elemento) => {
    elemento.classList.add('entra');
    observador.observe(elemento);
  });
}

/* ---------- Botones con imán (solo con ratón) ---------- */

function prepararIman(boton) {
  boton.addEventListener('pointermove', (evento) => {
    if (evento.pointerType !== 'mouse') return;
    const caja = boton.getBoundingClientRect();
    const x = (evento.clientX - caja.left - caja.width / 2) * 0.18;
    const y = (evento.clientY - caja.top - caja.height / 2) * 0.3;
    boton.style.translate = `${x}px ${y}px`;
  });
  boton.addEventListener('pointerleave', () => {
    boton.style.translate = '';
  });
}

if (conAnimaciones) {
  separarPalabras();
  prepararEntradas();
  document.querySelectorAll('.iman').forEach(prepararIman);
  addEventListener('scroll', alBajar, { passive: true });
  addEventListener('resize', alBajar);
  alBajar();
}
