// Medidas del muñeco y de los globos, en unidades de baldosa salvo que se indique otra cosa
export const MUNECO = {
  separacionPiernas: 0.075,
  separacionBrazos: 0.17,
  balanceoMaximo: 0.05,
  piernas: { lado: 0.09, alto: 0.34, z: 0 },
  brazos: { lado: 0.07, alto: 0.3, z: 0.36 },
  torso: { lado: 0.22, alto: 0.36, z: 0.34 },
  cabeza: { lado: 0.3, alto: 0.3, z: 0.7 },
  alturaNombre: 1.12,
};

// Aro y sombra bajo el personaje, relativos al ancho de baldosa
export const ARO = {
  radioX: 0.3,
  radioY: 0.15,
  grosor: 0.05,
  escalaMinima: 0.4,
  encogimientoPorAltura: 0.35,
  opacidadPulsando: 0.45,
};

export const GLOBOS = {
  alturaCabeza: 1.0,
  alturaRueda: 0.7,
  alturaNombre: MUNECO.alturaNombre,
  radioRueda: 0.55,
  separacionHorizontal: 1.5,
  fuenteMinima: 12,
  fuenteRelativa: 0.2,
};
