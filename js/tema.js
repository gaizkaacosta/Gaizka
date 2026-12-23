/* Modo oscuro de serie. Si se pulsa el botón del pie, se recuerda el elegido.
   Se carga sin defer para poner el color antes de pintar la página. */

const raiz = document.documentElement;

// La barra del navegador del móvil, del mismo color que el fondo
function pintarBarraNavegador() {
  const color = raiz.dataset.tema === 'claro' ? '#e3e5e4' : '#111416';
  document.querySelector('meta[name="theme-color"]').content = color;
}

function leerTema() {
  try {
    return localStorage.getItem('tema');
  } catch (error) {
    return null; // el navegador no deja guardar datos
  }
}

raiz.dataset.tema = leerTema() === 'claro' ? 'claro' : 'oscuro';
pintarBarraNavegador();

document.addEventListener('DOMContentLoaded', () => {
  const boton = document.querySelector('#botonTema');
  if (!boton) return; // esta página no tiene botón de tema

  function ponerTexto() {
    boton.textContent = raiz.dataset.tema === 'oscuro' ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro';
  }

  boton.addEventListener('click', () => {
    raiz.dataset.tema = raiz.dataset.tema === 'oscuro' ? 'claro' : 'oscuro';
    try {
      localStorage.setItem('tema', raiz.dataset.tema);
    } catch (error) {
      // No pasa nada: el cambio dura hasta que se cierre la página
    }
    ponerTexto();
    pintarBarraNavegador();
  });

  ponerTexto();
});
