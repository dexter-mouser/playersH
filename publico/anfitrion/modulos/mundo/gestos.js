// Poses de los gestos: desplazamientos de cuerpo y brazos respecto a la pose de reposo
const POSE_REPOSO = { rebote: 0, brazos: [{ dz: 0, lateral: 0 }, { dz: 0, lateral: 0 }] };

const VELOCIDAD_SALUDO = 9;
const VELOCIDAD_BAILE = 8;

// Brazo derecho en alto moviéndose de lado a lado
function poseSaludar(tiempo) {
  return {
    rebote: 0,
    brazos: [{ dz: 0, lateral: 0 }, { dz: ALTURA_BRAZO_ARRIBA, lateral: Math.sin(tiempo * VELOCIDAD_SALUDO) * 0.07 }],
  };
}

// Rebote vertical y brazos alternando arriba y abajo
function poseBailar(tiempo) {
  const fase = tiempo * VELOCIDAD_BAILE;
  return {
    rebote: Math.abs(Math.sin(fase)) * 0.07,
    brazos: [{ dz: Math.sin(fase) * 0.2, lateral: 0 }, { dz: -Math.sin(fase) * 0.2, lateral: 0 }],
  };
}

const POSES = { saludar: poseSaludar, bailar: poseBailar };

// Poses fijas para movimiento reducido: brazo arriba al saludar, brazos arriba al bailar
const ALTURA_BRAZO_ARRIBA = 0.28;
const BRAZO_ARRIBA = { dz: ALTURA_BRAZO_ARRIBA, lateral: 0 };
const BRAZO_ABAJO = { dz: 0, lateral: 0 };
const POSES_ESTATICAS = {
  saludar: { rebote: 0, brazos: [BRAZO_ABAJO, BRAZO_ARRIBA] },
  bailar: { rebote: 0, brazos: [BRAZO_ARRIBA, BRAZO_ARRIBA] },
};

// accion: null | 'saludar' | 'bailar'; tiempo en segundos; sin movimiento da una pose estática
export function poseGesto(accion, tiempo, sinMovimiento = false) {
  if (sinMovimiento) return POSES_ESTATICAS[accion] ?? POSE_REPOSO;
  return POSES[accion]?.(tiempo) ?? POSE_REPOSO;
}
