// Limitadores contra abuso (lógica pura, sin sockets)

// Ventana deslizante: permite hasta `maximo` usos en los últimos `ventanaMs`
export function crearLimitador({ maximo, ventanaMs }) {
  let marcas = [];
  return function permitir(ahora = Date.now()) {
    marcas = marcas.filter((marca) => ahora - marca < ventanaMs);
    if (marcas.length >= maximo) return false;
    marcas.push(ahora);
    return true;
  };
}

// Cuenta conexiones abiertas por dirección IP
export function crearContadorPorIp(maximo) {
  const cuentas = new Map();
  return {
    hayCupo: (ip) => (cuentas.get(ip) ?? 0) < maximo,
    sumar: (ip) => cuentas.set(ip, (cuentas.get(ip) ?? 0) + 1),
    restar(ip) {
      const restantes = (cuentas.get(ip) ?? 0) - 1;
      if (restantes > 0) cuentas.set(ip, restantes);
      else cuentas.delete(ip);
    },
  };
}
