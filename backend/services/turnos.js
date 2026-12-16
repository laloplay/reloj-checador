const SEGUNDOS_DIA = 24 * 60 * 60;
const MEDIO_DIA_SEGUNDOS = 12 * 60 * 60;
const MINUTOS_DIA = 24 * 60;

function parseHoraPartes(horaInicio) {
  if (horaInicio instanceof Date) {
    return {
      hora: horaInicio.getHours(),
      minuto: horaInicio.getMinutes(),
      segundo: horaInicio.getSeconds(),
    };
  }

  if (typeof horaInicio !== 'string') {
    throw new Error('hora_inicio debe ser una cadena de texto');
  }

  const partes = horaInicio.trim().split(':').map((value) => parseInt(value, 10));
  if (partes.length < 2 || partes.length > 3 || partes.some(Number.isNaN)) {
    throw new Error('hora_inicio no tiene un formato válido');
  }

  const [hora, minuto, segundo = 0] = partes;
  return { hora, minuto, segundo };
}

function parseHoraInicio(horaInicio, referenceDate = new Date()) {
  if (horaInicio instanceof Date) {
    return horaInicio;
  }

  const { hora, minuto, segundo } = parseHoraPartes(horaInicio);
  const fecha = new Date(referenceDate);
  fecha.setHours(hora, minuto, segundo, 0);
  return fecha;
}

function normalizeTimestamp(value) {
  if (value instanceof Date) {
    return value;
  }

  if (typeof value === 'string' || typeof value === 'number') {
    const fecha = new Date(value);
    if (Number.isNaN(fecha.getTime())) {
      throw new Error('timestampActual inválido');
    }
    return fecha;
  }

  throw new Error('timestampActual debe ser una fecha, marca de tiempo o cadena ISO');
}

/**
 * Calcula la diferencia en segundos entre `ahora` y `hora_inicio`,
 * normalizada al rango (-12h, +12h] para soportar turnos nocturnos
 * que cruzan la medianoche (ej. turno 00:05 checado a las 23:58).
 */
function calcularDiferenciaSegundos(horaInicio, timestampActual = new Date()) {
  const ahora = normalizeTimestamp(timestampActual);
  const inicioTurno = parseHoraInicio(horaInicio, ahora);
  let diferenciaSegundos = Math.floor((ahora.getTime() - inicioTurno.getTime()) / 1000);

  while (diferenciaSegundos > MEDIO_DIA_SEGUNDOS) {
    diferenciaSegundos -= SEGUNDOS_DIA;
  }
  while (diferenciaSegundos <= -MEDIO_DIA_SEGUNDOS) {
    diferenciaSegundos += SEGUNDOS_DIA;
  }

  return diferenciaSegundos;
}

function calcularHoraPermitida(horaInicio, minutosAnticipacion) {
  const { hora, minuto } = parseHoraPartes(horaInicio);
  const totalInicio = hora * 60 + minuto;
  const totalPermitido =
    (((totalInicio - Number(minutosAnticipacion)) % MINUTOS_DIA) + MINUTOS_DIA) % MINUTOS_DIA;
  const hh = String(Math.floor(totalPermitido / 60)).padStart(2, '0');
  const mm = String(totalPermitido % 60).padStart(2, '0');
  return `${hh}:${mm}`;
}

function validarVentanaEntrada(turno, timestampActual = new Date()) {
  if (!turno || !turno.hora_inicio) {
    return { permitido: true };
  }

  if (turno.minutos_anticipacion === null || turno.minutos_anticipacion === undefined) {
    return { permitido: true };
  }

  const minutosAnticipacion = Number(turno.minutos_anticipacion);
  if (!Number.isFinite(minutosAnticipacion)) {
    return { permitido: true };
  }

  const diferenciaSegundos = calcularDiferenciaSegundos(turno.hora_inicio, timestampActual);
  const hora_permitida = calcularHoraPermitida(turno.hora_inicio, minutosAnticipacion);

  if (diferenciaSegundos < -(minutosAnticipacion * 60)) {
    return {
      permitido: false,
      minutos_anticipacion: minutosAnticipacion,
      hora_permitida,
    };
  }

  return {
    permitido: true,
    minutos_anticipacion: minutosAnticipacion,
    hora_permitida,
  };
}

function calcularChecada(turno, timestampActual = new Date()) {
  if (!turno || !turno.hora_inicio) {
    throw new Error('turno debe incluir hora_inicio');
  }

  const diferenciaSegundos = calcularDiferenciaSegundos(turno.hora_inicio, timestampActual);
  const es_retardo = diferenciaSegundos > 0;
  const minutos_diferencia = Math.round(Math.abs(diferenciaSegundos) / 60);

  return {
    es_retardo,
    minutos_diferencia,
  };
}

module.exports = {
  calcularChecada,
  validarVentanaEntrada,
  calcularDiferenciaSegundos,
  calcularHoraPermitida,
};
