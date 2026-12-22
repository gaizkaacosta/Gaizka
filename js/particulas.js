/* =========================================================
   Los puntos: cada uno es un cliente
   1. Cada forma se dibuja en un canvas escondido y se sacan puntos de sus píxeles.
   2. En cada fotograma, cada punto se acerca un poco a su sitio en la forma actual.
   3. Donde no hay forma (textos y precios), los puntos caen como el sirimiri.
   ========================================================= */

const lienzo = document.querySelector('#lienzo');
const pincel = lienzo.getContext('2d');
const sinMovimiento = matchMedia('(prefers-reduced-motion: reduce)').matches;
const CANTIDAD = innerWidth < 768 ? 1700 : 3800;
const LADO = 400;              // tamaño del canvas escondido donde se dibujan las formas
const RADIO_RATON = 110;       // a esta distancia los puntos se apartan
const FUGADOS = 0.16;          // parte de los puntos que se escapa en la portada

/* ---------- Formas ---------- */

function dibujarPetalo(c, giro) {
  c.save();
  c.translate(200, 200);
  c.rotate(giro * Math.PI / 2);
  c.beginPath();
  c.moveTo(0, -36);
  c.bezierCurveTo(-60, -76, -48, -144, 0, -160);
  c.bezierCurveTo(48, -144, 60, -76, 0, -36);
  c.restore();
}

function dibujarBaldosa(c, abierta) {
  c.lineWidth = 4;
  // Con la fuga, al borde y al círculo les falta un trozo abajo a la derecha
  c.beginPath();
  c.moveTo(396, abierta ? 230 : 396);
  c.lineTo(396, 4);
  c.lineTo(4, 4);
  c.lineTo(4, 396);
  c.lineTo(abierta ? 215 : 396, 396);
  c.stroke();
  c.beginPath();
  c.arc(200, 200, 176, abierta ? 1.2 : 0, abierta ? 6.7 : 7);
  c.stroke();
  // Los canales de las esquinas, por donde corre el agua
  const esquinas = [[4, 4, 0], [396, 4, 1], [396, 396, 2], [4, 396, 3]];
  for (const [x, y, cuarto] of esquinas) {
    if (abierta && cuarto === 2) continue;
    c.beginPath();
    c.arc(x, y, 62, cuarto * Math.PI / 2, (cuarto + 1) * Math.PI / 2);
    c.stroke();
  }
  for (let i = 0; i < 4; i++) {
    dibujarPetalo(c, i);
    if (abierta) {
      c.stroke();
    } else {
      c.fillStyle = 'red';
      c.fill();
    }
  }
  c.beginPath();
  c.arc(200, 200, 20, 0, 7);
  c.stroke();
}

const DIBUJOS = {
  fuga: (c) => dibujarBaldosa(c, true),
  cerrada: (c) => dibujarBaldosa(c, false),

  calendario: (c) => {
    c.lineWidth = 7;
    c.strokeRect(50, 70, 300, 280);
    c.fillRect(50, 70, 300, 52);
    c.fillRect(112, 38, 14, 50);
    c.fillRect(274, 38, 14, 50);
    for (let fila = 0; fila < 3; fila++) {
      for (let dia = 0; dia < 4; dia++) {
        const elegido = fila === 1 && dia === 2;
        c.fillStyle = elegido ? 'red' : 'white';
        c.globalAlpha = elegido ? 1 : 0.35;
        c.fillRect(80 + dia * 64, 148 + fila * 64, 46, 46);
      }
    }
  },

  pregunta: (c) => {
    c.lineWidth = 8;
    c.beginPath();
    c.roundRect(40, 45, 320, 240, 46);
    c.stroke();
    c.beginPath();
    c.moveTo(110, 285);
    c.lineTo(95, 360);
    c.lineTo(185, 285);
    c.stroke();
    c.fillStyle = 'red';
    c.font = '800 210px "Bricolage Grotesque", sans-serif';
    c.fillText('?', 200, 172);
  },

  euro: (c) => {
    c.font = '800 430px "Bricolage Grotesque", sans-serif';
    c.fillText('€', 200, 215);
    c.globalCompositeOperation = 'source-atop'; // solo pinta encima del símbolo
    c.fillStyle = 'red';
    c.fillRect(0, 285, 400, 115);
  },

  mapa: (c) => {
    c.lineWidth = 3;
    c.globalAlpha = 0.6;
    for (let i = 0; i < 6; i++) {
      c.beginPath();
      c.moveTo(20 + i * 72, 250);
      c.lineTo(-90 + i * 116, 385);
      c.stroke();
      c.strokeRect(-20, 250 + i * i * 6, 440, 0);
    }
    c.globalAlpha = 1;
    c.fillStyle = 'red';
    c.beginPath();
    c.moveTo(200, 330);
    c.bezierCurveTo(150, 240, 95, 200, 95, 130);
    c.arc(200, 130, 105, Math.PI, 0);
    c.bezierCurveTo(305, 200, 250, 240, 200, 330);
    c.arc(200, 130, 42, 0, 7, true);
    c.fill('evenodd');
  },

  // Solo el borde: dentro va la captura de verdad
  telefono: (c) => {
    c.lineWidth = 5;
    c.strokeRect(3, 3, 394, 394);
  }
};

