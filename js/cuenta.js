/* Calcula cuántas horas al mes se va una tarea que se repite cada día.
   No envía ni guarda nada: solo cambia los números de la página. */

const DIAS_AL_MES = 21; // días de trabajo
const formCuenta = document.querySelector('#formCuenta');
const enviarCuenta = document.querySelector('#enviarCuenta');

function calcularHoras(veces, minutos) {
  return Math.round(veces * minutos * DIAS_AL_MES / 60);
}

function pintarCuenta() {
  // Los controles devuelven texto: Number lo convierte en número
  const veces = Number(formCuenta.elements.veces.value);
  const minutos = Number(formCuenta.elements.minutos.value);
  const horas = Math.max(1, calcularHoras(veces, minutos));

  document.querySelector('#textoVeces').textContent = veces;
  document.querySelector('#textoMinutos').textContent = minutos;
  document.querySelector('#horas').textContent = horas;

  // El mensaje de WhatsApp lleva la cuenta ya hecha
  const mensaje = `Hola Gaizka, tengo una tarea que nos quita unas ${horas} horas al mes`;
  enviarCuenta.href = 'https://wa.me/34644408408?text=' + encodeURIComponent(mensaje);
}

formCuenta.addEventListener('input', pintarCuenta);
formCuenta.addEventListener('submit', (evento) => evento.preventDefault());
pintarCuenta(); // al volver atrás, el navegador puede recordar otros valores
