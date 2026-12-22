/* Enseña la política de privacidad encima de la página.
   Antes se abría en otra página y, al volver, el formulario aparecía vacío. */

const ventanaPolitica = document.querySelector('#politica');
const textoPolitica = document.querySelector('#textoPolitica');

async function abrirPolitica(evento) {
  const enlace = evento.currentTarget;
  // En navegadores antiguos sin <dialog>, el enlace funciona como siempre
  if (typeof ventanaPolitica.showModal !== 'function') return;
  evento.preventDefault();

  try {
    // El texto está solo en politica-privacidad.html: se descarga la primera vez
    if (textoPolitica.childElementCount === 0) {
      const respuesta = await fetch(enlace.href);
      if (!respuesta.ok) throw new Error('Error ' + respuesta.status);
      const pagina = new DOMParser().parseFromString(await respuesta.text(), 'text/html');
      pagina.querySelector('.volver').remove(); // aquí ya está el botón de cerrar
      textoPolitica.replaceChildren(...pagina.querySelector('main').children);
    }
    if (!ventanaPolitica.open) ventanaPolitica.showModal();
    ventanaPolitica.scrollTop = 0;
  } catch (error) {
    location.href = enlace.href; // si algo falla, se abre la página
  }
}

document.querySelectorAll('[data-politica]').forEach((enlace) => enlace.addEventListener('click', abrirPolitica));
document.querySelector('#cerrarPolitica').addEventListener('click', () => ventanaPolitica.close());