function sacarPuntos(dibujar) {
  const oculto = document.createElement('canvas');
  oculto.width = LADO;
  oculto.height = LADO;
  const c = oculto.getContext('2d', { willReadFrequently: true });
  c.fillStyle = 'white';
  c.strokeStyle = 'white';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  dibujar(c);

  // Cada píxel son 4 números: rojo, verde, azul y opacidad
  const pixeles = c.getImageData(0, 0, LADO, LADO).data;
  const candidatos = [];
  for (let i = 0; i < pixeles.length; i += 4) {
    if (pixeles[i + 3] > 40 && Math.random() * 255 < pixeles[i + 3]) {
      const numero = i / 4;
      candidatos.push({
        x: (numero % LADO) / LADO - 0.5,
        y: Math.floor(numero / LADO) / LADO - 0.5,
        rojo: pixeles[i + 1] < 128
      });
    }
  }
  return Array.from({ length: CANTIDAD }, () => candidatos[Math.floor(Math.random() * candidatos.length)]);
}

/* ---------- Un punto ---------- */

class Punto {
  constructor(numero) {
    this.numero = numero;
    this.x = Math.random() * innerWidth;
    this.y = Math.random() * innerHeight;
    this.tamano = 1.3 + Math.random() * 1.2;
    this.prisa = 3 + Math.random() * 5;         // unos llegan antes que otros
    this.caida = 60 + Math.random() * 130;      // velocidad del sirimiri
    this.columna = Math.random();               // su sitio a lo ancho cuando llueve (0 a 1)
    this.fuga = Math.random();                  // por dónde va su escapada (0 a 1)
    this.desvio = Math.random();
    this.seFuga = numero < CANTIDAD * FUGADOS;
    this.opacidad = 0;
    this.rojo = false;
  }

  acercar(x, y, segundos) {
    const parte = 1 - Math.exp(-this.prisa * segundos);
    this.x += (x - this.x) * parte;
    this.y += (y - this.y) * parte;
  }

  aclarar(opacidad, segundos) {
    this.opacidad += (opacidad - this.opacidad) * Math.min(1, segundos * 4);
  }

  llover(segundos) {
    this.y += this.caida * segundos;
    // Va hacia su columna para que la forma anterior se deshaga por toda la pantalla
    this.x += (this.columna * ancho - this.x) * Math.min(1, segundos * 1.2);
    if (this.y > alto + 5) this.y = -5;
    this.rojo = false;
    // Solo se ve uno de cada cinco, para que se lea bien el texto
    this.aclarar(this.numero % 5 === 0 ? 0.4 : 0, segundos);
  }

  escapar(caja, segundos) {
    this.fuga += segundos * (0.13 + this.desvio * 0.1);
    if (this.fuga > 1) this.fuga = 0;
    const t = this.fuga;
    const angulo = 0.52 + this.desvio * 0.55;    // el hueco del círculo
    const radio = caja.lado * 0.46;
    const x = caja.x + Math.cos(angulo) * radio * (0.55 + t * 0.95);
    const y = caja.y + Math.sin(angulo) * radio * (0.55 + t * 0.6) + t * t * alto * 0.45;
    this.acercar(x, y, segundos * (t < 0.03 ? 40 : 2.5));
    this.rojo = t > 0.2;
    this.opacidad = Math.min(1, t * 8) * (1 - t);
  }
}

/* ---------- Escenas ---------- */

let ancho = 0;
let alto = 0;
let formas = {};
let puntos = [];
let colores = {};
let anterior = 0;
const raton = { x: -999, y: -999 };
const escenas = document.querySelectorAll('[data-escena]');

function medir() {
  const nitidez = Math.min(devicePixelRatio, 2);
  ancho = innerWidth;
  alto = innerHeight;
  lienzo.width = ancho * nitidez;
  lienzo.height = alto * nitidez;
  pincel.setTransform(nitidez, 0, 0, nitidez, 0, 0);
}

function leerColores() {
  const estilo = getComputedStyle(document.documentElement);
  colores = { normal: estilo.getPropertyValue('--punto'), rojo: estilo.getPropertyValue('--punto-rojo') };
}

