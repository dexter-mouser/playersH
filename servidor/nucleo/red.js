import os from 'node:os';

// IP local IPv4 de la red (WiFi o cable), para que los celulares se conecten
export function obtenerIpLocal() {
  const interfaces = Object.values(os.networkInterfaces()).flat();
  const externa = interfaces.find((red) => red.family === 'IPv4' && !red.internal);
  return externa ? externa.address : 'localhost';
}
