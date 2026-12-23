/* Envía el formulario a api/mensajes.php, que lo guarda en MySQL */

const formulario = document.querySelector('#formContacto');
const estado = document.querySelector('#estado');
const botonEnviar = formulario.querySelector('button');

const ESPERA_MAXIMA = 15000; // milisegundos

async function pedirJSON(url, opciones) {
  // Con mala cobertura se corta a los 15 segundos, en vez de quedarse en «Enviando…»
  const corte = new AbortController();
  const reloj = setTimeout(() => corte.abort(), ESPERA_MAXIMA);
  let respuesta;
  let cuerpo;
  try {
    respuesta = await fetch(url, { ...opciones, signal: corte.signal });
    cuerpo = await respuesta.json();
  } finally {
    clearTimeout(reloj);
  }
  if (!respuesta.ok) {
    const error = new Error(cuerpo.error.mensaje);
    error.campos = cuerpo.error.campos ?? {};
    throw error;
  }
  return cuerpo.datos;
}

// Enseña el fallo encima del campo, igual que hace el navegador con los obligatorios
function marcarCampos(campos) {
  for (const [nombre, mensaje] of Object.entries(campos)) {
    formulario.elements[nombre]?.setCustomValidity(mensaje);
  }
  formulario.reportValidity();
}

async function enviarFormulario(evento) {
  evento.preventDefault(); // el navegador ya ha revisado los campos obligatorios
  botonEnviar.disabled = true;
  estado.textContent = 'Enviando…';

  const datos = Object.fromEntries(new FormData(formulario));
  datos.acepto = formulario.elements.acepto.checked;

  try {
    await pedirJSON('api/mensajes.php', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(datos)
    });
    formulario.reset();
    estado.textContent = 'Recibido. Te llamo en cuanto pueda.';
    document.dispatchEvent(new Event('mensaje-recibido')); // los puntos dibujan un visto
  } catch (error) {
    if (error.campos) {
      estado.textContent = error.message;
      marcarCampos(error.campos);
    } else {
      // Sin conexión o el servidor no ha contestado con JSON
      estado.textContent = 'No se ha podido enviar. Escríbeme por WhatsApp o llámame al 644\u00a040\u00a084\u00a008.'; // \u00a0: espacio que no parte el número
    }
  } finally {
    botonEnviar.disabled = false;
    estado.scrollIntoView({ block: 'nearest' }); // que se vea la respuesta en pantallas pequeñas
  }
}

formulario.addEventListener('submit', enviarFormulario);
// Al corregir un campo se quita su aviso; si no, el navegador no dejaría volver a enviar
for (const tipo of ['input', 'change']) {
  formulario.addEventListener(tipo, (evento) => evento.target.setCustomValidity(''));
}
