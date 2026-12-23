/* =========================================================
   Los puntos: cada uno es un cliente
   1. Cada forma se dibuja en un canvas escondido y se sacan puntos de sus píxeles.
   2. En cada fotograma, cada punto se acerca un poco a su sitio en la forma actual.
   3. Donde no hay forma (textos), los puntos caen como el sirimiri.
   4. Las formas son 3D: cada punto tiene también profundidad (z). proyectar() las gira
      y calcula en qué sitio de la pantalla se ve cada punto.
   ========================================================= */

const lienzo = document.querySelector('#lienzo');
const pincel = lienzo.getContext('2d');
const sinMovimiento = matchMedia('(prefers-reduced-motion: reduce)').matches;
const CANTIDAD = innerWidth < 768 ? 1700 : 3800;
const LADO = 400;              // tamaño del canvas escondido donde se dibujan las formas
const RADIO_RATON = 110;       // a esta distancia los puntos se apartan
const FUGADOS = 0.16;          // parte de los puntos que se escapa en la portada
const GROSOR = 0.2;            // fondo de las figuras, comparado con su ancho
const GROSOR_TELEFONO = 0.07;
const ENTRADA = 1800;          // milisegundos que tarda una figura en entrar girando
const CELEBRACION = 3500;      // milisegundos que se ve el visto al recibir un mensaje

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
    // Esquinas redondas con arcTo: roundRect no existe en móviles de hace unos años
    c.moveTo(86, 45);
    c.arcTo(360, 45, 360, 285, 46);
    c.arcTo(360, 285, 40, 285, 46);
    c.arcTo(40, 285, 40, 45, 46);
    c.arcTo(40, 45, 360, 45, 46);
    c.closePath();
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

  // Sale cuando alguien envía el formulario
  visto: (c) => {
    c.lineWidth = 58;
    c.beginPath();
    c.moveTo(50, 215);
    c.lineTo(155, 315);
    c.lineTo(350, 90);
    c.stroke();
  },

  // Solo el borde: dentro va la captura de verdad
  telefono: (c) => {
    c.lineWidth = 5;
    c.strokeRect(3, 3, 394, 394);
  }
};

// La mitad de los puntos va en la cara de delante y el resto en la de atrás y en los lados
function elegirProfundidad(grosor) {
  const suerte = Math.random();
  if (suerte < 0.5) return grosor / 2;
  if (suerte < 0.75) return -grosor / 2;
  return (Math.random() - 0.5) * grosor;
}

