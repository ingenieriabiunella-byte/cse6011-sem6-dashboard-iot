/*
 * SEM6 — Capa de acceso a la API para el dashboard React
 * Nelly Parrado — CSE6011 Advanced Computer Structures
 *
 * La dirección del backend se configura con la variable de entorno
 * VITE_API_URL (archivo .env). Si no existe, usa el servidor local.
 * Las consultas de lectura son PÚBLICAS: no envían Authorization.
 */
const API_URL = import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000'

/**
 * GET /api/lecturas/ultima?sensor_id=...
 * Devuelve la última medición del dispositivo, o null si no tiene (404).
 */
export async function obtenerUltima(sensorId) {
  const r = await fetch(`${API_URL}/api/lecturas/ultima?sensor_id=${encodeURIComponent(sensorId)}`)
  if (r.status === 404) return null          // el dispositivo no tiene lecturas todavía
  if (!r.ok) throw new Error(`HTTP ${r.status}`)
  return r.json()
}

/**
 * GET /api/lecturas?sensor_id=&fecha_inicio=&fecha_fin=&pagina=&limite=
 * Historial paginado (respuestas ordenadas de más reciente a más antigua).
 */
export async function obtenerLecturas(sensorId, { fechaInicio = '', fechaFin = '', pagina = 1, limite = 20 } = {}) {
  const p = new URLSearchParams({ sensor_id: sensorId, pagina: String(pagina), limite: String(limite) })
  if (fechaInicio) p.set('fecha_inicio', fechaInicio)
  if (fechaFin) p.set('fecha_fin', fechaFin)
  const r = await fetch(`${API_URL}/api/lecturas?${p.toString()}`)
  if (!r.ok) throw new Error(`HTTP ${r.status}`)
  return r.json()
}

/**
 * GET /api/lecturas/promedios?sensor_id=&fecha_inicio=&fecha_fin=
 * Promedios diarios de temperatura y humedad.
 */
export async function obtenerPromedios(sensorId, { fechaInicio = '', fechaFin = '' } = {}) {
  const p = new URLSearchParams({ sensor_id: sensorId })
  if (fechaInicio) p.set('fecha_inicio', fechaInicio)
  if (fechaFin) p.set('fecha_fin', fechaFin)
  const r = await fetch(`${API_URL}/api/lecturas/promedios?${p.toString()}`)
  if (!r.ok) throw new Error(`HTTP ${r.status}`)
  return r.json()
}
