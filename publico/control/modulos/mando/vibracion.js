// Vibración del mando: interruptor guardado en localStorage (activa por defecto)
let clave = '';
let activa = true;

// Lee el ajuste guardado; hay que llamarla antes de usar el resto
export function iniciarVibracion(claveAlmacenamiento) {
  clave = claveAlmacenamiento;
  try {
    activa = localStorage.getItem(clave) !== 'false';
  } catch {
    activa = true;
  }
}

export const vibracionActiva = () => activa;

export function ponerVibracion(valor) {
  activa = valor;
  try {
    localStorage.setItem(clave, String(valor));
  } catch {
    // Sin almacenamiento el ajuste dura solo esta sesión
  }
}

// Vibra solo si el interruptor está activo y el celular lo permite
export function vibrar(patron) {
  if (activa) navigator.vibrate?.(patron);
}