// Devuelve qué forma toca y en qué sitio de la pantalla, o null si toca lluvia
function escenaActual() {
  for (const escena of escenas) {
    const zona = escena.getBoundingClientRect();
    if (zona.top > alto * 0.55 || zona.bottom < alto * 0.45) continue;

    const hueco = escena.querySelector('.hueco');
    let forma = hueco.dataset.forma;
    let sitio = hueco.getBoundingClientRect();

    if (escena.classList.contains('problema')) {
      const recorrido = -zona.top / (zona.height - alto); // de 0 a 1 mientras está fija
      const resuelto = recorrido > 0.38;
      escena.classList.toggle('resuelto', resuelto);
      if (resuelto) {
        forma = 'telefono';
        sitio = hueco.querySelector('img').getBoundingClientRect();
      }
    }

    const lado = Math.min(sitio.width, sitio.height) * 0.96;
    const esTelefono = forma === 'telefono';
    return {
      forma,
      lado,
      x: sitio.left + sitio.width / 2,
      y: sitio.top + sitio.height / 2,
      anchoForma: esTelefono ? sitio.width + 14 : lado,
      altoForma: esTelefono ? sitio.height + 14 : lado
    };
  }
  return null;
}

function moverPuntos(segundos, ahora) {
  const caja = escenaActual();
  // Balanceo en 3D: gira un poco solo y otro poco hacia el ratón
  const haciaRaton = raton.x < 0 ? 0 : raton.x / ancho - 0.5;
  const giro = Math.sin(ahora / 2600) * 0.32 + haciaRaton * 0.5;
  const coseno = Math.cos(giro);
  const seno = Math.sin(giro);

  for (const punto of puntos) {
    if (!caja) {
      punto.llover(segundos);
    } else if (caja.forma === 'fuga' && punto.seFuga) {
      punto.escapar(caja, segundos);
    } else {
      const destino = formas[caja.forma][punto.numero];
      let x = destino.x;
      let y = destino.y;
      if (caja.forma !== 'telefono') {
        const cerca = 1 + x * seno * 0.45;       // lo que está más cerca se ve más grande
        x = x * coseno * cerca;
        y = y * cerca;
      }
      punto.acercar(caja.x + x * caja.anchoForma, caja.y + y * caja.altoForma, segundos);
      punto.rojo = destino.rojo;
      punto.aclarar(0.9, segundos);
    }

    const dx = punto.x - raton.x;
    const dy = punto.y - raton.y;
    const distancia = Math.hypot(dx, dy);
    if (distancia < RADIO_RATON && distancia > 0) {
      const empuje = (1 - distancia / RADIO_RATON) * 420 * segundos;
      punto.x += dx / distancia * empuje;
      punto.y += dy / distancia * empuje;
    }
  }
}

function pintar() {
  pincel.clearRect(0, 0, ancho, alto);
  for (const punto of puntos) {
    if (punto.opacidad < 0.02) continue;
    pincel.globalAlpha = punto.opacidad;
    pincel.fillStyle = punto.rojo ? colores.rojo : colores.normal;
    pincel.fillRect(punto.x, punto.y, punto.tamano, punto.tamano);
  }
}

function fotograma(ahora) {
  const segundos = Math.min((ahora - anterior) / 1000, 0.05); // si la pestaña estaba parada, sin saltos
  anterior = ahora;
  moverPuntos(segundos, ahora);
  pintar();
  requestAnimationFrame(fotograma);
}

async function empezar() {
  document.documentElement.classList.add('animada');
  // Los símbolos ? y € se dibujan con esta letra: hay que esperar a que cargue
  try {
    await document.fonts.load('800 40px "Bricolage Grotesque"', '?€');
  } catch (error) {
    // Sin la letra se dibujan con otra
  }
  for (const nombre of Object.keys(DIBUJOS)) {
    formas[nombre] = sacarPuntos(DIBUJOS[nombre]);
  }
  medir();
  leerColores();
  puntos = Array.from({ length: CANTIDAD }, (nada, numero) => new Punto(numero));

  addEventListener('resize', medir);
  addEventListener('pointermove', (evento) => {
    if (evento.pointerType === 'mouse') {
      raton.x = evento.clientX;
      raton.y = evento.clientY;
    }
  });
  document.documentElement.addEventListener('pointerleave', () => {
    raton.x = -999;
    raton.y = -999;
  });
  new MutationObserver(leerColores).observe(document.documentElement, { attributeFilter: ['data-tema'] });

  requestAnimationFrame((ahora) => {
    anterior = ahora;
    fotograma(ahora);
  });
}

// Quien tiene desactivadas las animaciones en su móvil ve la web quieta y completa
if (!sinMovimiento) {
  empezar();
}