function sacarPuntos(dibujar, grosor = GROSOR) {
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
  return Array.from({ length: CANTIDAD }, () => {
    const elegido = candidatos[Math.floor(Math.random() * candidatos.length)];
    return { ...elegido, z: elegirProfundidad(grosor) };
  });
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
    this.escala = 1;                            // más grande cuanto más cerca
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
    this.escala = 1;
    // Solo se ve uno de cada cinco, para que se lea bien el texto
    this.aclarar(this.numero % 5 === 0 ? 0.4 : 0, segundos);
  }

  escapar(caja, giro, segundos) {
    this.fuga += segundos * (0.13 + this.desvio * 0.1);
    if (this.fuga > 1) this.fuga = 0;
    const t = this.fuga;
    const angulo = 0.52 + this.desvio * 0.55;    // el hueco del círculo
    const radio = caja.lado * 0.46;
    // Sale por el hueco de la figura ya girada, viene hacia ti y cae
    const sitio = proyectar(
      Math.cos(angulo) * radio * (0.55 + t * 0.95),
      Math.sin(angulo) * radio * (0.55 + t * 0.6),
      t * caja.lado * 0.7,
      giro
    );
    this.escala = sitio.cerca;
    this.acercar(caja.x + sitio.x, caja.y + sitio.y + t * t * alto * 0.45, segundos * (t < 0.03 ? 40 : 2.5));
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
let anchoMedido = 0;
let ultimaForma = '';
let llegada = 0;               // momento en que apareció la figura actual
let finCelebracion = 0;
const raton = { x: -999, y: -999 };
const escenas = document.querySelectorAll('[data-escena]');

function medir() {
  const nitidez = Math.min(devicePixelRatio, 2);
  ancho = document.documentElement.clientWidth; // sin contar la barra de desplazamiento
  alto = innerHeight;
  lienzo.width = ancho * nitidez;
  lienzo.height = alto * nitidez;
  pincel.setTransform(nitidez, 0, 0, nitidez, 0, 0);

  // Solo si cambia el ancho (al girar el móvil). La barra del navegador cambia el alto
  // al bajar, y rehacer las escenas en ese momento daría saltos.
  if (ancho !== anchoMedido) {
    anchoMedido = ancho;
    decidirEscenas();
  }
}

// Las escenas fijas necesitan que el texto y el móvil quepan a la vez en la pantalla.
// Si no caben (móvil en horizontal o letra muy grande), los problemas van uno debajo de otro.
function decidirEscenas() {
  const raizPagina = document.documentElement;
  raizPagina.classList.remove('escenas');
  const enColumnas = innerWidth >= 992; // igual que en el CSS
  const altoTexto = Math.max(...Array.from(document.querySelectorAll('.dicho'), (texto) => texto.offsetHeight));
  const altoMovil = enColumnas ? 0 : 130;
  const margenes = document.querySelector('.barra').offsetHeight + 75;
  raizPagina.classList.toggle('escenas', altoTexto + altoMovil + margenes <= alto);
}

function leerColores() {
  const estilo = getComputedStyle(document.documentElement);
  colores = { normal: estilo.getPropertyValue('--punto'), rojo: estilo.getPropertyValue('--punto-rojo') };
}

// El visto, donde menos tapa: en ordenador bajo el título de contacto; en el móvil, en el centro
function escenaCelebracion() {
  const columna = document.querySelector('#contacto h2').getBoundingClientRect();
  const enColumnas = innerWidth >= 992;
  const lado = enColumnas ? Math.min(columna.width, alto * 0.5) : ancho * 0.7;
  return {
    forma: 'visto',
    captura: null,
    lado,
    x: enColumnas ? columna.left + columna.width / 2 : ancho / 2,
    y: alto / 2,
    anchoForma: lado,
    altoForma: lado
  };
}

// Devuelve qué forma toca y en qué sitio de la pantalla, o null si toca lluvia
function escenaActual(ahora) {
  if (ahora < finCelebracion) return escenaCelebracion();

  for (const escena of escenas) {
    const zona = escena.getBoundingClientRect();
    if (zona.top > alto * 0.55 || zona.bottom < alto * 0.45) continue;

    const hueco = escena.querySelector('.hueco');
    let forma = hueco.dataset.forma;
    const sitio = hueco.getBoundingClientRect();
    let captura = null;

    if (escena.classList.contains('problema')) {
      const recorrido = -zona.top / (zona.height - alto); // de 0 a 1 mientras está fija
      const hayEscenas = document.documentElement.classList.contains('escenas');
      const resuelto = !hayEscenas || recorrido > 0.38;
      escena.classList.toggle('resuelto', resuelto);
      if (resuelto) {
        forma = 'telefono';
        captura = hueco.querySelector('img');
      }
    }

    // offsetWidth: el tamaño de la captura sin contar la inclinación
    const anchoSitio = captura ? captura.offsetWidth : sitio.width;
    const altoSitio = captura ? captura.offsetHeight : sitio.height;
    // 0.86: al girar, lo que se acerca crece y necesita sitio
    const lado = Math.min(anchoSitio, altoSitio) * (captura ? 1 : 0.86);
    return {
      forma,
      captura,
      lado,
      x: sitio.left + sitio.width / 2,
      y: sitio.top + sitio.height / 2,
      anchoForma: captura ? anchoSitio + 14 : lado,
      altoForma: captura ? altoSitio + 14 : lado
    };
  }
  return null;
}

/* ---------- 3D ---------- */

// Cuánto está girada la figura: se balancea sola y además mira hacia el ratón
function calcularGiro(caja, ahora) {
  const hayRaton = raton.x >= 0;
  const ratonX = hayRaton ? raton.x / ancho - 0.5 : 0;
  const ratonY = hayRaton ? raton.y / alto - 0.5 : 0;
  // Las capturas se inclinan poco, para que se puedan leer
  const fuerza = caja.captura ? 0.3 : 1;
  // Al aparecer da una vuelta que se va frenando. La baldosa cerrada del final, dos.
  const falta = Math.max(0, 1 - (ahora - llegada) / ENTRADA); // de 1 a 0
  const vueltas = caja.captura ? 0 : caja.forma === 'cerrada' ? 2 : 1;
  const entrada = falta ** 3 * vueltas * Math.PI * 2;
  const lados = (Math.sin(ahora / 2400) * 0.6 + ratonX * 0.7) * fuerza - entrada;
  const cabeceo = (Math.cos(ahora / 3100) * 0.22 - 0.12 - ratonY * 0.5) * fuerza;
  return {
    lados,
    cabeceo,
    cosLados: Math.cos(lados),
    senLados: Math.sin(lados),
    cosCabeceo: Math.cos(cabeceo),
    senCabeceo: Math.sin(cabeceo),
    distancia: caja.altoForma * 2.4 // de tus ojos a la figura: cuanto menor, más se nota el 3D
  };
}

// Gira un punto (x, y, z) y dice dónde se ve en una pantalla plana.
// Son las mismas cuentas que hace CSS con perspective(), rotateX() y rotateY().
function proyectar(x, y, z, giro) {
  // 1. Girar hacia los lados: cambian x y z
  const x1 = x * giro.cosLados + z * giro.senLados;
  const z1 = z * giro.cosLados - x * giro.senLados;
  // 2. Girar arriba y abajo: cambian y y z
  const y2 = y * giro.cosCabeceo - z1 * giro.senCabeceo;
  const z2 = y * giro.senCabeceo + z1 * giro.cosCabeceo;
  // 3. Perspectiva: lo que está más cerca se ve más grande
  const cerca = giro.distancia / (giro.distancia - z2);
  return { x: x1 * cerca, y: y2 * cerca, z: z2, cerca };
}

function moverPuntos(segundos, ahora) {
  const caja = escenaActual(ahora);
  const forma = caja ? caja.forma : '';
  if (forma !== ultimaForma) {
    ultimaForma = forma;
    llegada = ahora;
  }
  const giro = caja ? calcularGiro(caja, ahora) : null;

  // La captura del móvil se inclina igual que los puntos de su borde
  if (caja?.captura) {
    caja.captura.style.transform =
      `perspective(${giro.distancia}px) rotateX(${giro.cabeceo}rad) rotateY(${giro.lados}rad)`;
  }

  for (const punto of puntos) {
    if (!caja) {
      punto.llover(segundos);
    } else if (caja.forma === 'fuga' && punto.seFuga) {
      punto.escapar(caja, giro, segundos);
    } else {
      const destino = formas[caja.forma][punto.numero];
      const sitio = proyectar(destino.x * caja.anchoForma, destino.y * caja.altoForma, destino.z * caja.lado, giro);
      punto.acercar(caja.x + sitio.x, caja.y + sitio.y, segundos);
      punto.escala = sitio.cerca;
      punto.rojo = destino.rojo;
      // Luz: lo de delante brilla y lo del fondo se apaga
      const luz = 0.6 + sitio.z / caja.lado * 1.4;
      punto.aclarar(Math.max(0.2, Math.min(1, luz)), segundos);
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
    const tamano = punto.tamano * punto.escala;
    pincel.fillRect(punto.x, punto.y, tamano, tamano);
  }
}

// Si el móvil va justo, se quita la mitad de los puntos (como mucho dos veces)
let lentos = 0;
let recortes = 0;

function vigilarFluidez(milisegundos) {
  lentos = milisegundos > 30 ? lentos + 1 : Math.max(0, lentos - 1);
  if (lentos > 40 && recortes < 2) {
    puntos = puntos.filter((punto, i) => i % 2 === 0);
    recortes++;
    lentos = 0;
  }
}

function fotograma(ahora) {
  vigilarFluidez(ahora - anterior);
  const segundos = Math.min((ahora - anterior) / 1000, 0.05); // si la pestaña estaba parada, sin saltos
  anterior = ahora;
  moverPuntos(segundos, ahora);
  pintar();
  requestAnimationFrame(fotograma);
}

// Los símbolos ? y € se repiten cuando ya ha cargado su letra
async function redibujarSimbolos() {
  await document.fonts.load('800 40px "Bricolage Grotesque"', '?€');
  formas.pregunta = sacarPuntos(DIBUJOS.pregunta);
  formas.euro = sacarPuntos(DIBUJOS.euro);
  decidirEscenas(); // con la letra ya puesta, el texto puede ocupar otra altura
}

function empezar() {
  for (const nombre of Object.keys(DIBUJOS)) {
    formas[nombre] = sacarPuntos(DIBUJOS[nombre], nombre === 'telefono' ? GROSOR_TELEFONO : GROSOR);
  }
  // Se pone al final: si algo de arriba falla, la web se queda quieta pero completa
  document.documentElement.classList.add('animada');
  medir();
  redibujarSimbolos().catch(() => {}); // sin la letra se quedan con otra parecida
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
  // Lo avisa contacto.js cuando el mensaje ya está guardado
  document.addEventListener('mensaje-recibido', () => {
    finCelebracion = performance.now() + CELEBRACION;
  });
  new MutationObserver(leerColores).observe(document.documentElement, { attributeFilter: ['data-tema'] });

  requestAnimationFrame((ahora) => {
    anterior = ahora;
    fotograma(ahora);
  });
}

// Quien tiene desactivadas las animaciones en su móvil ve la web quieta y completa
if (!sinMovimiento) {
  try {
    empezar();
  } catch (error) {
    console.error('Sin animaciones:', error);
    document.documentElement.classList.remove('animada', 'escenas');
  }
}
