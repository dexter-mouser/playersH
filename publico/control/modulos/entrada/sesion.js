// Sesión del jugador en este celular: permite recuperar el puesto tras una desconexión
const CLAVE = 'playersh:sesion';
const LONGITUD_MIN_TOKEN = 8;
const LONGITUD_MAX_TOKEN = 64;

function esSesionValida(sesion, longitudCodigo) {
  return (
    sesion !== null &&
    typeof sesion === 'object' &&
    typeof sesion.codigo === 'string' &&
    new RegExp(`^[A-Z]{${longitudCodigo}}$`).test(sesion.codigo) &&
    typeof sesion.token === 'string' &&
    sesion.token.length >= LONGITUD_MIN_TOKEN &&
    sesion.token.length <= LONGITUD_MAX_TOKEN
  );
}

export function leerSesion(longitudCodigo) {
  try {
    const sesion = JSON.parse(localStorage.getItem(CLAVE));
    return esSesionValida(sesion, longitudCodigo) ? { codigo: sesion.codigo, token: sesion.token } : null;
  } catch {
    return null;
  }
}

export function guardarSesion(sesion, longitudCodigo) {
  try {
    if (esSesionValida(sesion, longitudCodigo)) {
      localStorage.setItem(CLAVE, JSON.stringify({ codigo: sesion.codigo, token: sesion.token }));
    }
  } catch {
    // Sin almacenamiento: simplemente no se podrá reconectar tras recargar
  }
}

export function borrarSesion() {
  try {
    localStorage.removeItem(CLAVE);
  } catch {
    // Nada que borrar
  }
}
